import crypto from 'crypto';
import Razorpay from 'razorpay';
import { prisma } from '../../config/db.js';
import { env } from '../../config/env.js';
import { sendEmailNotification, sendSmsNotification } from '../../config/aws.js';
import { AppError } from '../../middleware/errorHandler.js';
import { logActivity } from '../../utils/activityLogger.js';

const isMockRazorpay =
  !env.razorpayKeyId || env.razorpayKeyId.includes('placeholder');

const razorpayClient = !isMockRazorpay
  ? new Razorpay({
      key_id: env.razorpayKeyId,
      key_secret: env.razorpayKeySecret,
    })
  : null;

export async function listFees(req, res, next) {
  try {
    const where =
      req.user.role === 'STUDENT'
        ? { studentId: req.user.studentProfile?.id }
        : req.query.status
          ? { status: req.query.status }
          : {};

    const fees = await prisma.feeRecord.findMany({
      where,
      include: {
        student: {
          include: {
            user: { select: { id: true, name: true, email: true, phone: true } },
          },
        },
      },
      orderBy: { dueDate: 'desc' },
    });

    return res.json({ success: true, data: fees });
  } catch (err) {
    next(err);
  }
}

export async function createFeeRecord(req, res, next) {
  try {
    const { studentId, semester, amount, dueDate } = req.body;
    const fee = await prisma.feeRecord.create({
      data: {
        studentId,
        semester,
        amount,
        dueDate: new Date(dueDate),
        status: new Date(dueDate) < new Date() ? 'OVERDUE' : 'PENDING',
      },
      include: {
        student: { include: { user: { select: { name: true, email: true } } } },
      },
    });

    return res.status(201).json({ success: true, data: fee });
  } catch (err) {
    next(err);
  }
}

export async function createRazorpayOrder(req, res, next) {
  try {
    const { id } = req.params;
    const fee = await prisma.feeRecord.findUnique({
      where: { id },
      include: { student: { include: { user: true } } },
    });
    if (!fee) throw new AppError('Fee record not found.', 404);

    if (req.user.role === 'STUDENT' && req.user.studentProfile?.id !== fee.studentId) {
      throw new AppError('You can only pay your own hostel fee.', 403);
    }

    if (fee.status === 'PAID') {
      throw new AppError('This fee record is already paid.', 400);
    }

    const amountInPaise = Math.round(fee.amount * 100);
    let order;

    if (razorpayClient) {
      order = await razorpayClient.orders.create({
        amount: amountInPaise,
        currency: 'INR',
        receipt: `fee_${fee.id.slice(0, 12)}`,
      });
    } else {
      // Deterministic test-mode simulated Razorpay order for college demo without live API keys
      order = {
        id: `order_test_${crypto.randomBytes(6).toString('hex')}`,
        amount: amountInPaise,
        currency: 'INR',
        status: 'created',
        testModeSimulated: true,
      };
    }

    await prisma.feeRecord.update({
      where: { id: fee.id },
      data: { razorpayOrderId: order.id },
    });

    // In simulated test mode, also compute a demo signature helper token so the UI test checkout can verify via real HMAC
    const demoPaymentId = order.testModeSimulated
      ? `pay_test_${crypto.randomBytes(6).toString('hex')}`
      : null;
    const demoSignature = order.testModeSimulated
      ? crypto
          .createHmac('sha256', env.razorpayKeySecret)
          .update(`${order.id}|${demoPaymentId}`)
          .digest('hex')
      : null;

    return res.json({
      success: true,
      order,
      keyId: env.razorpayKeyId,
      fee,
      ...(order.testModeSimulated
        ? { simulatedCheckout: { razorpayPaymentId: demoPaymentId, razorpaySignature: demoSignature } }
        : {}),
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyRazorpayPayment(req, res, next) {
  try {
    const { id } = req.params;
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

    const fee = await prisma.feeRecord.findUnique({
      where: { id },
      include: { student: { include: { user: true } } },
    });
    if (!fee) throw new AppError('Fee record not found.', 404);

    // Verify Razorpay HMAC-SHA256 signature
    const expectedSignature = crypto
      .createHmac('sha256', env.razorpayKeySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    if (expectedSignature !== razorpaySignature) {
      throw new AppError('Invalid Razorpay payment signature.', 400);
    }

    const receiptNumber = `RCPT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    const updatedFee = await prisma.feeRecord.update({
      where: { id: fee.id },
      data: {
        status: 'PAID',
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
        receiptNumber,
        paidAt: new Date(),
      },
      include: { student: { include: { user: true } } },
    });

    await sendEmailNotification({
      to: updatedFee.student.user.email,
      subject: `Hostel Fee Receipt ${receiptNumber} - ${updatedFee.semester}`,
      text: `Dear ${updatedFee.student.user.name}, your payment of INR ${updatedFee.amount} for ${updatedFee.semester} is confirmed. Receipt No: ${receiptNumber}.`,
    });

    await logActivity({
      actorId: req.user.id,
      action: 'FEE_PAID',
      entityType: 'FeeRecord',
      entityId: updatedFee.id,
      summary: `${updatedFee.student.user.name} paid INR ${updatedFee.amount} (${receiptNumber})`,
    });

    return res.json({
      success: true,
      message: 'Payment verified and receipt generated.',
      data: updatedFee,
    });
  } catch (err) {
    next(err);
  }
}

export async function getFeeReceipt(req, res, next) {
  try {
    const { id } = req.params;
    const fee = await prisma.feeRecord.findUnique({
      where: { id },
      include: {
        student: {
          include: {
            user: { select: { name: true, email: true, phone: true } },
            allocations: {
              where: { isActive: true },
              include: { room: { include: { block: true } } },
            },
          },
        },
      },
    });

    if (!fee) throw new AppError('Fee record not found.', 404);
    if (req.user.role === 'STUDENT' && req.user.studentProfile?.id !== fee.studentId) {
      throw new AppError('Access denied.', 403);
    }
    if (fee.status !== 'PAID') {
      throw new AppError('Receipt is only available after payment is completed.', 400);
    }

    const activeRoom = fee.student.allocations[0]?.room;
    const receipt = {
      receiptNumber: fee.receiptNumber,
      paidAt: fee.paidAt,
      studentName: fee.student.user.name,
      rollNumber: fee.student.rollNumber,
      email: fee.student.user.email,
      room: activeRoom ? `${activeRoom.block.name} - ${activeRoom.roomNumber}` : 'Unassigned',
      semester: fee.semester,
      amount: fee.amount,
      currency: 'INR',
      paymentId: fee.razorpayPaymentId,
      orderId: fee.razorpayOrderId,
      status: fee.status,
    };

    if (req.query.format === 'html') {
      const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>Receipt ${receipt.receiptNumber}</title>
<style>body{font-family:system-ui,sans-serif;max-width:640px;margin:40px auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px}
h1{font-size:20px;margin-bottom:4px}table{width:100%;border-collapse:collapse;margin-top:16px}
td{padding:8px 0;border-bottom:1px solid #f1f5f9}.label{color:#64748b}</style></head>
<body>
<h1>Cloud Hostel Management System — Fee Receipt</h1>
<p>Receipt No: <strong>${receipt.receiptNumber}</strong></p>
<table>
  <tr><td class="label">Student</td><td>${receipt.studentName} (${receipt.rollNumber})</td></tr>
  <tr><td class="label">Room</td><td>${receipt.room}</td></tr>
  <tr><td class="label">Semester</td><td>${receipt.semester}</td></tr>
  <tr><td class="label">Amount Paid</td><td><strong>INR ${receipt.amount}</strong></td></tr>
  <tr><td class="label">Razorpay Payment ID</td><td>${receipt.paymentId}</td></tr>
  <tr><td class="label">Paid On</td><td>${new Date(receipt.paidAt).toLocaleString()}</td></tr>
</table>
</body></html>`;
      res.setHeader('Content-Type', 'text/html');
      return res.send(html);
    }

    return res.json({ success: true, receipt });
  } catch (err) {
    next(err);
  }
}

export async function sendFeeReminder(req, res, next) {
  try {
    const { id } = req.params;
    const fee = await prisma.feeRecord.findUnique({
      where: { id },
      include: { student: { include: { user: true } } },
    });
    if (!fee) throw new AppError('Fee record not found.', 404);
    if (fee.status === 'PAID') {
      throw new AppError('Fee is already paid.', 400);
    }

    const msg = `Reminder: Hostel fee of INR ${fee.amount} for ${fee.semester} is due on ${new Date(
      fee.dueDate
    ).toDateString()}.`;

    await sendEmailNotification({
      to: fee.student.user.email,
      subject: `Hostel Fee Due Reminder - ${fee.semester}`,
      text: msg,
    });

    if (fee.student.user.phone || fee.student.guardianPhone) {
      await sendSmsNotification({
        phone: fee.student.user.phone || fee.student.guardianPhone,
        message: msg,
      });
    }

    const updated = await prisma.feeRecord.update({
      where: { id },
      data: { reminderSentAt: new Date() },
    });

    return res.json({
      success: true,
      message: 'Due reminder sent via SES/SNS.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}
