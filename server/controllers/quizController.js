// server/controllers/quizController.js
// Unit II & V: Quizzes, Grading, and Teacher-Published AI Quiz Creation
const prisma = require('../config/prisma');
const gameEvents = require('../services/gameEventManager');
const { AppError } = require('../middleware/errorHandler');

class QuizController {
  static async getQuizzes(req, res, next) {
    try {
      const { topic, difficulty } = req.query;
      const where = {
        ...(topic && { topic }),
        ...(difficulty && { difficulty })
      };

      const quizzes = await prisma.quiz.findMany({
        where,
        include: {
          _count: { select: { questions: true } }
        },
        orderBy: { createdAt: 'asc' }
      });

      res.status(200).json({
        success: true,
        count: quizzes.length,
        quizzes
      });
    } catch (err) {
      next(err);
    }
  }

  static async getQuizById(req, res, next) {
    try {
      const { id } = req.params;
      const quiz = await prisma.quiz.findUnique({
        where: { id },
        include: {
          questions: {
            select: {
              id: true,
              question: true,
              options: true,
              xpReward: true
            }
          }
        }
      });

      if (!quiz) throw new AppError('Quiz not found.', 404);

      const formattedQuestions = quiz.questions.map((q) => ({
        ...q,
        options: JSON.parse(q.options)
      }));

      res.status(200).json({
        success: true,
        quiz: {
          ...quiz,
          questions: formattedQuestions
        }
      });
    } catch (err) {
      next(err);
    }
  }

  static async createQuiz(req, res, next) {
    try {
      const { title, topic = 'RECHARGE', difficulty = 'INTERMEDIATE', description, questions = [] } = req.body;
      if (!title || !Array.isArray(questions) || questions.length === 0) {
        throw new AppError('Quiz title and at least one question are required.', 400);
      }

      const created = await prisma.$transaction(async (tx) => {
        const quizRow = await tx.quiz.create({
          data: {
            title,
            topic,
            difficulty,
            description: description || `Faculty-curated assessment on ${topic}`,
            questions: {
              create: questions.map((q) => ({
                question: q.question,
                options: JSON.stringify(q.options),
                correctOptionIndex: Number(q.correctOptionIndex) || 0,
                explanation: q.explanation || 'Grounded in groundwater conservation science.',
                practicalTip: q.practicalTip || 'Apply this principle in the AquaQuest Simulator.',
                xpReward: Number(q.xpReward) || 25
              }))
            }
          },
          include: { _count: { select: { questions: true } } }
        });

        await tx.auditLog.create({
          data: {
            userId: req.user.id,
            action: 'QUIZ_PUBLISHED',
            details: JSON.stringify({ quizId: quizRow.id, title: quizRow.title, topic }),
            ipAddress: req.ip
          }
        });

        return quizRow;
      });

      res.status(201).json({
        success: true,
        message: 'Quiz published successfully to Quiz Arena!',
        quiz: created
      });
    } catch (err) {
      next(err);
    }
  }

  static async submitQuiz(req, res, next) {
    try {
      const { quizId, answers = [] } = req.body;
      const userId = req.user.id;

      const quiz = await prisma.quiz.findUnique({
        where: { id: quizId },
        include: { questions: true }
      });

      if (!quiz) throw new AppError('Quiz not found.', 404);

      let score = 0;
      let totalXpEarned = 0;
      const reviewDetails = [];

      quiz.questions.forEach((q, idx) => {
        const userAnswer = answers[idx];
        const isCorrect = userAnswer === q.correctOptionIndex;
        if (isCorrect) {
          score += 1;
          totalXpEarned += q.xpReward;
        }

        reviewDetails.push({
          questionId: q.id,
          question: q.question,
          options: JSON.parse(q.options),
          userAnswer,
          correctAnswer: q.correctOptionIndex,
          isCorrect,
          explanation: q.explanation,
          practicalTip: q.practicalTip
        });
      });

      const totalQuestions = quiz.questions.length;
      const percentage = Math.round((score / Math.max(1, totalQuestions)) * 100);
      const passed = percentage >= 70;

      const attempt = await prisma.$transaction(async (tx) => {
        const alreadyPassed = await tx.quizAttempt.findFirst({
          where: { userId, quizId, passed: true }
        });

        const createdAttempt = await tx.quizAttempt.create({
          data: {
            userId,
            quizId,
            score,
            totalQuestions,
            passed,
            answers: JSON.stringify(answers)
          }
        });

        // Award full XP on first pass; practice XP thereafter to prevent unlimited farming
        const netXpAward = alreadyPassed ? Math.min(20, Math.round(totalXpEarned * 0.25)) : totalXpEarned;
        if (netXpAward > 0) {
          const updatedUser = await tx.user.update({
            where: { id: userId },
            data: {
              totalXp: { increment: netXpAward },
              waterConservationScore: { increment: alreadyPassed ? 0 : passed ? 4 : 1 },
              guardianCoins: { increment: alreadyPassed ? 5 : passed ? 25 : 5 }
            }
          });
          const newLevel = Math.max(1, Math.floor(updatedUser.totalXp / 200) + 1);
          if (newLevel !== updatedUser.level) {
            await tx.user.update({ where: { id: userId }, data: { level: newLevel } });
          }

          await tx.xPTransaction.create({
            data: {
              userId,
              amount: netXpAward,
              reason: `Quiz "${quiz.title}" (${percentage}%)`,
              sourceType: alreadyPassed ? 'QUIZ_PRACTICE' : 'QUIZ',
              sourceId: createdAttempt.id
            }
          });
        }

        await tx.auditLog.create({
          data: {
            userId,
            action: 'QUIZ_SUBMITTED',
            details: JSON.stringify({ quizId, score, totalQuestions, passed, netXpAward }),
            ipAddress: req.ip
          }
        });

        return { createdAttempt, netXpAward };
      });

      if (percentage === 100) {
        gameEvents.emit('ACHIEVEMENT_UNLOCKED', {
          userId,
          achievementCode: 'HYDROLOGY_SCHOLAR'
        });
      }

      res.status(200).json({
        success: true,
        score,
        totalQuestions,
        percentage,
        passed,
        totalXpEarned,
        netXpAward: attempt.netXpAward,
        attemptId: attempt.createdAttempt.id,
        reviewDetails
      });
    } catch (err) {
      next(err);
    }
  }

  static async getUserAttempts(req, res, next) {
    try {
      const userId = req.user.id;
      const attempts = await prisma.quizAttempt.findMany({
        where: { userId },
        include: {
          quiz: { select: { title: true, topic: true, difficulty: true } }
        },
        orderBy: { createdAt: 'desc' },
        take: 20
      });

      res.status(200).json({
        success: true,
        count: attempts.length,
        attempts
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = QuizController;
