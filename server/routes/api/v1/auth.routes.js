// server/routes/api/v1/auth.routes.js
const express = require('express');
const router = express.Router();
const AuthController = require('../../../controllers/authController');
const { registerValidator, loginValidator } = require('../../../validators');
const { authenticateJWT } = require('../../../middleware/auth');

router.post('/register', registerValidator, AuthController.register);
router.post('/login', loginValidator, AuthController.login);
router.get('/me', authenticateJWT, AuthController.getMe);
router.put('/profile', authenticateJWT, AuthController.updateProfile);

module.exports = router;
