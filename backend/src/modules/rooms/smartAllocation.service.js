/**
 * Smart Roommate & Room Allocation Engine
 * Owner: Member 2 (Backend Innovation)
 *
 * Scores candidate rooms (0-100) based on compatibility with existing roommates
 * across sleep schedule, study habits, academic branch, year, and cleanliness.
 */

export function calculatePairCompatibility(studentA, studentB) {
  let score = 0;
  const reasons = [];

  // 1. Sleep schedule (max 35 pts)
  if (studentA.sleepSchedule === studentB.sleepSchedule) {
    score += 35;
    reasons.push(`Matching sleep schedule (${studentA.sleepSchedule})`);
  } else if (
    studentA.sleepSchedule === 'FLEXIBLE' ||
    studentB.sleepSchedule === 'FLEXIBLE'
  ) {
    score += 22;
    reasons.push('Flexible sleep compatibility');
  } else {
    score += 5;
  }

  // 2. Study habit (max 25 pts)
  if (studentA.studyHabit === studentB.studyHabit) {
    score += 25;
    reasons.push(`Matching study habit (${studentA.studyHabit})`);
  } else if (
    studentA.studyHabit === 'GROUP_STUDY' &&
    studentB.studyHabit === 'MUSIC_OK'
  ) {
    score += 12;
  } else {
    score += 6;
  }

  // 3. Branch match (max 15 pts)
  if (studentA.branch?.toLowerCase() === studentB.branch?.toLowerCase()) {
    score += 15;
    reasons.push(`Same branch (${studentA.branch})`);
  } else {
    score += 7;
  }

  // 4. Academic year proximity (max 15 pts)
  const yearDiff = Math.abs((studentA.year || 1) - (studentB.year || 1));
  if (yearDiff === 0) {
    score += 15;
    reasons.push(`Same academic year (Year ${studentA.year})`);
  } else if (yearDiff === 1) {
    score += 10;
    reasons.push('Adjacent academic year');
  } else {
    score += 4;
  }

  // 5. Cleanliness alignment (max 10 pts)
  const cleanDiff = Math.abs(
    (studentA.cleanlinessLevel || 3) - (studentB.cleanlinessLevel || 3)
  );
  const cleanScore = Math.max(0, 10 - cleanDiff * 3);
  score += cleanScore;
  if (cleanDiff <= 1) {
    reasons.push('Aligned cleanliness preference');
  }

  return { score: Math.min(100, Math.round(score)), reasons };
}

export function scoreRoomsForStudent(student, candidateRooms) {
  const suggestions = candidateRooms
    .filter((room) => room.isAvailable && room.currentOccupancy < room.capacity)
    .filter((room) => !room.block || room.block.genderType === student.gender || room.block.genderType === 'OTHER')
    .map((room) => {
      const roommates = (room.allocations || [])
        .filter((a) => a.isActive && a.student && a.student.id !== student.id)
        .map((a) => a.student);

      if (roommates.length === 0) {
        return {
          roomId: room.id,
          roomNumber: room.roomNumber,
          floor: room.floor,
          blockName: room.block?.name || 'Main Block',
          roomType: room.roomType,
          capacity: room.capacity,
          currentOccupancy: room.currentOccupancy,
          monthlyRent: room.monthlyRent,
          matchScore: 78,
          reasons: ['Vacant room ready for fresh roommate pairing'],
          roommates: [],
        };
      }

      const pairResults = roommates.map((mate) => calculatePairCompatibility(student, mate));
      const avgScore = Math.round(
        pairResults.reduce((acc, r) => acc + r.score, 0) / pairResults.length
      );
      const uniqueReasons = [...new Set(pairResults.flatMap((r) => r.reasons))];

      return {
        roomId: room.id,
        roomNumber: room.roomNumber,
        floor: room.floor,
        blockName: room.block?.name || 'Main Block',
        roomType: room.roomType,
        capacity: room.capacity,
        currentOccupancy: room.currentOccupancy,
        monthlyRent: room.monthlyRent,
        matchScore: avgScore,
        reasons: uniqueReasons.length ? uniqueReasons : ['Available bed in compatible block'],
        roommates: roommates.map((m) => ({
          id: m.id,
          name: m.user?.name || m.rollNumber,
          branch: m.branch,
          year: m.year,
          sleepSchedule: m.sleepSchedule,
          studyHabit: m.studyHabit,
        })),
      };
    });

  return suggestions.sort((a, b) => b.matchScore - a.matchScore);
}
