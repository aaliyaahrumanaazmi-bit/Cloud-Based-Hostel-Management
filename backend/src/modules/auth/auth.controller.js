import { env } from '../../config/env.js';
import { prisma } from '../../config/db.js';
import { loginUser, registerUser, signAuthToken } from './auth.service.js';

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.cookieSecure,
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    path: '/',
  };
}

export async function login(req, res, next) {
  try {
    const { user, token } = await loginUser(req.body);

    // Security rule: store JWT exclusively in an httpOnly cookie (never localStorage)
    res.cookie(env.cookieName, token, getCookieOptions());

    return res.json({
      success: true,
      message: 'Login successful',
      user,
    });
  } catch (err) {
    next(err);
  }
}

export async function register(req, res, next) {
  try {
    const user = await registerUser(req.body);
    const token = signAuthToken(user);

    res.cookie(env.cookieName, token, getCookieOptions());

    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      user,
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(_req, res) {
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.cookieSecure,
    path: '/',
  });

  return res.json({
    success: true,
    message: 'Logged out successfully',
  });
}

export async function me(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        isActive: true,
        studentProfile: {
          include: {
            allocations: {
              where: { isActive: true },
              include: {
                room: {
                  include: { block: true },
                },
              },
            },
          },
        },
      },
    });

    return res.json({
      success: true,
      user,
    });
  } catch (err) {
    next(err);
  }
}
