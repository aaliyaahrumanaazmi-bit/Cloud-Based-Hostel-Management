import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/db.js';
import { env } from '../../config/env.js';
import { AppError } from '../../middleware/errorHandler.js';
import { logActivity } from '../../utils/activityLogger.js';

export function signAuthToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export async function loginUser({ email, password, role }) {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
    include: {
      studentProfile: true,
    },
  });

  if (!user || !user.isActive) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (role && user.role !== role) {
    throw new AppError(`Selected role (${role}) does not match this account's role (${user.role}).`, 403);
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signAuthToken(user);
  const { passwordHash: _removed, ...safeUser } = user;

  await logActivity({
    actorId: user.id,
    action: 'LOGIN',
    entityType: 'User',
    entityId: user.id,
    summary: `${user.name} (${user.role}) signed in`,
  });

  return { user: safeUser, token };
}

export async function registerUser(payload) {
  const email = payload.email.toLowerCase().trim();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(payload.password, 10);

  const createdUser = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: payload.name,
        email,
        passwordHash,
        role: payload.role,
        phone: payload.phone || null,
      },
    });

    if (payload.role === 'STUDENT') {
      const qrToken = `HOSTEL-QR-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
      await tx.studentProfile.create({
        data: {
          userId: user.id,
          rollNumber: payload.rollNumber || `STU-${Date.now().toString().slice(-6)}`,
          branch: payload.branch || 'CSE',
          year: payload.year || 1,
          gender: payload.gender || 'MALE',
          guardianName: payload.guardianName || 'Parent/Guardian',
          guardianEmail: payload.guardianEmail || email,
          guardianPhone: payload.guardianPhone || payload.phone || '+919999999999',
          qrToken,
        },
      });
    }

    return tx.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        isActive: true,
        studentProfile: true,
      },
    });
  });

  await logActivity({
    actorId: createdUser.id,
    action: 'REGISTER',
    entityType: 'User',
    entityId: createdUser.id,
    summary: `New ${createdUser.role} account created for ${createdUser.name}`,
  });

  return createdUser;
}
