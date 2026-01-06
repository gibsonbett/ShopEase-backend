const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { adminOnly } = require('../middleware/auth');
const {
  getAllSellers,
  approveSeller,
  rejectSeller,
  toggleSellerActive,
  getSellerStats,
} = require('../controllers/adminSellerController');

// All routes require admin authentication
router.use(authMiddleware);
router.use(adminOnly);

// Get all sellers
router.get('/sellers', getAllSellers);

// Get seller stats
router.get('/sellers/stats', getSellerStats);

// Approve seller
router.put('/sellers/:id/approve', approveSeller);

// Reject seller
router.put('/sellers/:id/reject', rejectSeller);

// Toggle seller active status
router.put('/sellers/:id/toggle-active', toggleSellerActive);

module.exports = router;
