// server/routes/api/v1/admin.routes.js
const express = require('express');
const router = express.Router();
const AdminController = require('../../../controllers/adminController');
const { authenticateJWT } = require('../../../middleware/auth');
const { requireRole } = require('../../../middleware/rbac');
const { updateRoleValidator } = require('../../../validators');

router.use(authenticateJWT, requireRole(['ADMIN']));

router.get('/overview', AdminController.getOverview);
router.get('/users', AdminController.listUsers);
router.patch('/users/:id/role', updateRoleValidator, AdminController.updateUserRole);
router.get('/audit-logs', AdminController.listAuditLogs);
router.get('/backup', AdminController.exportFullDatabaseBackup);
router.get('/tables', AdminController.listInspectableTables);
router.get('/tables/:tableName', AdminController.inspectTable);
router.delete('/scenarios/:id', AdminController.deleteCustomScenario);

module.exports = router;
