import { prisma } from '../config/db.js';

/**
 * Records a concise activity entry for the Warden/Admin dashboard feed.
 */
export async function logActivity({ actorId = null, action, entityType, entityId = null, summary }) {
  try {
    await prisma.activityLog.create({
      data: {
        actorId,
        action,
        entityType,
        entityId,
        summary,
      },
    });
  } catch {
    // Activity feed logging should never fail the primary business transaction
  }
}
