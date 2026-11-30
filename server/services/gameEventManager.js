// server/services/gameEventManager.js
// Unit I: Node.js EventEmitter Implementation for Decoupled Game Domain Events
const EventEmitter = require('events');
const prisma = require('../config/prisma');

class GameEventManager extends EventEmitter {
  constructor() {
    super();
    this.io = null;
    this.eventLog = [];
    this.setupListeners();
  }

  attachSocketIO(io) {
    this.io = io;
  }

  emit(eventName, ...args) {
    if (eventName && eventName !== 'newListener' && eventName !== 'removeListener') {
      this.eventLog.push({
        type: eventName,
        payload: args[0] || {},
        timestamp: new Date().toISOString()
      });
      if (this.eventLog.length > 100) {
        this.eventLog.shift();
      }
    }
    return super.emit(eventName, ...args);
  }

  /**
   * Unit I: Asynchronous EventEmitter dispatch with standard Node.js error-first callback
   */
  publish(eventName, payload = {}, callback) {
    if (!eventName || typeof eventName !== 'string') {
      const err = new Error('Event name string is required');
      if (typeof callback === 'function') return callback(err);
      throw err;
    }

    const record = {
      type: eventName,
      payload,
      timestamp: new Date().toISOString()
    };

    process.nextTick(() => {
      this.emit(eventName, payload);
      if (typeof callback === 'function') {
        callback(null, record);
      }
    });

    return record;
  }

  getRecentEvents(limit = 20) {
    const safeLimit = Math.max(1, Math.min(100, Number(limit) || 20));
    return this.eventLog.slice(-safeLimit).reverse();
  }

  setupListeners() {
    // 1. Low Water Table Alarm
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
        if (data.userId) {
          await prisma.notification.create({
            data: {
              userId: data.userId,
              title: 'Aquifer Depletion Warning',
              message: `Water table dropped to ${data.depth} mbgl at Turn ${data.turn}. Deploy recharge structures immediately!`,
              type: 'ALARM'
            }
          });
        }
      } catch (err) {
        console.error('[GameEventManager] Error logging alarm:', err.message);
      }
    });

    // 2. Over-Exploitation Alarm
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

    // 3. Achievement Unlocks + Notification + XP Award
    this.on('ACHIEVEMENT_UNLOCKED', async (data) => {
      console.log(`[Event: ACHIEVEMENT_UNLOCKED] User ${data.userId} earned badge: ${data.achievementCode}`);
      try {
        const achievement = await prisma.achievement.findUnique({
          where: { code: data.achievementCode }
        });
        if (!achievement) return;

        const existing = await prisma.userAchievement.findUnique({
          where: {
            userId_achievementId: {
              userId: data.userId,
              achievementId: achievement.id
            }
          }
        });

        if (!existing) {
          await prisma.userAchievement.create({
            data: {
              userId: data.userId,
              achievementId: achievement.id
            }
          });

          const updatedUser = await prisma.user.update({
            where: { id: data.userId },
            data: {
              totalXp: { increment: achievement.xpReward },
              waterConservationScore: { increment: 4 },
              guardianCoins: { increment: 40 }
            }
          });

          // Level up calculation: every 200 XP = 1 level
          const newLevel = Math.max(1, Math.floor(updatedUser.totalXp / 200) + 1);
          if (newLevel !== updatedUser.level) {
            await prisma.user.update({
              where: { id: data.userId },
              data: { level: newLevel }
            });
          }

          await prisma.notification.create({
            data: {
              userId: data.userId,
              title: `Badge Unlocked: ${achievement.title}`,
              message: `${achievement.description} (+${achievement.xpReward} XP, +40 Guardian Coins)`,
              type: 'ACHIEVEMENT'
            }
          });
        }
      } catch (err) {
        console.error('[GameEventManager] Error awarding achievement:', err.message);
      }
    });

    // 4. Knowledge Card Discovery Event
    this.on('KNOWLEDGE_CARD_UNLOCKED', async ({ userId, cardCode, sourceType = 'MISSION' }) => {
      if (!userId || !cardCode) return;
      try {
        await prisma.knowledgeDiscovery.upsert({
          where: {
            userId_cardCode: { userId, cardCode }
          },
          update: {},
          create: { userId, cardCode, sourceType }
        });
      } catch (err) {
        console.error('[GameEventManager] Error unlocking knowledge card:', err.message);
      }
    });
  }
}

const gameEvents = new GameEventManager();
module.exports = gameEvents;
