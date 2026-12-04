
import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';

import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';

// Existing module routers
import authRoutes from './modules/auth/auth.routes.js';
import studentRoutes from './modules/students/students.routes.js';
import roomRoutes from './modules/rooms/rooms.routes.js';
import feeRoutes from './modules/fees/fees.routes.js';
import complaintRoutes from './modules/complaints/complaints.routes.js';
import attendanceRoutes from './modules/attendance/attendance.routes.js';
import messRoutes from './modules/mess/mess.routes.js';
import analyticsRoutes from './modules/analytics/analytics.routes.js';

// NEW: Visitor module
import visitorRoutes from './modules/visitors/visitors.routes.js';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: env.corsOrigin.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'hostel-management-api',
      timestamp: new Date().toISOString(),
    });
  });

  // Existing APIs
  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/students', studentRoutes);
  app.use('/api/rooms', roomRoutes);
  app.use('/api/fees', feeRoutes);
  app.use('/api/complaints', complaintRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/mess', messRoutes);
  app.use('/api/analytics', analyticsRoutes);

  // NEW: Visitor API
  app.use('/api/visitors', visitorRoutes);

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      message: 'API route not found',
    });
  });

  app.use(errorHandler);

  return app;
}
