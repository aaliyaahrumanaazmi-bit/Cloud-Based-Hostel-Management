import {
  calculatePairCompatibility,
  scoreRoomsForStudent,
} from '../src/modules/rooms/smartAllocation.service.js';
import { isLateEntry } from '../src/modules/attendance/attendance.controller.js';
import { isComplaintSlaBreached } from '../src/modules/complaints/complaints.controller.js';

describe('Smart Roommate Allocation Scoring', () => {
  const rohan = {
    id: 'stu-rohan',
    branch: 'CSE',
    year: 2,
    gender: 'MALE',
    sleepSchedule: 'NIGHT_OWL',
    studyHabit: 'QUIET',
    cleanlinessLevel: 4,
  };

  const compatibleMate = {
    id: 'stu-aarav',
    branch: 'CSE',
    year: 2,
    sleepSchedule: 'NIGHT_OWL',
    studyHabit: 'QUIET',
    cleanlinessLevel: 4,
    user: { name: 'Aarav' },
  };

  const incompatibleMate = {
    id: 'stu-kabir',
    branch: 'MECH',
    year: 4,
    sleepSchedule: 'EARLY_BIRD',
    studyHabit: 'MUSIC_OK',
    cleanlinessLevel: 1,
    user: { name: 'Kabir' },
  };

  test('scores identical preferences higher than mismatched preferences', () => {
    const high = calculatePairCompatibility(rohan, compatibleMate);
    const low = calculatePairCompatibility(rohan, incompatibleMate);
    expect(high.score).toBe(100);
    expect(low.score).toBeLessThan(40);
  });

  test('filters full or wrong-gender rooms and ranks best roommate match first', () => {
    const rooms = [
      {
        id: 'room-low',
        roomNumber: '102',
        floor: 1,
        capacity: 2,
        currentOccupancy: 1,
        isAvailable: true,
        roomType: 'DOUBLE',
        monthlyRent: 6500,
        block: { name: 'Block A', genderType: 'MALE' },
        allocations: [{ isActive: true, student: incompatibleMate }],
      },
      {
        id: 'room-high',
        roomNumber: '101',
        floor: 1,
        capacity: 2,
        currentOccupancy: 1,
        isAvailable: true,
        roomType: 'DOUBLE',
        monthlyRent: 6500,
        block: { name: 'Block A', genderType: 'MALE' },
        allocations: [{ isActive: true, student: compatibleMate }],
      },
      {
        id: 'room-female',
        roomNumber: '201',
        floor: 2,
        capacity: 2,
        currentOccupancy: 0,
        isAvailable: true,
        roomType: 'DOUBLE',
        monthlyRent: 6500,
        block: { name: 'Block B', genderType: 'FEMALE' },
        allocations: [],
      },
    ];

    const ranked = scoreRoomsForStudent(rohan, rooms);
    expect(ranked).toHaveLength(2);
    expect(ranked[0].roomId).toBe('room-high');
    expect(ranked[0].matchScore).toBe(100);
  });
});

describe('QR Gate Pass Curfew Evaluation', () => {
  test('flags ENTRY after 22:00 curfew as late', () => {
    const lateTime = new Date(2026, 2, 10, 22, 15, 0);
    expect(isLateEntry('ENTRY', lateTime, 22, 0)).toBe(true);
  });

  test('allows ENTRY before 22:00 curfew', () => {
    const onTime = new Date(2026, 2, 10, 21, 45, 0);
    expect(isLateEntry('ENTRY', onTime, 22, 0)).toBe(false);
  });

  test('does not flag EXIT after 22:00 as late entry', () => {
    const exitTime = new Date(2026, 2, 10, 23, 0, 0);
    expect(isLateEntry('EXIT', exitTime, 22, 0)).toBe(false);
  });
});

describe('Complaint 48-Hour SLA Evaluation', () => {
  const now = new Date('2026-03-10T12:00:00Z');

  test('detects SLA breach for unresolved ticket past deadline', () => {
    expect(
      isComplaintSlaBreached(
        { status: 'ASSIGNED', slaDeadline: '2026-03-10T10:00:00Z' },
        now
      )
    ).toBe(true);
  });

  test('does not flag RESOLVED ticket as breached', () => {
    expect(
      isComplaintSlaBreached(
        { status: 'RESOLVED', slaDeadline: '2026-03-10T10:00:00Z' },
        now
      )
    ).toBe(false);
  });

  test('does not flag active ticket still within 48h SLA window', () => {
    expect(
      isComplaintSlaBreached(
        { status: 'IN_PROGRESS', slaDeadline: '2026-03-11T10:00:00Z' },
        now
      )
    ).toBe(false);
  });
});
