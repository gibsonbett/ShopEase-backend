const Order = require('../models/Order');
const PaymentTransaction = require('../models/PaymentTransaction');
const { initiateStkPush } = require('../utils/daraja');

/**
 * Initiate M-Pesa payment (customer)
 * Sends STK push to customer's phone
 * Creates payment transaction record
 */
const initiatePayment = async (req, res, next) => {
  try {
    const { orderId } = req.body;

    // Validate order exists
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Check if order is not already paid
    if (order.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Order is already paid' });
    }

    // Create payment transaction record
    const transaction = new PaymentTransaction({
      orderId,
      phoneNumber: order.customerPhone,
      amount: order.totalAmount,
      paymentStatus: 'pending',
    });

    await transaction.save();

    // Initiate STK Push
    const stkResponse = await initiateStkPush(
      order.customerPhone,
      order.totalAmount,
      order.orderNumber,
      'Product Purchase'
    );

    // Store Daraja response data
    transaction.checkoutRequestId = stkResponse.CheckoutRequestID;
    transaction.resultCode = stkResponse.ResponseCode === '0' ? 0 : 1;
    transaction.resultDesc = stkResponse.ResponseDescription;
    await transaction.save();

    res.json({
      success: true,
      message: 'STK push initiated. Check your phone for the M-Pesa prompt.',
      transaction,
      checkoutRequestId: stkResponse.CheckoutRequestID,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Handle M-Pesa callback from Safaricom Daraja
 * Updates order and transaction status based on payment result
 * This endpoint receives POST data from Safaricom
 */
const handleCallback = async (req, res, next) => {
  try {
    const body = req.body;

    // Daraja sends data in a nested structure
    const result = body.Body.stkCallback;
    const checkoutRequestId = result.CheckoutRequestID;
    const resultCode = result.ResultCode;

    console.log('M-Pesa Callback received:', {
      checkoutRequestId,
      resultCode,
      resultDesc: result.ResultDesc,
    });

    // Find transaction by CheckoutRequestID
    const transaction = await PaymentTransaction.findOne({ checkoutRequestId });

    if (!transaction) {
      console.warn('Transaction not found for checkoutRequestId:', checkoutRequestId);
      return res.json({ success: false }); // Return 200 to Daraja
    }

    // Update transaction based on result code
    if (resultCode === 0) {
      // Payment successful
      const callbackMetadata = result.CallbackMetadata?.Item || [];

      let mpesaReceiptNumber = '';
      let transactionDate = null;

      // Parse callback metadata
      callbackMetadata.forEach((item) => {
        if (item.Name === 'MpesaReceiptNumber') {
          mpesaReceiptNumber = item.Value;
        } else if (item.Name === 'TransactionDate') {
          // Convert Daraja format to Date
          const dateString = item.Value.toString();
          transactionDate = new Date(
            dateString.slice(0, 4),
            parseInt(dateString.slice(4, 6)) - 1,
            dateString.slice(6, 8),
            dateString.slice(8, 10),
            dateString.slice(10, 12),
            dateString.slice(12, 14)
          );
        }
      });

      // Update transaction
      transaction.paymentStatus = 'success';
      transaction.mpesaReceiptNumber = mpesaReceiptNumber;
      transaction.transactionDate = transactionDate;
      transaction.resultDesc = result.ResultDesc;
      await transaction.save();

      // Update order status
      const order = await Order.findByIdAndUpdate(
        transaction.orderId,
        { paymentStatus: 'paid', orderStatus: 'processing' },
        { new: true }
      );

      console.log('✅ Payment successful for order:', order.orderNumber);
    } else {
      // Payment failed
      transaction.paymentStatus = 'failed';
      transaction.resultDesc = result.ResultDesc;
      await transaction.save();

      // Update order status
      const order = await Order.findByIdAndUpdate(
        transaction.orderId,
        { paymentStatus: 'failed' },
        { new: true }
      );

      console.log('❌ Payment failed for order:', order.orderNumber);
    }

    // Always return 200 OK to Daraja to confirm receipt
    res.json({ ResultCode: 0, ResultDesc: 'Callback received' });
  } catch (error) {
    console.error('Error handling callback:', error.message);
    // Still return 200 to Daraja
    res.json({ ResultCode: 0, ResultDesc: 'Error processing callback' });
  }
};

/**
 * Get payment transaction by order ID
 */
const getTransactionByOrderId = async (req, res, next) => {
  try {
    const { orderId } = req.params;

    const transaction = await PaymentTransaction.findOne({ orderId });

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    res.json({
      success: true,
      transaction,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  initiatePayment,
  handleCallback,
  getTransactionByOrderId,
};
