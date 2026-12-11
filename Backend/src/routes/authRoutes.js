const express = require('express');
const router = express.Router();
const { login, register, logout, changePassword } = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');

// Public routes
router.post('/login', login);
router.post('/register', register);

// Protected routes
router.post('/logout', authenticateToken, logout);
router.post('/change-password', authenticateToken, changePassword);

module.exports = router; 