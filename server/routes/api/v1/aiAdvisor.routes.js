// server/routes/api/v1/aiAdvisor.routes.js
const express = require('express');
const router = express.Router();
const AIAdvisorController = require('../../../controllers/aiAdvisorController');
const { optionalAuth } = require('../../../middleware/auth');

router.post('/ask', optionalAuth, AIAdvisorController.ask);

module.exports = router;
