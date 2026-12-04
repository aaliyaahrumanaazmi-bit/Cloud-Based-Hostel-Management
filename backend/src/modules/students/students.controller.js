import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '../../config/db.js';
import { AppError } from '../../middleware/errorHandler.js';
import { logActivity } from '../../utils/activityLogger.js';

export async function listStudents(req, res, next) {
  try {
    const { search, branch, year, unallocated } = req.query;

    const where = {
      ...(branch ? { branch } : {}),
      ...(year ? { year: Number(year) } : {}),
      ...(unallocated === 'true' ? { allocations: { none: { isActive: true } } } : {}),
      ...(search
        ? {
            OR: [
              { rollNumber: { contains: search, mode: 'insensitive' } },
              { user: { name: { contains: search, mode: 'insensitive' } } },
              { user: { email: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const students = await prisma.studentProfile.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, isActive: true } },
        allocations: {
          where: { isActive: true },
          include: { room: { include: { block: true } } },
        },
        fees: {
          orderBy: { dueDate: 'desc' },
          take: 2,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, data: students });
  } catch (err) {
    next(err);
  }
}

export async function getMyDashboardProfile(req, res, next) {
  try {
    if (!req.user.studentProfile) {
      throw new AppError('No student profile associated with this account.', 404);
    }

    const profile = await prisma.studentProfile.findUnique({
      where: { id: req.user.studentProfile.id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        allocations: {
          where: { isActive: true },
          include: {
            room: {
              include: {
                block: true,
                allocations: {
                  where: { isActive: true },
                  include: {
                    student: {
                      include: {
                        user: { select: { id: true, name: true, email: true } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        fees: { orderBy: { dueDate: 'desc' } },
        attendanceLogs: { orderBy: { timestamp: 'desc' }, take: 5 },
      },
    });

    return res.json({ success: true, data: profile });
  } catch (err) {
    next(err);
  }
}

export async function getStudentById(req, res, next) {
  try {
    const { id } = req.params;
    const student = await prisma.studentProfile.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, isActive: true } },
        allocations: {
          where: { isActive: true },
          include: { room: { include: { block: true } } },
        },
        fees: { orderBy: { dueDate: 'desc' } },
      },
    });

    if (!student) throw new AppError('Student not found.', 404);

    if (req.user.role === 'STUDENT' && req.user.studentProfile?.id !== student.id) {
      throw new AppError('You can only view your own student profile.', 403);
    }

    return res.json({ success: true, data: student });
  } catch (err) {
    next(err);
  }
}

export async function createStudent(req, res, next) {
  try {
    const data = req.body;
    const passwordHash = await bcrypt.hash(data.password, 10);
    const qrToken = `HOSTEL-QR-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;

    const student = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: data.name,
          email: data.email.toLowerCase().trim(),
          passwordHash,
          role: 'STUDENT',
          phone: data.phone || null,
        },
      });

      return tx.studentProfile.create({
        data: {
          userId: user.id,
          rollNumber: data.rollNumber,
          branch: data.branch,
          year: data.year,
          gender: data.gender,
          guardianName: data.guardianName,
          guardianEmail: data.guardianEmail,
          guardianPhone: data.guardianPhone,
          sleepSchedule: data.sleepSchedule,
          studyHabit: data.studyHabit,
          cleanlinessLevel: data.cleanlinessLevel,
          qrToken,
        },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
        },
      });
    });

    await logActivity({
      actorId: req.user.id,
      action: 'STUDENT_CREATED',
      entityType: 'StudentProfile',
      entityId: student.id,
      summary: `Registered student ${student.user.name} (${student.rollNumber})`,
    });

    return res.status(201).json({ success: true, data: student });
  } catch (err) {
    next(err);
  }
}

export async function updateStudent(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await prisma.studentProfile.findUnique({ where: { id } });
    if (!existing) throw new AppError('Student not found.', 404);

    if (req.user.role === 'STUDENT' && req.user.studentProfile?.id !== id) {
      throw new AppError('You can only update your own profile.', 403);
    }

    const { name, phone, ...profileFields } = req.body;

    const updated = await prisma.$transaction(async (tx) => {
      if (name || phone !== undefined) {
        await tx.user.update({
          where: { id: existing.userId },
          data: {
            ...(name ? { name } : {}),
            ...(phone !== undefined ? { phone } : {}),
          },
        });
      }

      return tx.studentProfile.update({
        where: { id },
        data: profileFields,
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
        },
      });
    });

    return res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function deactivateStudent(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await prisma.studentProfile.findUnique({ where: { id } });
    if (!existing) throw new AppError('Student not found.', 404);

    await prisma.user.update({
      where: { id: existing.userId },
      data: { isActive: false },
    });

    return res.json({ success: true, message: 'Student account deactivated.' });
  } catch (err) {
    next(err);
  }
}
