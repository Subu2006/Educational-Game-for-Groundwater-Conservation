// server/scripts/ensureSeed.js
// Non-destructive startup helper for cloud deployment (Render, Railway, Docker):
// Only invokes seed.js when the relational User table is empty, preserving production user data across restarts.
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const path = require('path');
const { execFileSync } = require('child_process');
const prisma = require('../config/prisma');

async function ensureSeed() {
  try {
    const userCount = await prisma.user.count();
    await prisma.$disconnect();

    if (userCount > 0) {
      console.log(`[Deploy Boot] Database already initialized (${userCount} user records present). Skipping seed.`);
      return;
    }

    console.log('[Deploy Boot] Empty database detected. Running initial seed script...');
    execFileSync(process.execPath, [path.join(__dirname, 'seed.js')], {
      stdio: 'inherit',
      env: process.env
    });
  } catch (err) {
    console.error('[Deploy Boot] Warning during ensureSeed:', err.message);
    await prisma.$disconnect().catch(() => {});
  }
}

ensureSeed();
