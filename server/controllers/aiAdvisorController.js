// server/controllers/aiAdvisorController.js
// Unit VI: AI Advisor Controller
const AIAdvisorService = require('../services/aiAdvisorService');

class AIAdvisorController {
  static async ask(req, res, next) {
    try {
      const { question, context = {} } = req.body;

      if (!question || typeof question !== 'string') {
        return res.status(400).json({
          success: false,
          error: 'Question string is required'
        });
      }

      const response = await AIAdvisorService.askQuestion({ question, context });

      res.status(200).json({
        success: true,
        ...response
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AIAdvisorController;
