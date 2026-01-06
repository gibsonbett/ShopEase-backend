const express = require('express');
const { login, register, getProfile } = require('../controllers/authController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

/**
 * POST /api/auth/login
 * Admin login endpoint
 * Body: { email, password }
 */
router.post('/login', login);

/**
 * POST /api/auth/register
 * Admin registration endpoint
 * In production, this should be protected or disabled
 * Body: { email, password, fullName }
 */
router.post('/register', register);

/**
 * GET /api/auth/profile
 * Get current admin profile
 * Requires: Valid JWT token
 */
router.get('/profile', authMiddleware, getProfile);

module.exports = router;
