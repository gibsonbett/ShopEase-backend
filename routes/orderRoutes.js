const express = require('express');
const {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
  getDashboardStats,
} = require('../controllers/orderController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

/**
 * POST /api/orders
 * Create new order
 * No auth required
 * Body: { items: [{productId, quantity}], customerPhone, deliveryAddress, notes }
 */
router.post('/', createOrder);

/**
 * GET /api/orders/stats/dashboard
 * Get dashboard statistics (admin only)
 * Requires: Admin auth
 * Returns: totalOrders, paidOrders, totalRevenue, recentTransactions
 */
router.get('/stats/dashboard', authMiddleware, getDashboardStats);

/**
 * GET /api/orders
 * Get all orders with pagination and filtering
 * Requires: Admin auth
 * Query params: page, limit, paymentStatus, orderStatus
 */
router.get('/', authMiddleware, getOrders);

/**
 * GET /api/orders/:id
 * Get order by ID
 * Requires: Admin auth
 */
router.get('/:id', authMiddleware, getOrderById);

/**
 * PUT /api/orders/:id/status
 * Update order status
 * Requires: Admin auth
 * Body: { orderStatus }
 */
router.put('/:id/status', authMiddleware, updateOrderStatus);

module.exports = router;
