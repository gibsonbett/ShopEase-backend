const mongoose = require('mongoose');

/**
 * Payment Transaction Schema
 * Stores M-Pesa payment transaction details for auditing
 */
const paymentTransactionSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
    },
    transactionReference: String, // M-Pesa transaction reference
    checkoutRequestId: String, // Daraja CheckoutRequestID
    resultCode: Number,
    resultDesc: String,
    mpesaReceiptNumber: String,
    amount: Number,
    phoneNumber: String,
    transactionDate: Date,
    paymentStatus: {
      type: String,
      enum: ['pending', 'success', 'failed'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PaymentTransaction', paymentTransactionSchema);
