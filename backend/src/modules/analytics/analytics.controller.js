import { prisma } from '../../config/db.js';
import { escalateOverdueComplaints } from '../complaints/complaints.controller.js';

export async function getWardenAnalytics(_req, res, next) {
  try {
    await escalateOverdueComplaints();

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const sevenDaysAgo = new Date(todayStart);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const [
      blocks,
      totalStudents,
      pendingFees,
      complaints,
      recentLogs,
      feedbacks,
      wastageLogs,
      recentActivity,
    ] = await Promise.all([
      prisma.block.findMany({
        include: { rooms: { select: { capacity: true, currentOccupancy: true } } },
        orderBy: { name: 'asc' },
      }),
      prisma.studentProfile.count(),
      prisma.feeRecord.findMany({
        where: { status: { in: ['PENDING', 'OVERDUE'] } },
        select: { amount: true, status: true },
      }),
      prisma.complaint.findMany({
        where: { createdAt: { gte: sevenDaysAgo } },
        select: { status: true, createdAt: true },
      }),
      prisma.attendanceLog.findMany({
        where: { timestamp: { gte: sevenDaysAgo } },
        select: { direction: true, isLate: true, timestamp: true, studentId: true },
      }),
      prisma.messFeedback.findMany({ select: { rating: true } }),
      prisma.messWastage.findMany({
        orderBy: { date: 'asc' },
        take: 14,
      }),
      prisma.activityLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    const totalCapacity = blocks.reduce(
      (sum, b) => sum + b.rooms.reduce((rs, r) => rs + r.capacity, 0),
      0
    );
    const occupiedBeds = blocks.reduce(
      (sum, b) => sum + b.rooms.reduce((rs, r) => rs + r.currentOccupancy, 0),
      0
    );
    const occupancyRate =
      totalCapacity > 0 ? Math.round((occupiedBeds / totalCapacity) * 100) : 0;

    const pendingFeesAmount = pendingFees.reduce((sum, f) => sum + f.amount, 0);

    const allOpenComplaints = await prisma.complaint.count({
      where: { status: { in: ['RAISED', 'ASSIGNED', 'IN_PROGRESS', 'ESCALATED'] } },
    });
    const escalatedComplaintsCount = await prisma.complaint.count({
      where: { status: 'ESCALATED' },
    });

    // Present today: unique students with ENTRY today or currently inside
    const todayEntries = new Set(
      recentLogs
        .filter((l) => new Date(l.timestamp) >= todayStart && l.direction === 'ENTRY')
        .map((l) => l.studentId)
    );
    const presentTodayCount = todayEntries.size > 0 ? todayEntries.size : Math.min(occupiedBeds, totalStudents);

    // Build 7-day series for complaints & attendance charts
    const dayKeys = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(todayStart);
      d.setDate(d.getDate() - i);
      dayKeys.push(d.toISOString().slice(0, 10));
    }

    const weeklyComplaints = dayKeys.map((day) => {
      const dayItems = complaints.filter(
        (c) => new Date(c.createdAt).toISOString().slice(0, 10) === day
      );
      return {
        date: day,
        label: new Date(day).toLocaleDateString('en-US', { weekday: 'short' }),
        raised: dayItems.length,
        resolved: dayItems.filter((c) => c.status === 'RESOLVED').length,
        escalated: dayItems.filter((c) => c.status === 'ESCALATED').length,
      };
    });

    const attendanceTrend = dayKeys.map((day) => {
      const dayItems = recentLogs.filter(
        (l) => new Date(l.timestamp).toISOString().slice(0, 10) === day
      );
      return {
        date: day,
        label: new Date(day).toLocaleDateString('en-US', { weekday: 'short' }),
        entries: dayItems.filter((l) => l.direction === 'ENTRY').length,
        exits: dayItems.filter((l) => l.direction === 'EXIT').length,
        lateEntries: dayItems.filter((l) => l.isLate).length,
      };
    });

    const occupancyByBlock = blocks.map((b) => {
      const cap = b.rooms.reduce((s, r) => s + r.capacity, 0);
      const occ = b.rooms.reduce((s, r) => s + r.currentOccupancy, 0);
      return {
        block: b.name,
        occupied: occ,
        available: Math.max(0, cap - occ),
      };
    });

    const avgMessRating =
      feedbacks.length > 0
        ? Number(
            (feedbacks.reduce((s, f) => s + f.rating, 0) / feedbacks.length).toFixed(1)
          )
        : 0;

    return res.json({
      success: true,
      summary: {
        occupancyRate,
        occupiedBeds,
        totalCapacity,
        totalStudents,
        pendingFeesAmount,
        pendingFeesCount: pendingFees.length,
        openComplaintsCount: allOpenComplaints,
        escalatedComplaintsCount,
        presentTodayCount,
        avgMessRating,
      },
      charts: {
        weeklyComplaints,
        occupancyByBlock,
        attendanceTrend,
        messWastage: wastageLogs.map((w) => ({
          date: new Date(w.date).toISOString().slice(0, 10),
          mealType: w.mealType,
          preparedKg: w.preparedKg,
          wastedKg: w.wastedKg,
        })),
      },
      recentActivity,
    });
  } catch (err) {
    next(err);
  }
}
