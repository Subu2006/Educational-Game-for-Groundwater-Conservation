// server/config/prisma.js
// Prisma Client Singleton Instance (AWD Unit V)

const { PrismaClient } = require('@prisma/client');

let prisma;

if (process.env.NODE_ENV === 'production') {
  prisma = new PrismaClient();
} else {
  // Prevent multiple instances during development / hot-reloads
  if (!global.__db) {
    global.__db = new PrismaClient({
      log: process.env.DEBUG_PRISMA ? ['query', 'info', 'warn', 'error'] : ['error']
    });
  }
  prisma = global.__db;
}

module.exports = prisma;

