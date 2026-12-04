import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function utcDayOffset(days) {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days));
}

async function main() {
  console.log('Seeding Cloud-Based Hostel Management System database...');

  // Clean existing records in dependency order for idempotent seeding
  await prisma.activityLog.deleteMany();
  await prisma.messWastage.deleteMany();
  await prisma.messFeedback.deleteMany();
  await prisma.messOptIn.deleteMany();
  await prisma.messMenu.deleteMany();
  await prisma.attendanceLog.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.feeRecord.deleteMany();
  await prisma.roomAllocation.deleteMany();
  await prisma.room.deleteMany();
  await prisma.block.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.user.deleteMany();

  const adminHash = await bcrypt.hash('Admin@123', 10);
  const wardenHash = await bcrypt.hash('Warden@123', 10);
  const messHash = await bcrypt.hash('Mess@123', 10);
  const studentHash = await bcrypt.hash('Student@123', 10);

  // 1. Staff Users
  const admin = await prisma.user.create({
    data: {
      name: 'Dr. Vikram Mehta',
      email: 'admin@hostel.edu',
      passwordHash: adminHash,
      role: 'ADMIN',
      phone: '+919800000001',
    },
  });

  const warden = await prisma.user.create({
    data: {
      name: 'Prof. Anjali Sharma',
      email: 'warden@hostel.edu',
      passwordHash: wardenHash,
      role: 'WARDEN',
      phone: '+919800000002',
    },
  });

  const messStaff = await prisma.user.create({
    data: {
      name: 'Ramesh Nair',
      email: 'mess@hostel.edu',
      passwordHash: messHash,
      role: 'MESS_STAFF',
      phone: '+919800000003',
    },
  });

  // 2. Blocks & Rooms
  const blockA = await prisma.block.create({
    data: {
      name: 'Block A (Aryabhatta)',
      genderType: 'MALE',
      totalFloors: 3,
      wardenName: 'Prof. Anjali Sharma',
    },
  });

  const blockB = await prisma.block.create({
    data: {
      name: 'Block B (Kalpana)',
      genderType: 'FEMALE',
      totalFloors: 3,
      wardenName: 'Prof. Anjali Sharma',
    },
  });

  const roomA101 = await prisma.room.create({
    data: {
      blockId: blockA.id,
      roomNumber: '101',
      floor: 1,
      capacity: 2,
      currentOccupancy: 1,
      roomType: 'DOUBLE',
      monthlyRent: 6500,
      isAvailable: true,
    },
  });

  const roomA102 = await prisma.room.create({
    data: {
      blockId: blockA.id,
      roomNumber: '102',
      floor: 1,
      capacity: 2,
      currentOccupancy: 1,
      roomType: 'DOUBLE',
      monthlyRent: 6500,
      isAvailable: true,
    },
  });

  const roomA201 = await prisma.room.create({
    data: {
      blockId: blockA.id,
      roomNumber: '201',
      floor: 2,
      capacity: 3,
      currentOccupancy: 0,
      roomType: 'TRIPLE',
      monthlyRent: 5200,
      isAvailable: true,
    },
  });

  const roomB201 = await prisma.room.create({
    data: {
      blockId: blockB.id,
      roomNumber: '201',
      floor: 2,
      capacity: 2,
      currentOccupancy: 2,
      roomType: 'DOUBLE',
      monthlyRent: 6500,
      isAvailable: false,
    },
  });

  await prisma.room.create({
    data: {
      blockId: blockB.id,
      roomNumber: '202',
      floor: 2,
      capacity: 2,
      currentOccupancy: 0,
      roomType: 'DOUBLE',
      monthlyRent: 6500,
      isAvailable: true,
    },
  });

  // 3. Demo Students
  const aaravUser = await prisma.user.create({
    data: {
      name: 'Aarav Patel',
      email: 'aarav@hostel.edu',
      passwordHash: studentHash,
      role: 'STUDENT',
      phone: '+919811111101',
      studentProfile: {
        create: {
          rollNumber: '22CSE101',
          branch: 'CSE',
          year: 2,
          gender: 'MALE',
          guardianName: 'Rajesh Patel',
          guardianEmail: 'rajesh.patel@example.com',
          guardianPhone: '+919811111199',
          sleepSchedule: 'NIGHT_OWL',
          studyHabit: 'QUIET',
          cleanlinessLevel: 4,
          qrToken: 'HOSTEL-QR-AARAV101',
        },
      },
    },
    include: { studentProfile: true },
  });

  const rohanUser = await prisma.user.create({
    data: {
      name: 'Rohan Verma',
      email: 'rohan@hostel.edu',
      passwordHash: studentHash,
      role: 'STUDENT',
      phone: '+919811111102',
      studentProfile: {
        create: {
          rollNumber: '22CSE108',
          branch: 'CSE',
          year: 2,
          gender: 'MALE',
          guardianName: 'Sunil Verma',
          guardianEmail: 'sunil.verma@example.com',
          guardianPhone: '+919811111198',
          sleepSchedule: 'NIGHT_OWL',
          studyHabit: 'QUIET',
          cleanlinessLevel: 4,
          qrToken: 'HOSTEL-QR-ROHAN108',
        },
      },
    },
    include: { studentProfile: true },
  });

  const kabirUser = await prisma.user.create({
    data: {
      name: 'Kabir Joshi',
      email: 'kabir@hostel.edu',
      passwordHash: studentHash,
      role: 'STUDENT',
      phone: '+919811111103',
      studentProfile: {
        create: {
          rollNumber: '24MECH042',
          branch: 'MECH',
          year: 1,
          gender: 'MALE',
          guardianName: 'Manoj Joshi',
          guardianEmail: 'manoj.joshi@example.com',
          guardianPhone: '+919811111197',
          sleepSchedule: 'EARLY_BIRD',
          studyHabit: 'MUSIC_OK',
          cleanlinessLevel: 3,
          qrToken: 'HOSTEL-QR-KABIR042',
        },
      },
    },
    include: { studentProfile: true },
  });

  const priyaUser = await prisma.user.create({
    data: {
      name: 'Priya Deshmukh',
      email: 'priya@hostel.edu',
      passwordHash: studentHash,
      role: 'STUDENT',
      phone: '+919811111104',
      studentProfile: {
        create: {
          rollNumber: '21ECE019',
          branch: 'ECE',
          year: 3,
          gender: 'FEMALE',
          guardianName: 'Sneha Deshmukh',
          guardianEmail: 'sneha.d@example.com',
          guardianPhone: '+919811111196',
          sleepSchedule: 'EARLY_BIRD',
          studyHabit: 'GROUP_STUDY',
          cleanlinessLevel: 5,
          qrToken: 'HOSTEL-QR-PRIYA019',
        },
      },
    },
    include: { studentProfile: true },
  });

  const nehaUser = await prisma.user.create({
    data: {
      name: 'Neha Kulkarni',
      email: 'neha@hostel.edu',
      passwordHash: studentHash,
      role: 'STUDENT',
      phone: '+919811111105',
      studentProfile: {
        create: {
          rollNumber: '21ECE025',
          branch: 'ECE',
          year: 3,
          gender: 'FEMALE',
          guardianName: 'Prakash Kulkarni',
          guardianEmail: 'prakash.k@example.com',
          guardianPhone: '+919811111195',
          sleepSchedule: 'EARLY_BIRD',
          studyHabit: 'QUIET',
          cleanlinessLevel: 5,
          qrToken: 'HOSTEL-QR-NEHA025',
        },
      },
    },
    include: { studentProfile: true },
  });

  // 4. Room Allocations (Note: Rohan Verma is intentionally unallocated for Smart Match demo!)
  await prisma.roomAllocation.createMany({
    data: [
      { studentId: aaravUser.studentProfile.id, roomId: roomA101.id, matchScore: 92 },
      { studentId: kabirUser.studentProfile.id, roomId: roomA102.id, matchScore: 84 },
      { studentId: priyaUser.studentProfile.id, roomId: roomB201.id, matchScore: 95 },
      { studentId: nehaUser.studentProfile.id, roomId: roomB201.id, matchScore: 95 },
    ],
  });

  // 5. Fee Records
  const nextMonth = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);
  const lastWeek = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  await prisma.feeRecord.createMany({
    data: [
      {
        studentId: aaravUser.studentProfile.id,
        semester: 'Spring 2026 Hostel Fee',
        amount: 39000,
        dueDate: nextMonth,
        status: 'PENDING',
      },
      {
        studentId: aaravUser.studentProfile.id,
        semester: 'Autumn 2025 Hostel Fee',
        amount: 39000,
        dueDate: lastWeek,
        status: 'PAID',
        razorpayOrderId: 'order_seed_001',
        razorpayPaymentId: 'pay_seed_001',
        receiptNumber: 'RCPT-20250810-A101',
        paidAt: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000),
      },
      {
        studentId: kabirUser.studentProfile.id,
        semester: 'Spring 2026 Hostel Fee',
        amount: 39000,
        dueDate: lastWeek,
        status: 'OVERDUE',
      },
      {
        studentId: priyaUser.studentProfile.id,
        semester: 'Spring 2026 Hostel Fee',
        amount: 39000,
        dueDate: nextMonth,
        status: 'PAID',
        razorpayOrderId: 'order_seed_002',
        razorpayPaymentId: 'pay_seed_002',
        receiptNumber: 'RCPT-20260115-B201',
        paidAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      },
    ],
  });

  // 6. Complaints with 48h SLA
  const now = Date.now();
  await prisma.complaint.createMany({
    data: [
      {
        studentId: aaravUser.studentProfile.id,
        title: 'Ceiling fan regulator sparking in Room 101',
        description: 'The speed regulator makes a crackling noise above level 3.',
        category: 'ELECTRICAL',
        status: 'IN_PROGRESS',
        assignedToId: warden.id,
        slaDeadline: new Date(now + 30 * 60 * 60 * 1000),
      },
      {
        studentId: kabirUser.studentProfile.id,
        title: 'Wi-Fi access point disconnected on Block A Floor 1',
        description: 'No internet signal since Tuesday evening.',
        category: 'INTERNET',
        status: 'ESCALATED',
        assignedToId: admin.id,
        createdAt: new Date(now - 54 * 60 * 60 * 1000),
        slaDeadline: new Date(now - 6 * 60 * 60 * 1000),
        escalatedAt: new Date(now - 5 * 60 * 60 * 1000),
      },
      {
        studentId: priyaUser.studentProfile.id,
        title: 'Bathroom tap leaking continuously',
        description: 'Cold water tap washer needs replacement in Room 201.',
        category: 'PLUMBING',
        status: 'RESOLVED',
        assignedToId: warden.id,
        slaDeadline: new Date(now - 24 * 60 * 60 * 1000),
        resolvedAt: new Date(now - 28 * 60 * 60 * 1000),
        resolutionNote: 'Washer replaced by hostel plumber.',
      },
    ],
  });

  // 7. Attendance Logs
  await prisma.attendanceLog.createMany({
    data: [
      {
        studentId: aaravUser.studentProfile.id,
        direction: 'EXIT',
        timestamp: new Date(now - 5 * 60 * 60 * 1000),
        isLate: false,
        parentNotified: true,
        scannedById: warden.id,
      },
      {
        studentId: aaravUser.studentProfile.id,
        direction: 'ENTRY',
        timestamp: new Date(now - 2 * 60 * 60 * 1000),
        isLate: false,
        parentNotified: true,
        scannedById: warden.id,
      },
      {
        studentId: kabirUser.studentProfile.id,
        direction: 'ENTRY',
        timestamp: new Date(now - 24 * 60 * 60 * 1000),
        isLate: true,
        parentNotified: true,
        scannedById: warden.id,
        note: 'Late entry flagged after 22:00 curfew',
      },
    ],
  });

  // 8. Mess Menu, Opt-Ins, Feedback & Wastage
  const today = utcDayOffset(0);
  const tomorrow = utcDayOffset(1);
  const yesterday = utcDayOffset(-1);

  const todayBreakfast = await prisma.messMenu.create({
    data: {
      date: today,
      dayOfWeek: today.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }),
      mealType: 'BREAKFAST',
      items: 'Poha, Boiled Eggs / Sprouts, Masala Chai, Banana',
      calories: 520,
    },
  });

  const todayLunch = await prisma.messMenu.create({
    data: {
      date: today,
      dayOfWeek: today.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }),
      mealType: 'LUNCH',
      items: 'Dal Tadka, Paneer Butter Masala, Jeera Rice, Phulka, Salad',
      calories: 780,
    },
  });

  const todayDinner = await prisma.messMenu.create({
    data: {
      date: today,
      dayOfWeek: today.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }),
      mealType: 'DINNER',
      items: 'Veg Pulao, Rajma Masala, Boondi Raita, Gulab Jamun',
      calories: 740,
    },
  });

  await prisma.messMenu.create({
    data: {
      date: tomorrow,
      dayOfWeek: tomorrow.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }),
      mealType: 'BREAKFAST',
      items: 'Aloo Paratha, Curd, Pickle, Coffee',
      calories: 560,
    },
  });

  await prisma.messOptIn.createMany({
    data: [
      { studentId: aaravUser.studentProfile.id, menuId: todayBreakfast.id, optedIn: true },
      { studentId: aaravUser.studentProfile.id, menuId: todayLunch.id, optedIn: true },
      { studentId: aaravUser.studentProfile.id, menuId: todayDinner.id, optedIn: false },
      { studentId: priyaUser.studentProfile.id, menuId: todayLunch.id, optedIn: true },
    ],
  });

  await prisma.messFeedback.createMany({
    data: [
      {
        studentId: aaravUser.studentProfile.id,
        menuId: todayLunch.id,
        rating: 5,
        comment: 'Paneer curry was fresh and well spiced!',
      },
      {
        studentId: priyaUser.studentProfile.id,
        menuId: todayBreakfast.id,
        rating: 4,
        comment: 'Good breakfast, tea could be hotter.',
      },
    ],
  });

  await prisma.messWastage.createMany({
    data: [
      {
        date: yesterday,
        mealType: 'LUNCH',
        preparedKg: 85,
        wastedKg: 6.5,
        remarks: 'Slightly extra rice left over',
        recordedById: messStaff.id,
      },
      {
        date: yesterday,
        mealType: 'DINNER',
        preparedKg: 78,
        wastedKg: 4.2,
        remarks: 'Opt-in count helped reduce waste',
        recordedById: messStaff.id,
      },
      {
        date: today,
        mealType: 'BREAKFAST',
        preparedKg: 55,
        wastedKg: 2.1,
        remarks: 'Minimal wastage',
        recordedById: messStaff.id,
      },
    ],
  });

  // 9. Recent Activity Log
  await prisma.activityLog.createMany({
    data: [
      {
        actorId: warden.id,
        action: 'LATE_ENTRY_FLAGGED',
        entityType: 'AttendanceLog',
        summary: 'Kabir Joshi (24MECH042) flagged for late entry after 22:00 curfew',
      },
      {
        actorId: aaravUser.id,
        action: 'COMPLAINT_CREATED',
        entityType: 'Complaint',
        summary: 'Aarav Patel raised Electrical complaint for Room 101',
      },
      {
        actorId: priyaUser.id,
        action: 'FEE_PAID',
        entityType: 'FeeRecord',
        summary: 'Priya Deshmukh paid INR 39,000 (RCPT-20260115-B201)',
      },
      {
        actorId: messStaff.id,
        action: 'MESS_WASTAGE_LOGGED',
        entityType: 'MessWastage',
        summary: 'Logged BREAKFAST wastage: 2.1 kg / 55 kg',
      },
    ],
  });

  console.log('Seed completed successfully!');
  console.log('Demo Accounts:');
  console.log('  Admin:      admin@hostel.edu / Admin@123');
  console.log('  Warden:     warden@hostel.edu / Warden@123');
  console.log('  Mess Staff: mess@hostel.edu / Mess@123');
  console.log('  Student:    aarav@hostel.edu / Student@123');
  console.log('  Student 2:  rohan@hostel.edu / Student@123 (unallocated for Smart Match)');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
