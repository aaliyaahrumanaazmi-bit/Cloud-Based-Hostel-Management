import { prisma } from '../../config/db.js';
import { AppError } from '../../middleware/errorHandler.js';
import { logActivity } from '../../utils/activityLogger.js';

function normalizeUtcDate(dateInput) {
  const d = new Date(dateInput);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export async function listMenus(req, res, next) {
  try {
    const menus = await prisma.messMenu.findMany({
      include: {
        optIns: true,
        feedbacks: {
          include: {
            student: { include: { user: { select: { name: true } } } },
          },
        },
      },
      orderBy: [{ date: 'asc' }, { mealType: 'asc' }],
    });

    const studentId = req.user.studentProfile?.id;

    const formatted = menus.map((menu) => {
      const optInCount = menu.optIns.filter((o) => o.optedIn).length;
      const myOptIn = studentId
        ? menu.optIns.find((o) => o.studentId === studentId)?.optedIn ?? true
        : null;
      const myFeedback = studentId
        ? menu.feedbacks.find((f) => f.studentId === studentId) || null
        : null;
      const avgRating =
        menu.feedbacks.length > 0
          ? Number(
              (
                menu.feedbacks.reduce((sum, f) => sum + f.rating, 0) /
                menu.feedbacks.length
              ).toFixed(1)
            )
          : null;

      return {
        id: menu.id,
        date: menu.date,
        dayOfWeek: menu.dayOfWeek,
        mealType: menu.mealType,
        items: menu.items,
        calories: menu.calories,
        optInCount,
        totalResponses: menu.optIns.length,
        myOptIn,
        myFeedback,
        avgRating,
        feedbackCount: menu.feedbacks.length,
        recentFeedbacks: menu.feedbacks.slice(0, 5),
      };
    });

    return res.json({ success: true, data: formatted });
  } catch (err) {
    next(err);
  }
}

export async function upsertMenu(req, res, next) {
  try {
    const normalizedDate = normalizeUtcDate(req.body.date);
    const dayOfWeek = normalizedDate.toLocaleDateString('en-US', {
      weekday: 'long',
      timeZone: 'UTC',
    });

    const menu = await prisma.messMenu.upsert({
      where: {
        date_mealType: {
          date: normalizedDate,
          mealType: req.body.mealType,
        },
      },
      update: {
        items: req.body.items,
        calories: req.body.calories ?? null,
        dayOfWeek,
      },
      create: {
        date: normalizedDate,
        dayOfWeek,
        mealType: req.body.mealType,
        items: req.body.items,
        calories: req.body.calories ?? null,
      },
    });

    return res.status(201).json({ success: true, data: menu });
  } catch (err) {
    next(err);
  }
}

export async function toggleOptIn(req, res, next) {
  try {
    if (!req.user.studentProfile) {
      throw new AppError('Only students can opt in or out of meals.', 403);
    }

    const { menuId, optedIn } = req.body;
    const record = await prisma.messOptIn.upsert({
      where: {
        studentId_menuId: {
          studentId: req.user.studentProfile.id,
          menuId,
        },
      },
      update: { optedIn },
      create: {
        studentId: req.user.studentProfile.id,
        menuId,
        optedIn,
      },
    });

    return res.json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
}

export async function submitFeedback(req, res, next) {
  try {
    if (!req.user.studentProfile) {
      throw new AppError('Only students can submit meal ratings.', 403);
    }

    const { menuId, rating, comment } = req.body;
    const feedback = await prisma.messFeedback.upsert({
      where: {
        studentId_menuId: {
          studentId: req.user.studentProfile.id,
          menuId,
        },
      },
      update: { rating, comment: comment || null },
      create: {
        studentId: req.user.studentProfile.id,
        menuId,
        rating,
        comment: comment || null,
      },
    });

    return res.status(201).json({ success: true, data: feedback });
  } catch (err) {
    next(err);
  }
}

export async function listWastage(_req, res, next) {
  try {
    const records = await prisma.messWastage.findMany({
      include: {
        recordedBy: { select: { id: true, name: true } },
      },
      orderBy: [{ date: 'desc' }, { mealType: 'asc' }],
    });

    const totalPreparedKg = records.reduce((s, r) => s + r.preparedKg, 0);
    const totalWastedKg = records.reduce((s, r) => s + r.wastedKg, 0);
    const wastagePercentage =
      totalPreparedKg > 0
        ? Number(((totalWastedKg / totalPreparedKg) * 100).toFixed(1))
        : 0;

    return res.json({
      success: true,
      summary: {
        totalPreparedKg: Number(totalPreparedKg.toFixed(1)),
        totalWastedKg: Number(totalWastedKg.toFixed(1)),
        wastagePercentage,
      },
      data: records,
    });
  } catch (err) {
    next(err);
  }
}

export async function recordWastage(req, res, next) {
  try {
    const normalizedDate = normalizeUtcDate(req.body.date);
    if (req.body.wastedKg > req.body.preparedKg) {
      throw new AppError('Wasted quantity cannot exceed prepared quantity.', 400);
    }

    const wastage = await prisma.messWastage.upsert({
      where: {
        date_mealType: {
          date: normalizedDate,
          mealType: req.body.mealType,
        },
      },
      update: {
        preparedKg: req.body.preparedKg,
        wastedKg: req.body.wastedKg,
        remarks: req.body.remarks || null,
        recordedById: req.user.id,
      },
      create: {
        date: normalizedDate,
        mealType: req.body.mealType,
        preparedKg: req.body.preparedKg,
        wastedKg: req.body.wastedKg,
        remarks: req.body.remarks || null,
        recordedById: req.user.id,
      },
    });

    await logActivity({
      actorId: req.user.id,
      action: 'MESS_WASTAGE_LOGGED',
      entityType: 'MessWastage',
      entityId: wastage.id,
      summary: `Logged ${wastage.mealType} wastage: ${wastage.wastedKg} kg / ${wastage.preparedKg} kg`,
    });

    return res.status(201).json({ success: true, data: wastage });
  } catch (err) {
    next(err);
  }
}
