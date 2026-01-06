const express = require('express');
const router = express.Router();
const { trackOrder, getOrderTimeline } = require('../controllers/trackingController');

/**
 * @route   POST /api/tracking/order
 * @desc    Track order by order number and phone
 * @access  Public
 */
router.post('/order', trackOrder);

/**
 * @route   GET /api/tracking/timeline
 * @desc    Get order status timeline
 * @access  Public
 */
router.get('/timeline', getOrderTimeline);

module.exports = router;
