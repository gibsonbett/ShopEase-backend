const express = require('express');
const { initiatePayment, handleCallback, getTransactionByOrderId } = require('../controllers/paymentController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

/**
 * POST /api/payments/initiate
 * Initiate M-Pesa STK Push payment
 * No auth required
 * Body: { orderId }
 */
router.post('/initiate', initiatePayment);

/**
 * POST /api/payments/callback
 * Safaricom Daraja callback endpoint
 * Receives callback from M-Pesa after payment attempt
 * This endpoint is called by Safaricom servers
 */
router.post('/callback', handleCallback);

/**
 * GET /api/payments/transaction/:orderId
 * Get payment transaction details by order ID
 * Requires: Admin auth (optional, can be modified for customer access)
 */
router.get('/transaction/:orderId', getTransactionByOrderId);

module.exports = router;
