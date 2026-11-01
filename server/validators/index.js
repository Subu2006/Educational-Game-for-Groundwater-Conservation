// server/validators/index.js
// Unit II: Request Validation using express-validator
const { validationResult, body, param, query } = require('express-validator');

/**
 * Middleware to intercept validation errors and format into standard 400 response
 */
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

// 1. Auth Validation Rules
const registerValidator = [
  body('email')
    .isEmail()
    .withMessage('A valid email address is required')
    .normalizeEmail(),
  body('username')
    .isLength({ min: 3, max: 25 })
    .withMessage('Username must be between 3 and 25 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain alphanumeric characters and underscores')
    .trim(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('fullName')
    .notEmpty()
    .withMessage('Full name is required')
    .trim(),
  body('role')
    .optional()
    .isIn(['STUDENT', 'TEACHER', 'ADMIN'])
    .withMessage('Role must be STUDENT, TEACHER, or ADMIN'),
  handleValidationErrors
];

const loginValidator = [
  body('emailOrUsername')
    .notEmpty()
    .withMessage('Email or username is required')
    .trim(),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  handleValidationErrors
];

// 2. Simulation Validation Rules
const createSessionValidator = [
  body('mode')
    .optional()
    .isIn(['SANDBOX', 'SCENARIO', 'CLASSROOM'])
    .withMessage('Mode must be SANDBOX, SCENARIO, or CLASSROOM'),
  body('scenarioId')
    .optional()
    .isString(),
  handleValidationErrors
];

const turnDecisionValidator = [
  body('sessionId')
    .isUUID()
    .withMessage('Valid UUID sessionId is required'),
  body('selectedPolicies')
    .isArray()
    .withMessage('selectedPolicies must be an array of policy IDs'),
  handleValidationErrors
];

// 3. Quiz Validation Rules
const submitQuizValidator = [
  body('quizId')
    .isUUID()
    .withMessage('Valid quizId is required'),
  body('answers')
    .isArray({ min: 1 })
    .withMessage('answers must be a non-empty array of selected option indices'),
  handleValidationErrors
];

// 4. Classroom Validation Rules
const createClassroomValidator = [
  body('name')
    .isLength({ min: 3, max: 80 })
    .withMessage('Classroom name must be between 3 and 80 characters')
    .trim(),
  body('code')
    .isLength({ min: 4, max: 10 })
    .withMessage('Room code must be 4 to 10 alphanumeric characters')
    .matches(/^[a-zA-Z0-9]+$/)
    .withMessage('Room code must contain only letters and numbers')
    .toUpperCase(),
  handleValidationErrors
];

const joinClassroomValidator = [
  body('code')
    .notEmpty()
    .withMessage('Room PIN code is required')
    .trim()
    .toUpperCase(),
  handleValidationErrors
];

// 5. Water Audit Validation Rules
const createAuditValidator = [
  body('institutionName')
    .notEmpty()
    .withMessage('Institution or village name is required')
    .trim(),
  body('population')
    .isInt({ min: 1 })
    .withMessage('Population must be a positive integer'),
  body('roofCatchmentAreaSqM')
    .isFloat({ min: 5 })
    .withMessage('Roof catchment area must be at least 5 sq.m'),
  body('annualRainfallMm')
    .isFloat({ min: 50 })
    .withMessage('Annual rainfall must be at least 50 mm'),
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
  createAuditValidator
};
