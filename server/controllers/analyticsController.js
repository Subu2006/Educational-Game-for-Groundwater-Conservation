// server/controllers/analyticsController.js
// Unit II & V: Analytics, Performance Tracking, and Leaderboards
const prisma = require('../config/prisma');

class AnalyticsController {
  /**
   * Global Student Sustainability Leaderboard
   */
  static async getLeaderboard(req, res, next) {
    try {
      const limit = parseInt(req.query.limit) || 20;

      const topStudents = await prisma.user.findMany({
        where: { role: 'STUDENT' },
        orderBy: [
          { waterConservationScore: 'desc' },
          { totalXp: 'desc' }
        ],
        take: limit,
        select: {
          id: true,
          username: true,
          fullName: true,
          avatar: true,
          waterConservationScore: true,
          totalXp: true,
          level: true,
          _count: {
            select: { gameSessions: true, achievements: true }
          }
        }
      });

      res.status(200).json({
        success: true,
        count: topStudents.length,
        leaderboard: topStudents
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Student Dashboard Analytics (Real Metrics, Radar Chart Dimensions, Milestones)
   */
  static async getStudentDashboard(req, res, next) {
    try {
      const userId = req.user.id;

      // 1. Fetch user profile + achievements
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          achievements: {
            include: { achievement: true }
          }
        }
      });

      // 2. Fetch past game sessions
      const sessions = await prisma.gameSession.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 10
      });

      // 3. Fetch quiz attempts
      const quizAttempts = await prisma.quizAttempt.findMany({
        where: { userId },
        include: { quiz: true },
        orderBy: { createdAt: 'desc' }
      });

      // 4. Compute Aggregate Statistics
      const totalGames = sessions.length;
      const gamesWon = sessions.filter((s) => s.status === 'WON').length;
      const avgSustainability = totalGames > 0
        ? Math.round(sessions.reduce((acc, s) => acc + s.sustainabilityScore, 0) / totalGames)
        : 70;
      const bestScore = sessions.length > 0
        ? Math.max(...sessions.map((s) => s.sustainabilityScore))
        : 0;

      // 5. Radar Chart Competency Dimensions (0 - 100)
      // Calculated from actual quiz and gameplay history
      const passedQuizzes = quizAttempts.filter((q) => q.passed);
      const agriEfficiency = Math.min(100, 50 + (gamesWon * 10));
      const rechargeMastery = Math.min(100, 45 + (user.achievements.length * 8));
      const pollutionControl = Math.min(100, 40 + (passedQuizzes.length * 15));
      const hydrogeologyScience = Math.min(100, passedQuizzes.length > 0 ? 85 : 45);
      const civicGovernance = Math.min(100, Math.round(avgSustainability * 0.95));

      const competencyRadar = [
        { subject: 'Recharge Mastery', value: rechargeMastery, fullMark: 100 },
        { subject: 'Agricultural Efficiency', value: agriEfficiency, fullMark: 100 },
        { subject: 'Pollution & TDS Control', value: pollutionControl, fullMark: 100 },
        { subject: 'Hydrogeology Science', value: hydrogeologyScience, fullMark: 100 },
        { subject: 'Civic Governance', value: civicGovernance, fullMark: 100 }
      ];

      // 6. Actionable Pedagogical Recommendations
      const recommendations = [];
      if (rechargeMastery < 60) {
        recommendations.push('Study Artificial Recharge: Try building check dams and percolation tanks in Mission 1 to restore water table depth.');
      }
      if (hydrogeologyScience < 60) {
        recommendations.push('Strengthen Hydrology Fundamentals: Attempt the Aquifers & Hydraulics Quiz in the Quiz Arena to unlock bonus XP.');
      }
      if (pollutionControl < 60) {
        recommendations.push('Industrial Governance: Tackle Mission 3 (Udyog Nagar) to master Zero Liquid Discharge (ZLD) effluent treatment.');
      }
      if (recommendations.length === 0) {
        recommendations.push('Outstanding performance! You are leading your classroom in groundwater conservation and watershed resilience.');
      }

      res.status(200).json({
        success: true,
        stats: {
          waterConservationScore: user.waterConservationScore,
          totalXp: user.totalXp,
          level: user.level,
          totalGames,
          gamesWon,
          avgSustainability,
          bestScore,
          quizAttemptsCount: quizAttempts.length
        },
        competencyRadar,
        recentSessions: sessions.slice(0, 5),
        recentQuizzes: quizAttempts.slice(0, 5),
        achievements: user.achievements.map((ua) => ua.achievement),
        recommendations
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Teacher Class-Level Performance Analytics
   */
  static async getTeacherAnalytics(req, res, next) {
    try {
      const teacherId = req.user.id;

      // Find classrooms created by this teacher
      const classrooms = await prisma.classroom.findMany({
        where: { teacherId },
        include: {
          students: {
            include: {
              student: {
                select: {
                  id: true,
                  username: true,
                  fullName: true,
                  waterConservationScore: true,
                  level: true,
                  totalXp: true,
                  gameSessions: {
                    select: { sustainabilityScore: true, status: true }
                  },
                  quizAttempts: {
                    select: { score: true, totalQuestions: true, passed: true }
                  }
                }
              }
            }
          }
        }
      });

      // Aggregate classroom metrics
      let totalEnrolledStudents = 0;
      let scoreSum = 0;
      let totalQuizzesTaken = 0;
      let totalQuizzesPassed = 0;

      classrooms.forEach((c) => {
        c.students.forEach((s) => {
          totalEnrolledStudents++;
          scoreSum += s.student.waterConservationScore;
          s.student.quizAttempts.forEach((qa) => {
            totalQuizzesTaken++;
            if (qa.passed) totalQuizzesPassed++;
          });
        });
      });

      const avgClassScore = totalEnrolledStudents > 0 ? Math.round(scoreSum / totalEnrolledStudents) : 0;
      const quizPassRate = totalQuizzesTaken > 0 ? Math.round((totalQuizzesPassed / totalQuizzesTaken) * 100) : 0;

      res.status(200).json({
        success: true,
        summary: {
          totalClassrooms: classrooms.length,
          totalEnrolledStudents,
          avgClassScore,
          quizPassRate
        },
        classrooms
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AnalyticsController;
