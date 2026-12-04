import { prisma } from '../../config/db.js';
import { env } from '../../config/env.js';
import { logEvent, sendEmailNotification, uploadComplaintImage } from '../../config/aws.js';
import { AppError } from '../../middleware/errorHandler.js';
import { logActivity } from '../../utils/activityLogger.js';

/**
 * Pure helper to determine whether an unresolved complaint has breached its 48h SLA.
 */
export function isComplaintSlaBreached(complaint, now = new Date()) {
  const activeStatuses = ['RAISED', 'ASSIGNED', 'IN_PROGRESS'];
  return (
    activeStatuses.includes(complaint.status) &&
    new Date(complaint.slaDeadline).getTime() <= now.getTime()
  );
}

/**
 * Escalates any active complaints whose 48-hour SLA deadline has passed.
 */
export async function escalateOverdueComplaints(now = new Date()) {
  const overdue = await prisma.complaint.findMany({
    where: {
      status: { in: ['RAISED', 'ASSIGNED', 'IN_PROGRESS'] },
      slaDeadline: { lte: now },
    },
    include: {
      student: { include: { user: { select: { name: true } } } },
    },
  });

  if (!overdue.length) return [];

  const escalated = [];
  for (const ticket of overdue) {
    const updated = await prisma.complaint.update({
      where: { id: ticket.id },
      data: {
        status: 'ESCALATED',
        escalatedAt: now,
      },
    });
    escalated.push(updated);

    await sendEmailNotification({
      to: env.awsSesFromEmail,
      subject: `[SLA ESCALATION] Complaint #${ticket.id.slice(0, 8)} overdue (>48h)`,
      text: `Ticket "${ticket.title}" raised by ${ticket.student.user.name} breached its 48h SLA and has been escalated.`,
    });

    await logActivity({
      action: 'COMPLAINT_ESCALATED',
      entityType: 'Complaint',
      entityId: ticket.id,
      summary: `SLA breached (>48h): "${ticket.title}" auto-escalated`,
    });
  }

  await logEvent('warn', `Escalated ${escalated.length} overdue complaint(s)`);
  return escalated;
}

export async function listComplaints(req, res, next) {
  try {
    // Run a lightweight SLA check on read so timelines always reflect live escalations
    await escalateOverdueComplaints();

    const where =
      req.user.role === 'STUDENT'
        ? { studentId: req.user.studentProfile?.id }
        : req.query.status
          ? { status: req.query.status }
          : {};

    const complaints = await prisma.complaint.findMany({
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
        assignedTo: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, data: complaints });
  } catch (err) {
    next(err);
  }
}

export async function createComplaint(req, res, next) {
  try {
    if (!req.user.studentProfile) {
      throw new AppError('Only students can submit hostel maintenance complaints.', 403);
    }

    const { title, description, category } = req.body;
    const uploaded = req.file ? await uploadComplaintImage(req.file) : null;

    // Auto-assign to the Warden/Admin with the fewest active complaints
    const staffMembers = await prisma.user.findMany({
      where: { role: { in: ['WARDEN', 'ADMIN'] }, isActive: true },
      include: {
        assignedComplaints: {
          where: { status: { in: ['ASSIGNED', 'IN_PROGRESS', 'ESCALATED'] } },
          select: { id: true },
        },
      },
    });

    staffMembers.sort(
      (a, b) => a.assignedComplaints.length - b.assignedComplaints.length
    );
    const assignee = staffMembers[0] || null;

    const slaDeadline = new Date(
      Date.now() + env.complaintSlaHours * 60 * 60 * 1000
    );

    const complaint = await prisma.complaint.create({
      data: {
        studentId: req.user.studentProfile.id,
        title,
        description,
        category,
        status: assignee ? 'ASSIGNED' : 'RAISED',
        assignedToId: assignee?.id || null,
        photoUrl: uploaded?.url || null,
        photoKey: uploaded?.key || null,
        slaDeadline,
      },
      include: {
        assignedTo: { select: { id: true, name: true, role: true } },
      },
    });

    await logActivity({
      actorId: req.user.id,
      action: 'COMPLAINT_CREATED',
      entityType: 'Complaint',
      entityId: complaint.id,
      summary: `Complaint "${complaint.title}" (${complaint.category}) raised & ${
        assignee ? `auto-assigned to ${assignee.name}` : 'queued'
      }`,
    });

    return res.status(201).json({ success: true, data: complaint });
  } catch (err) {
    next(err);
  }
}

export async function updateComplaintStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status, resolutionNote, assignedToId } = req.body;

    const existing = await prisma.complaint.findUnique({ where: { id } });
    if (!existing) throw new AppError('Complaint not found.', 404);

    const updated = await prisma.complaint.update({
      where: { id },
      data: {
        status,
        ...(resolutionNote !== undefined ? { resolutionNote } : {}),
        ...(assignedToId !== undefined ? { assignedToId } : {}),
        ...(status === 'RESOLVED' ? { resolvedAt: new Date() } : {}),
        ...(status === 'ESCALATED' ? { escalatedAt: new Date() } : {}),
      },
      include: {
        assignedTo: { select: { id: true, name: true, role: true } },
        student: { include: { user: { select: { name: true, email: true } } } },
      },
    });

    await logActivity({
      actorId: req.user.id,
      action: 'COMPLAINT_UPDATED',
      entityType: 'Complaint',
      entityId: updated.id,
      summary: `Complaint "${updated.title}" moved to ${updated.status}`,
    });

    return res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function triggerSlaEscalation(_req, res, next) {
  try {
    const escalated = await escalateOverdueComplaints();
    return res.json({
      success: true,
      escalatedCount: escalated.length,
      data: escalated,
    });
  } catch (err) {
    next(err);
  }
}
