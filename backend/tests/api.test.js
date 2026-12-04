import { jest } from '@jest/globals';
import bcrypt from 'bcryptjs';
import request from 'supertest';

const studentPasswordHash = await bcrypt.hash('Student@123', 10);

const mockStudentUser = {
  id: 'user-stu-1',
  name: 'Aarav Patel',
  email: 'aarav@hostel.edu',
  passwordHash: studentPasswordHash,
  role: 'STUDENT',
  phone: '+919811111101',
  isActive: true,
  studentProfile: {
    id: 'prof-stu-1',
    rollNumber: '22CSE101',
    branch: 'CSE',
    year: 2,
    gender: 'MALE',
    qrToken: 'HOSTEL-QR-AARAV101',
  },
};

const mockPrisma = {
  user: {
    findUnique: jest.fn(async ({ where }) => {
      if (where.email === 'aarav@hostel.edu' || where.id === 'user-stu-1') {
        return mockStudentUser;
      }
      return null;
    }),
  },
  feeRecord: {
    findUnique: jest.fn(async ({ where }) => {
      if (where.id === 'fee-1') {
        return {
          id: 'fee-1',
          studentId: 'prof-stu-1',
          semester: 'Spring 2026',
          amount: 39000,
          status: 'PENDING',
          student: { user: mockStudentUser },
        };
      }
      return null;
    }),
  },
  activityLog: {
    create: jest.fn(async () => ({})),
  },
  $disconnect: jest.fn(async () => {}),
};

jest.unstable_mockModule('../src/config/db.js', () => ({
  prisma: mockPrisma,
}));

const { createApp } = await import('../src/app.js');
const app = createApp();

describe('Hostel Management REST API (Auth, Cookies & RBAC)', () => {
  test('GET /api/health returns 200 ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('GET /api/analytics/warden without cookie returns 401', async () => {
    const res = await request(app).get('/api/analytics/warden');
    expect(res.status).toBe(401);
  });

  test('POST /api/auth/login rejects mismatched role selector with 403', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'aarav@hostel.edu', password: 'Student@123', role: 'WARDEN' });

    expect(res.status).toBe(403);
  });

  test('POST /api/auth/login issues httpOnly cookie and omits token/passwordHash from body', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'aarav@hostel.edu', password: 'Student@123', role: 'STUDENT' });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('aarav@hostel.edu');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.token).toBeUndefined();

    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    expect(cookies[0]).toContain('HttpOnly');
    expect(cookies[0]).toContain('hostel_token=');
  });

  test('RBAC blocks STUDENT cookie from accessing Warden Analytics (403)', async () => {
    const agent = request.agent(app);
    await agent
      .post('/api/auth/login')
      .send({ email: 'aarav@hostel.edu', password: 'Student@123', role: 'STUDENT' });

    const res = await agent.get('/api/analytics/warden');
    expect(res.status).toBe(403);
  });

  test('POST /api/fees/:id/verify rejects tampered Razorpay signature', async () => {
    const agent = request.agent(app);
    await agent
      .post('/api/auth/login')
      .send({ email: 'aarav@hostel.edu', password: 'Student@123', role: 'STUDENT' });

    const res = await agent.post('/api/fees/fee-1/verify').send({
      razorpayOrderId: 'order_test_123',
      razorpayPaymentId: 'pay_test_456',
      razorpaySignature: 'tampered_signature',
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Invalid Razorpay payment signature/i);
  });
});
