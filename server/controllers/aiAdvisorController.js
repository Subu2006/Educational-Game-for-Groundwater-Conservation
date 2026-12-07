// server/controllers/aiAdvisorController.js
// Unit VI: AquaMentor AI RAG, Socratic Hints, Decision Explanation, & Teacher Quiz Drafts
const AIAdvisorService = require('../services/aiAdvisorService');

class AIAdvisorController {
  static getStatus(req, res) {
    res.status(200).json({
      success: true,
      ...AIAdvisorService.getProviderStatus()
    });
  }

  static async ask(req, res, next) {
    try {
      const { question, context, mode = 'detailed', preferredProvider = 'auto' } = req.body;
      if (!question || typeof question !== 'string' || question.trim().length < 2) {
        return res.status(400).json({
          success: false,
          error: 'Please enter a valid groundwater question.'
        });
      }

      const result = await AIAdvisorService.askQuestion({
        question: question.trim(),
        context: context || {},
        mode: mode === 'socratic' ? 'socratic' : 'detailed',
        preferredProvider
      });

      res.status(200).json({
        success: true,
        ...result
      });
    } catch (err) {
      next(err);
    }
  }

  static getHint(req, res, next) {
    try {
      const { state = {}, hintLevel = 1 } = req.body;
      const hint = AIAdvisorService.generateProgressiveHint({ state, hintLevel });
      res.status(200).json({ success: true, ...hint });
    } catch (err) {
      next(err);
    }
  }

  static explainRun(req, res, next) {
    try {
      const { state = {} } = req.body;
      const analysis = AIAdvisorService.explainSimulationStrategy(state);
      res.status(200).json({ success: true, ...analysis });
    } catch (err) {
      next(err);
    }
  }

  static async generateQuizDraft(req, res, next) {
    try {
      const { topic, difficulty, count } = req.body;
      const result = await AIAdvisorService.generateQuizDraft({ topic, difficulty, count });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AIAdvisorController;
