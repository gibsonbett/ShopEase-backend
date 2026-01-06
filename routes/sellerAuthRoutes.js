const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { sellerOnly } = require('../middleware/auth');
const {
  login,
  register,
  getProfile,
  updateProfile,
} = require('../controllers/sellerAuthController');

/**
 * @route   POST /api/sellers/auth/register
 * @desc    Register new seller (pending approval)
 * @access  Public
 */
router.post('/register', register);

/**
 * @route   POST /api/sellers/auth/login
 * @desc    Login seller
 * @access  Public
 */
router.post('/login', login);

/**
 * @route   GET /api/sellers/auth/profile
 * @desc    Get seller profile
 * @access  Private (Seller only)
 */
router.get('/profile', authMiddleware, sellerOnly, getProfile);

/**
 * @route   PUT /api/sellers/auth/profile
 * @desc    Update seller profile
 * @access  Private (Seller only)
 */
router.put('/profile', authMiddleware, sellerOnly, updateProfile);

module.exports = router;
