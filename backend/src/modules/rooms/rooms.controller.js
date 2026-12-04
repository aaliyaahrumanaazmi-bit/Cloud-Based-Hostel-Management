import { prisma } from '../../config/db.js';
import { AppError } from '../../middleware/errorHandler.js';
import { logActivity } from '../../utils/activityLogger.js';
import { scoreRoomsForStudent } from './smartAllocation.service.js';

export async function listBlocks(_req, res, next) {
  try {
    const blocks = await prisma.block.findMany({
      include: {
        rooms: {
          select: { id: true, capacity: true, currentOccupancy: true, isAvailable: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    const formatted = blocks.map((b) => {
      const totalCapacity = b.rooms.reduce((s, r) => s + r.capacity, 0);
      const occupiedBeds = b.rooms.reduce((s, r) => s + r.currentOccupancy, 0);
      return {
        ...b,
        totalRooms: b.rooms.length,
        totalCapacity,
        occupiedBeds,
        availableBeds: totalCapacity - occupiedBeds,
      };
    });

    return res.json({ success: true, data: formatted });
  } catch (err) {
    next(err);
  }
}

export async function createBlock(req, res, next) {
  try {
    const block = await prisma.block.create({ data: req.body });
    return res.status(201).json({ success: true, data: block });
  } catch (err) {
    next(err);
  }
}

export async function listRooms(req, res, next) {
  try {
    const { blockId, availableOnly } = req.query;
    const rooms = await prisma.room.findMany({
      where: {
        ...(blockId ? { blockId } : {}),
        ...(availableOnly === 'true' ? { isAvailable: true } : {}),
      },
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
      orderBy: [{ block: { name: 'asc' } }, { roomNumber: 'asc' }],
    });

    return res.json({ success: true, data: rooms });
  } catch (err) {
    next(err);
  }
}

export async function createRoom(req, res, next) {
  try {
    const room = await prisma.room.create({
      data: {
        ...req.body,
        currentOccupancy: 0,
        isAvailable: true,
      },
      include: { block: true },
    });
    return res.status(201).json({ success: true, data: room });
  } catch (err) {
    next(err);
  }
}

export async function assignStudentToRoom(studentId, roomId, matchScore = null, actorId = null) {
  const allocation = await prisma.$transaction(async (tx) => {
    const student = await tx.studentProfile.findUnique({
      where: { id: studentId },
      include: { user: true },
    });
    if (!student) throw new AppError('Student not found.', 404);

    const targetRoom = await tx.room.findUnique({
      where: { id: roomId },
      include: { block: true },
    });
    if (!targetRoom) throw new AppError('Room not found.', 404);
    if (!targetRoom.isAvailable || targetRoom.currentOccupancy >= targetRoom.capacity) {
      throw new AppError('Selected room is already at full capacity.', 400);
    }

    // Vacate any existing active allocation before creating the new one
    const previousAllocations = await tx.roomAllocation.findMany({
      where: { studentId, isActive: true },
    });

    for (const prev of previousAllocations) {
      await tx.roomAllocation.update({
        where: { id: prev.id },
        data: { isActive: false, vacatedAt: new Date() },
      });

      const prevRoom = await tx.room.findUnique({ where: { id: prev.roomId } });
      if (prevRoom) {
        const nextOcc = Math.max(0, prevRoom.currentOccupancy - 1);
        await tx.room.update({
          where: { id: prevRoom.id },
          data: {
            currentOccupancy: nextOcc,
            isAvailable: nextOcc < prevRoom.capacity,
          },
        });
      }
    }

    const newAlloc = await tx.roomAllocation.create({
      data: {
        studentId,
        roomId,
        matchScore,
        isActive: true,
      },
      include: {
        room: { include: { block: true } },
        student: { include: { user: { select: { name: true, email: true } } } },
      },
    });

    const newOcc = targetRoom.currentOccupancy + 1;
    await tx.room.update({
      where: { id: roomId },
      data: {
        currentOccupancy: newOcc,
        isAvailable: newOcc < targetRoom.capacity,
      },
    });

    return newAlloc;
  });

  await logActivity({
    actorId,
    action: 'ROOM_ALLOCATED',
    entityType: 'RoomAllocation',
    entityId: allocation.id,
    summary: `Allocated ${allocation.student.user.name} to ${allocation.room.block.name} - Room ${allocation.room.roomNumber}`,
  });

  return allocation;
}

export async function allocateRoom(req, res, next) {
  try {
    const { studentId, roomId, matchScore } = req.body;
    const allocation = await assignStudentToRoom(studentId, roomId, matchScore ?? null, req.user.id);
    return res.status(201).json({ success: true, data: allocation });
  } catch (err) {
    next(err);
  }
}

export async function getSmartMatchSuggestions(req, res, next) {
  try {
    const { studentId } = req.params;
    const student = await prisma.studentProfile.findUnique({
      where: { id: studentId },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    if (!student) throw new AppError('Student not found.', 404);

    const candidateRooms = await prisma.room.findMany({
      where: { isAvailable: true },
      include: {
        block: true,
        allocations: {
          where: { isActive: true },
          include: {
            student: {
              include: { user: { select: { id: true, name: true } } },
            },
          },
        },
      },
    });

    const suggestions = scoreRoomsForStudent(student, candidateRooms);
    return res.json({
      success: true,
      student: {
        id: student.id,
        name: student.user.name,
        rollNumber: student.rollNumber,
        branch: student.branch,
        year: student.year,
        sleepSchedule: student.sleepSchedule,
        studyHabit: student.studyHabit,
        cleanlinessLevel: student.cleanlinessLevel,
      },
      suggestions,
    });
  } catch (err) {
    next(err);
  }
}

export async function smartAllocateRoom(req, res, next) {
  try {
    const { studentId } = req.params;
    const student = await prisma.studentProfile.findUnique({ where: { id: studentId } });
    if (!student) throw new AppError('Student not found.', 404);

    const candidateRooms = await prisma.room.findMany({
      where: { isAvailable: true },
      include: {
        block: true,
        allocations: {
          where: { isActive: true },
          include: {
            student: { include: { user: { select: { id: true, name: true } } } },
          },
        },
      },
    });

    const suggestions = scoreRoomsForStudent(student, candidateRooms);
    if (!suggestions.length) {
      throw new AppError('No compatible vacant rooms are currently available.', 400);
    }

    const topMatch = suggestions[0];
    const allocation = await assignStudentToRoom(
      studentId,
      topMatch.roomId,
      topMatch.matchScore,
      req.user.id
    );

    return res.status(201).json({
      success: true,
      message: `Smart-allocated to ${topMatch.blockName} Room ${topMatch.roomNumber} (${topMatch.matchScore}% match)`,
      data: allocation,
      matchDetails: topMatch,
    });
  } catch (err) {
    next(err);
  }
}
