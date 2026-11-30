// server/routes/api/v1/classrooms.routes.js
const express = require('express');
const router = express.Router();
const ClassroomController = require('../../../controllers/classroomController');
const { createClassroomValidator, joinClassroomValidator, createChallengeValidator } = require('../../../validators');
const { authenticateJWT } = require('../../../middleware/auth');
const { requireRole } = require('../../../middleware/rbac');

router.get('/my', authenticateJWT, ClassroomController.getMyClassrooms);
router.post('/', authenticateJWT, requireRole(['TEACHER', 'ADMIN']), createClassroomValidator, ClassroomController.create);
router.post('/join', authenticateJWT, joinClassroomValidator, ClassroomController.join);
router.get('/:id', authenticateJWT, ClassroomController.getDetails);
router.post('/challenges', authenticateJWT, requireRole(['TEACHER', 'ADMIN']), createChallengeValidator, ClassroomController.createChallenge);

module.exports = router;

