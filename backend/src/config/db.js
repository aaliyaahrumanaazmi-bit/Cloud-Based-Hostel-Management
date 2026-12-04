import { PrismaClient } from '@prisma/client';

// Prevent multiple PrismaClient instances during hot-reload in development
const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__hostelPrisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__hostelPrisma = prisma;
}
