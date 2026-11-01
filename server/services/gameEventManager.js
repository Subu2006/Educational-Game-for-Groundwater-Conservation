// server/services/gameEventManager.js
// Unit I: Node.js EventEmitter Implementation for Decoupled Game Domain Events
const EventEmitter = require('events');
const prisma = require('../config/prisma');

class GameEventManager extends EventEmitter {
  constructor() {
    super();
    this.setupListeners();
  }

  setupListeners() {
    // 1. Listen for Low Water Table Alarms
    this.on('ALARM_LOW_WATER_TABLE', async (data) => {
      console.log(`[Event: ALARM_LOW_WATER_TABLE] Session ${data.sessionId}: Depth dropped to ${data.depth} mbgl`);
      try {
        await prisma.auditLog.create({
          data: {
            userId: data.userId,
            action: 'ALARM_LOW_WATER_TABLE',
            details: JSON.stringify({
              sessionId: data.sessionId,
              depth: data.depth,
              turn: data.turn,
              alert: 'Critical depletion threshold exceeded. Wells at risk of dry-out.'
            })
          }
        });
      } catch (err) {
        console.error('[GameEventManager] Error logging alarm:', err.message);
      }
    });

    // 2. Listen for Over-Exploitation Events
    this.on('ALARM_OVER_EXPLOITATION', async (data) => {
      console.log(`[Event: ALARM_OVER_EXPLOITATION] Session ${data.sessionId}: SOE at ${data.stageOfExtraction}%`);
      try {
        await prisma.auditLog.create({
          data: {
            userId: data.userId,
            action: 'ALARM_OVER_EXPLOITATION',
            details: JSON.stringify({
              sessionId: data.sessionId,
              soe: data.stageOfExtraction,
              alert: 'Aquifer mining detected! Annual draft exceeds recharge capacity.'
            })
          }
        });
      } catch (err) {
        console.error('[GameEventManager] Error logging over-exploitation:', err.message);
      }
    });

    // 3. Listen for Achievement Awards
    this.on('ACHIEVEMENT_UNLOCKED', async (data) => {
      console.log(`[Event: ACHIEVEMENT_UNLOCKED] User ${data.userId} earned badge: ${data.achievementCode}`);
      try {
        const achievement = await prisma.achievement.findUnique({
          where: { code: data.achievementCode }
        });
        if (achievement) {
          await prisma.userAchievement.upsert({
            where: {
              userId_achievementId: {
                userId: data.userId,
                achievementId: achievement.id
              }
            },
            update: {},
            create: {
              userId: data.userId,
              achievementId: achievement.id
            }
          });

          // Award XP and update user conservation score
          await prisma.user.update({
            where: { id: data.userId },
            data: {
              totalXp: { increment: achievement.xpReward },
              waterConservationScore: { increment: 5 }
            }
          });
        }
      } catch (err) {
        console.error('[GameEventManager] Error awarding achievement:', err.message);
      }
    });
  }
}

// Export singleton instance
const gameEvents = new GameEventManager();
module.exports = gameEvents;
