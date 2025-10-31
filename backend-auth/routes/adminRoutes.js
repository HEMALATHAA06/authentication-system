// routes/adminRoutes.js
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.get('/users', authenticate, authorizeRoles('admin'), adminController.listUsers);
router.post('/assign-role', authenticate, authorizeRoles('admin'), adminController.assignRole);

module.exports = router;
