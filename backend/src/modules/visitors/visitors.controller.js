
import { randomBytes } from 'crypto';
import { prisma } from '../../config/db.js';
import { AppError } from '../../middleware/errorHandler.js';
import { logActivity } from '../../utils/activityLogger.js';

// Create visitor request - Student only
export const createVisitor = async (req, res, next) => {
  try {
    const studentId = req.user.studentProfile?.id;

    if (!studentId) {
      throw new AppError('Student profile not found', 404);
    }

    const { visitorName, phone, purpose, visitDate } = req.body;

    const visitor = await prisma.visitorRequest.create({
      data: {
        studentId,
        visitorName,
        phone,
        purpose,
        visitDate,
      },
    });

    await logActivity({
      actorId: req.user.id,
      action: 'VISITOR_REQUEST_CREATED',
      entityType: 'VisitorRequest',
      entityId: visitor.id,
      summary: `Visitor request created for ${visitorName}`,
    });

    res.status(201).json({
      success: true,
      message: 'Visitor request submitted successfully',
      data: visitor,
    });
  } catch (error) {
    next(error);
  }
};

// List visitors - Students see only their own requests
export const listVisitors = async (req, res, next) => {
  try {
    const isStudent = req.user.role === 'STUDENT';

    const visitors = await prisma.visitorRequest.findMany({
      where: isStudent
        ? { studentId: req.user.studentProfile?.id }
        : {},
      include: {
        student: {
          include: {
            user: {
              select: {
                name: true,
                email: true,
                phone: true,
              },
            },
          },
        },
        approvedBy: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json({
      success: true,
      data: visitors,
    });
  } catch (error) {
    next(error);
  }
};

// Update visitor status - Warden/Admin only
export const updateVisitorStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const visitor = await prisma.visitorRequest.findUnique({
      where: { id },
    });

    if (!visitor) {
      throw new AppError('Visitor request not found', 404);
    }

    const allowedTransitions = {
      PENDING: ['APPROVED', 'REJECTED'],
      APPROVED: ['INSIDE'],
      INSIDE: ['COMPLETED'],
      REJECTED: [],
      COMPLETED: [],
    };

    if (!allowedTransitions[visitor.status]?.includes(status)) {
      throw new AppError(
        `Cannot change visitor status from ${visitor.status} to ${status}`,
        400
      );
    }

    const updateData = { status };

    if (status === 'APPROVED') {
      updateData.approvedById = req.user.id;
      updateData.visitorPassCode = randomBytes(4)
        .toString('hex')
        .toUpperCase();
    }

    if (status === 'INSIDE') {
      updateData.entryAt = new Date();
    }

    if (status === 'COMPLETED') {
      updateData.exitAt = new Date();
    }

    const updatedVisitor = await prisma.visitorRequest.update({
      where: { id },
      data: updateData,
    });

    await logActivity({
      actorId: req.user.id,
      action: `VISITOR_${status}`,
      entityType: 'VisitorRequest',
      entityId: id,
      summary: `Visitor request status changed to ${status}`,
    });

    res.json({
      success: true,
      message: `Visitor request ${status.toLowerCase()} successfully`,
      data: updatedVisitor,
    });
  } catch (error) {
    next(error);
  }
};
