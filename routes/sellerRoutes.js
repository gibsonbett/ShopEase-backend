const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { sellerOnly } = require('../middleware/auth');
const {
  getMyProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getMyOrders,
  updateOrderItemStatus,
  getDashboardStats,
} = require('../controllers/sellerController');

/**
 * All routes require seller authentication
 */
router.use(authMiddleware, sellerOnly);

/**
 * @route   GET /api/sellers/dashboard/stats
 * @desc    Get seller dashboard statistics
 * @access  Private (Seller only)
 */
router.get('/dashboard/stats', getDashboardStats);

/**
 * @route   GET /api/sellers/products
 * @desc    Get seller's products
 * @access  Private (Seller only)
 */
router.get('/products', getMyProducts);

/**
 * @route   POST /api/sellers/products
 * @desc    Create new product
 * @access  Private (Seller only)
 */
router.post('/products', createProduct);

/**
 * @route   PUT /api/sellers/products/:id
 * @desc    Update seller's product
 * @access  Private (Seller only)
 */
router.put('/products/:id', updateProduct);

/**
 * @route   DELETE /api/sellers/products/:id
 * @desc    Delete seller's product
 * @access  Private (Seller only)
 */
router.delete('/products/:id', deleteProduct);

/**
 * @route   GET /api/sellers/orders
 * @desc    Get orders containing seller's products
 * @access  Private (Seller only)
 */
router.get('/orders', getMyOrders);

/**
 * @route   PUT /api/sellers/orders/:orderId/items/:itemId
 * @desc    Update order item status (approve/reject/ship)
 * @access  Private (Seller only)
 */
router.put('/orders/:orderId/items/:itemId', updateOrderItemStatus);

module.exports = router;
