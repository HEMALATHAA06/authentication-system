// routes/authRoutes.js
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { createLoginLimiter } = require('../middleware/rateLimiter');

router.post('/register', authController.register);
router.post('/login', createLoginLimiter, authController.login);
router.post('/refresh', authController.refreshToken);
router.post('/logout', authController.logout);

module.exports = router;
