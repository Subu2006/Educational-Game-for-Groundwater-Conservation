// server/routes/api/v1/quizzes.routes.js
const express = require('express');
const router = express.Router();
const QuizController = require('../../../controllers/quizController');
const { submitQuizValidator, createQuizValidator } = require('../../../validators');
const { authenticateJWT, optionalAuth } = require('../../../middleware/auth');
const { requireRole } = require('../../../middleware/rbac');

router.get('/', optionalAuth, QuizController.getQuizzes);
router.post('/custom', authenticateJWT, requireRole(['TEACHER', 'ADMIN']), createQuizValidator, QuizController.createQuiz);
router.get('/user/attempts', authenticateJWT, QuizController.getUserAttempts);
router.get('/:id', optionalAuth, QuizController.getQuizById);
router.post('/submit', authenticateJWT, submitQuizValidator, QuizController.submitQuiz);

module.exports = router;
