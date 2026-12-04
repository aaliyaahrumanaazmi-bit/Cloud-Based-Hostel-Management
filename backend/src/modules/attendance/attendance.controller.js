import QRCode from 'qrcode';
import { prisma } from '../../config/db.js';
import { env } from '../../config/env.js';
import { sendEmailNotification, sendSmsNotification } from '../../config/aws.js';
import { AppError } from '../../middleware/errorHandler.js';
import { logActivity } from '../../utils/activityLogger.js';

/**
 * Pure curfew evaluation helper (used by scan handler and unit tests).
 * Returns true when an ENTRY occurs after the configured curfew hour/minute.
 */
export function isLateEntry(direction, timestamp = new Date(), curfewHour = env.curfewHour, curfewMinute = env.curfewMinute) {
  if (direction !== 'ENTRY') return false;
  const date = new Date(timestamp);
  const minutes = date.getHours() * 60 + date.getMinutes();
  const curfewMinutes = curfewHour * 60 + curfewMinute;
  return minutes > curfewMinutes;
}

export async function getMyQrPass(req, res, next) {
  try {
    if (!req.user.studentProfile) {
      throw new AppError('Only students have a personal QR gate pass.', 403);
    }

    const student = await prisma.studentProfile.findUnique({
      where: { id: req.user.studentProfile.id },
      include: {
        user: { select: { name: true, email: true } },
        attendanceLogs: { orderBy: { timestamp: 'desc' }, take: 5 },
      },
    });

    const qrPayload = JSON.stringify({
      qrToken: student.qrToken,
      rollNumber: student.rollNumber,
      name: student.user.name,
    });

    const qrDataUrl = await QRCode.toDataURL(qrPayload, {
      width: 240,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    });

    const lastLog = student.attendanceLogs[0] || null;
    const currentStatus = !lastLog || lastLog.direction === 'ENTRY' ? 'INSIDE' : 'OUTSIDE';

    return res.json({
      success: true,
      data: {
        qrToken: student.qrToken,
        qrDataUrl,
        rollNumber: student.rollNumber,
        studentName: student.user.name,
        curfewTime: `${String(env.curfewHour).padStart(2, '0')}:${String(env.curfewMinute).padStart(2, '0')}`,
        currentStatus,
        recentLogs: student.attendanceLogs,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function scanQrGatePass(req, res, next) {
  try {
    let token = req.body.qrToken.trim();

    // Allow scanning either raw qrToken string or JSON-encoded QR payload
    if (token.startsWith('{')) {
      try {
        const parsed = JSON.parse(token);
        token = parsed.qrToken || token;
      } catch {
        // Keep raw token
      }
    }

    const student = await prisma.studentProfile.findUnique({
      where: { qrToken: token },
      include: {
        user: { select: { id: true, name: true, email: true } },
        attendanceLogs: { orderBy: { timestamp: 'desc' }, take: 1 },
      },
    });

    if (!student) {
      throw new AppError('Invalid QR Gate Pass token.', 404);
    }

    const lastDirection = student.attendanceLogs[0]?.direction;
    const direction = req.body.direction || (lastDirection === 'EXIT' ? 'ENTRY' : 'EXIT');
    const scanTime = req.body.timestamp ? new Date(req.body.timestamp) : new Date();
    const late = isLateEntry(direction, scanTime);

    let parentNotified = false;
    const formattedTime = scanTime.toLocaleString();
    const notifyMsg = late
      ? `ALERT: Your ward ${student.user.name} (${student.rollNumber}) entered the hostel LATE after curfew at ${formattedTime}.`
      : `Hostel Gate Update: ${student.user.name} (${student.rollNumber}) recorded ${direction} at ${formattedTime}.`;

    if (student.guardianEmail) {
      await sendEmailNotification({
        to: student.guardianEmail,
        subject: late
          ? `[LATE ENTRY ALERT] ${student.user.name}`
          : `Hostel Gate ${direction} - ${student.user.name}`,
        text: notifyMsg,
      });
      parentNotified = true;
    }

    if (late && student.guardianPhone) {
      await sendSmsNotification({
        phone: student.guardianPhone,
        message: notifyMsg,
      });
      parentNotified = true;
    }

    const log = await prisma.attendanceLog.create({
      data: {
        studentId: student.id,
        direction,
        timestamp: scanTime,
        isLate: late,
        parentNotified,
        scannedById: req.user.id,
        note: req.body.note || (late ? 'Late entry flagged after curfew' : null),
      },
      include: {
        student: {
          include: { user: { select: { name: true, email: true } } },
        },
      },
    });

    await logActivity({
      actorId: req.user.id,
      action: late ? 'LATE_ENTRY_FLAGGED' : `GATE_${direction}`,
      entityType: 'AttendanceLog',
      entityId: log.id,
      summary: `${student.user.name} (${student.rollNumber}) ${direction}${
        late ? ' [LATE AFTER CURFEW]' : ''
      }`,
    });

    return res.status(201).json({
      success: true,
      message: late
        ? `Late entry flagged for ${student.user.name}! Parent notified.`
        : `${direction} logged for ${student.user.name}.`,
      data: log,
    });
  } catch (err) {
    next(err);
  }
}

export async function listAttendanceLogs(req, res, next) {
  try {
    const where = {
      ...(req.user.role === 'STUDENT' ? { studentId: req.user.studentProfile?.id } : {}),
      ...(req.query.lateOnly === 'true' ? { isLate: true } : {}),
    };

    const logs = await prisma.attendanceLog.findMany({
      where,
      include: {
        student: {
          include: {
            user: { select: { id: true, name: true, email: true } },
            allocations: {
              where: { isActive: true },
              include: { room: { include: { block: true } } },
            },
          },
        },
        scannedBy: { select: { id: true, name: true, role: true } },
      },
      orderBy: { timestamp: 'desc' },
      take: 100,
    });

    return res.json({ success: true, data: logs });
  } catch (err) {
    next(err);
  }
}
