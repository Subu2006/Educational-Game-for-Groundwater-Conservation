// server/routes/api/v1/auth.routes.js
const express = require('express');
const router = express.Router();
const AuthController = require('../../../controllers/authController');
const { registerValidator, loginValidator, updateProfileValidator } = require('../../../validators');
const { authenticateJWT, optionalAuth } = require('../../../middleware/auth');

router.post('/register', registerValidator, AuthController.register);
router.post('/login', loginValidator, AuthController.login);
router.post('/refresh', AuthController.refresh);
router.post('/logout', optionalAuth, AuthController.logout);
router.get('/me', authenticateJWT, AuthController.getMe);
router.put('/profile', authenticateJWT, updateProfileValidator, AuthController.updateProfile);

module.exports = router;
