import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/db.js';
import { logEvent } from './config/aws.js';
import { escalateOverdueComplaints } from './modules/complaints/complaints.controller.js';

const app = createApp();

const server = app.listen(env.port, () => {
  logEvent('info', `Hostel Management API listening on port ${env.port}`, {
    env: env.nodeEnv,
  });
});

// Background 48-hour SLA escalation check every 15 minutes
const slaInterval = setInterval(() => {
  escalateOverdueComplaints().catch((err) => {
    logEvent('error', 'SLA escalation background job error', { error: err.message });
  });
}, 15 * 60 * 1000);

async function shutdown(signal) {
  logEvent('info', `Received ${signal}, closing server cleanly`);
  clearInterval(slaInterval);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
