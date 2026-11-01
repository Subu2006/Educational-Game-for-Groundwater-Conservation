// server/controllers/quizController.js
// Unit II & V: Quizzes and Knowledge Assessment Controller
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
        }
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
              // correctOptionIndex and explanation are kept hidden until submission!
            }
          }
        }
      });

      if (!quiz) {
        throw new AppError('Quiz not found.', 404);
      }

      // Parse JSON stringified options for frontend convenience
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

  static async submitQuiz(req, res, next) {
    try {
      const { quizId, answers = [] } = req.body;
      const userId = req.user.id;

      const quiz = await prisma.quiz.findUnique({
        where: { id: quizId },
        include: { questions: true }
      });

      if (!quiz) {
        throw new AppError('Quiz not found.', 404);
      }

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
      const percentage = Math.round((score / totalQuestions) * 100);
      const passed = percentage >= 70;

      // Persist attempt in Prisma
      const attempt = await prisma.quizAttempt.create({
        data: {
          userId,
          quizId,
          score,
          totalQuestions,
          passed,
          answers: JSON.stringify(answers)
        }
      });

      // Award XP and increment conservation score
      if (totalXpEarned > 0) {
        await prisma.user.update({
          where: { id: userId },
          data: {
            totalXp: { increment: totalXpEarned },
            waterConservationScore: { increment: passed ? 5 : 2 }
          }
        });
      }

      // Check if user earned the Quiz Master achievement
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
        attemptId: attempt.id,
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
