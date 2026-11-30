// server/validators/index.js
// Unit II: Comprehensive Request Validation using express-validator
const { validationResult, body, param } = require('express-validator');

function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      statusCode: 400,
      error: 'Validation failed on request parameters',
      details: errors.array().map((e) => ({
        field: e.path || e.param,
        message: e.msg,
        value: e.value
      }))
    });
  }
  next();
}

const registerValidator = [
  body('email').isEmail().withMessage('A valid email address is required').normalizeEmail(),
  body('username')
    .isLength({ min: 3, max: 25 })
    .withMessage('Username must be between 3 and 25 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain alphanumeric characters and underscores')
    .trim(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
  body('fullName').notEmpty().withMessage('Full name is required').trim(),
  body('role').optional().isIn(['STUDENT', 'TEACHER', 'ADMIN']).withMessage('Invalid role'),
  handleValidationErrors
];

const loginValidator = [
  body('emailOrUsername').notEmpty().withMessage('Email or username is required').trim(),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidationErrors
];

const createSessionValidator = [
  body('mode').optional().isIn(['SANDBOX', 'SCENARIO', 'CLASSROOM']).withMessage('Invalid game mode'),
  body('scenarioId').optional({ values: 'null' }).isString(),
  handleValidationErrors
];

const turnDecisionValidator = [
  body('sessionId').isUUID().withMessage('Valid UUID sessionId is required'),
  body('selectedPolicies').isArray().withMessage('selectedPolicies must be an array of policy IDs'),
  handleValidationErrors
];

const submitQuizValidator = [
  body('quizId').isUUID().withMessage('Valid quizId is required'),
  body('answers').isArray({ min: 1 }).withMessage('answers must be a non-empty array of selected option indices'),
  handleValidationErrors
];

const createClassroomValidator = [
  body('name').isLength({ min: 3, max: 80 }).withMessage('Classroom name must be between 3 and 80 characters').trim(),
  body('code')
    .isLength({ min: 4, max: 10 })
    .withMessage('Room code must be 4 to 10 alphanumeric characters')
    .matches(/^[a-zA-Z0-9]+$/)
    .withMessage('Room code must contain only letters and numbers')
    .toUpperCase(),
  handleValidationErrors
];

const joinClassroomValidator = [
  body('code').notEmpty().withMessage('Room PIN code is required').trim().toUpperCase(),
  handleValidationErrors
];

const createAuditValidator = [
  body('institutionName').notEmpty().withMessage('Institution or village name is required').trim(),
  body('population').isInt({ min: 1 }).withMessage('Population must be a positive integer'),
  body('roofCatchmentAreaSqM').isFloat({ min: 5 }).withMessage('Roof catchment area must be at least 5 sq.m'),
  body('annualRainfallMm').isFloat({ min: 50 }).withMessage('Annual rainfall must be at least 50 mm'),
  handleValidationErrors
];

const createPledgeValidator = [
  body('title').isLength({ min: 5, max: 140 }).withMessage('Pledge title must be 5 to 140 characters').trim(),
  body('reflection').isLength({ min: 10, max: 800 }).withMessage('Reflection must be 10 to 800 characters').trim(),
  body('category').optional().isIn(['AUDIT', 'LEAK_FIX', 'RWH_DOC', 'AWARENESS', 'IRRIGATION']),
  handleValidationErrors
];

const solveDetectiveValidator = [
  body('caseId').notEmpty().withMessage('caseId is required').trim(),
  body('diagnosedSource').notEmpty().withMessage('diagnosedSource is required').trim(),
  body('remediation').notEmpty().withMessage('remediation is required').trim(),
  handleValidationErrors
];

const updateProfileValidator = [
  body('fullName').optional().isLength({ min: 2, max: 100 }).withMessage('Full name must be 2 to 100 characters').trim(),
  body('avatar').optional().isLength({ min: 2, max: 50 }).trim(),
  body('preferredBasin').optional().isLength({ min: 2, max: 120 }).trim(),
  body('district').optional().isLength({ min: 2, max: 80 }).trim(),
  body('dailyGoalLiters').optional().isInt({ min: 20, max: 1000 }).withMessage('Daily goal must be between 20 and 1000 liters'),
  body('soundEnabled').optional().isBoolean(),
  body('bio').optional().isLength({ max: 400 }).trim(),
  handleValidationErrors
];

const createQuizValidator = [
  body('title').isLength({ min: 4, max: 140 }).withMessage('Quiz title must be 4 to 140 characters').trim(),
  body('topic').optional().isIn(['AQUIFERS', 'RECHARGE', 'IRRIGATION', 'POLLUTION', 'GOVERNANCE']),
  body('difficulty').optional().isIn(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
  body('questions').isArray({ min: 1, max: 20 }).withMessage('At least 1 quiz question is required'),
  body('questions.*.question').notEmpty().withMessage('Each question must have prompt text'),
  body('questions.*.options').isArray({ min: 2, max: 6 }).withMessage('Each question must have 2 to 6 options'),
  handleValidationErrors
];

const createChallengeValidator = [
  body('classroomId').isUUID().withMessage('Valid UUID classroomId is required'),
  body('title').isLength({ min: 4, max: 120 }).withMessage('Challenge title must be 4 to 120 characters').trim(),
  body('targetSustainabilityScore').optional().isInt({ min: 40, max: 100 }),
  body('maxBudget').optional().isFloat({ min: 10000, max: 500000 }),
  handleValidationErrors
];

const updateRoleValidator = [
  param('id').isUUID().withMessage('Valid user UUID id is required'),
  body('role').isIn(['STUDENT', 'TEACHER', 'ADMIN']).withMessage('Role must be STUDENT, TEACHER, or ADMIN'),
  handleValidationErrors
];

const createCustomScenarioValidator = [
  body('title').isLength({ min: 4, max: 120 }).withMessage('Scenario title must be 4 to 120 characters').trim(),
  body('initialWaterTableMbgl').optional().isFloat({ min: 3, max: 60 }).withMessage('Initial water table must be between 3 and 60 mbgl'),
  body('initialTds').optional().isFloat({ min: 100, max: 5000 }),
  handleValidationErrors
];

const verifyPledgeValidator = [
  param('id').isUUID().withMessage('Valid pledge UUID id is required'),
  body('status').optional().isIn(['VERIFIED', 'SELF_REPORTED']).withMessage('Invalid pledge verification status'),
  body('verificationNote').optional().isLength({ max: 300 }).trim(),
  handleValidationErrors
];

const dropByDropValidator = [
  body('levelId').isInt({ min: 1, max: 10 }).withMessage('levelId must be between 1 and 10'),
  body('starsEarned').isInt({ min: 1, max: 3 }).withMessage('starsEarned must be between 1 and 3'),
  body('dropsSaved').optional().isInt({ min: 0, max: 100000 }),
  body('toxicPurified').optional().isInt({ min: 0, max: 100000 }),
  handleValidationErrors
];

const sanctuaryRunValidator = [
  body('mode').optional().isIn(['CAMPAIGN', 'ZEN']).withMessage('mode must be CAMPAIGN or ZEN'),
  body('score').isInt({ min: 0, max: 9999999 }).withMessage('score must be a non-negative integer'),
  body('wavesCleared').optional().isInt({ min: 1, max: 100 }),
  body('aquiferHealth').optional().isFloat({ min: 0, max: 100 }),
  body('peakCombo').optional().isInt({ min: 1, max: 500 }),
  body('litersEquivalent').optional().isInt({ min: 0, max: 1000000000 }),
  handleValidationErrors
];

const waterBalanceValidator = [
  body('rainfallMm').optional().isFloat({ min: 0, max: 5000 }).withMessage('rainfallMm must be between 0 and 5000'),
  body('slope').optional().isIn(['FLAT', 'MODERATE', 'STEEP']).withMessage('slope must be FLAT, MODERATE, or STEEP'),
  body('irrigationMethod').optional().isIn(['FLOOD', 'SPRINKLER', 'DRIP']).withMessage('irrigationMethod must be FLOOD, SPRINKLER, or DRIP'),
  body('crops').optional().isArray({ max: 12 }).withMessage('crops must be an array'),
  body('population').optional().isInt({ min: 1, max: 10000000 }),
  handleValidationErrors
];

const rwhCalculateValidator = [
  body('roofAreaM2').optional().isFloat({ min: 1, max: 1000000 }).withMessage('roofAreaM2 must be at least 1 sq.m'),
  body('rainfallMm').optional().isFloat({ min: 0, max: 5000 }).withMessage('rainfallMm must be non-negative'),
  body('runoffCoefficient').optional().isFloat({ min: 0.1, max: 1.0 }),
  handleValidationErrors
];

const assessmentValidator = [
  body('phase').optional().isIn(['PRE', 'POST']).withMessage('phase must be PRE or POST'),
  body('answers').isArray({ min: 1, max: 20 }).withMessage('answers must be a non-empty array'),
  handleValidationErrors
];

const unlockCardValidator = [
  body('cardCode').isString().isLength({ min: 2, max: 64 }).withMessage('Valid cardCode is required').trim(),
  body('sourceType').optional().isString().isLength({ min: 2, max: 32 }).trim(),
  handleValidationErrors
];

const challengeIdValidator = [
  param('id').isUUID().withMessage('Valid UUID challenge id is required'),
  handleValidationErrors
];

const updateCustomScenarioValidator = [
  body('title').optional().isLength({ min: 4, max: 120 }).withMessage('Scenario title must be 4 to 120 characters').trim(),
  body('initialWaterTableMbgl').optional().isFloat({ min: 3, max: 60 }).withMessage('Initial water table must be between 3 and 60 mbgl'),
  body('initialTds').optional().isFloat({ min: 100, max: 5000 }),
  body('targetTurns').optional().isInt({ min: 3, max: 30 }),
  handleValidationErrors
];

const generateQuizValidator = [
  body('topic').optional().isIn(['AQUIFERS', 'RECHARGE', 'IRRIGATION', 'POLLUTION', 'GOVERNANCE']),
  body('difficulty').optional().isIn(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
  body('count').optional().isInt({ min: 1, max: 10 }),
  handleValidationErrors
];

module.exports = {
  handleValidationErrors,
  registerValidator,
  loginValidator,
  createSessionValidator,
  turnDecisionValidator,
  submitQuizValidator,
  createClassroomValidator,
  joinClassroomValidator,
  createAuditValidator,
  createPledgeValidator,
  solveDetectiveValidator,
  updateProfileValidator,
  createQuizValidator,
  createChallengeValidator,
  updateRoleValidator,
  createCustomScenarioValidator,
  updateCustomScenarioValidator,
  verifyPledgeValidator,
  dropByDropValidator,
  sanctuaryRunValidator,
  waterBalanceValidator,
  rwhCalculateValidator,
  assessmentValidator,
  unlockCardValidator,
  challengeIdValidator,
  generateQuizValidator
};
