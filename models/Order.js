const mongoose = require('mongoose');

/**
 * Order Schema
 * Stores customer orders with payment and delivery information
 */
const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      unique: true,
      required: true,
    },
    customerPhone: {
      type: String,
      required: true,
    },
    items: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Product',
          required: true,
        },
        productName: String,
        price: Number,
        quantity: {
          type: Number,
          required: true,
          min: 1,
        },
        // Multi-vendor: Track seller per item
        sellerId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Seller',
          default: null,
        },
        // Multi-vendor: Per-item approval status
        sellerStatus: {
          type: String,
          enum: ['pending', 'approved', 'rejected', 'shipped'],
          default: 'pending',
        },
        sellerNotes: String,
      },
    ],
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed'],
      default: 'pending',
    },
    paymentMethod: {
      type: String,
      enum: ['mpesa'],
      default: 'mpesa',
    },
    orderStatus: {
      type: String,
      enum: [
        'pending_payment',
        'paid',
        'seller_approved',
        'partially_approved',
        'shipped',
        'completed',
        'cancelled',
      ],
      default: 'pending_payment',
    },
    // Order status history for tracking
    statusHistory: [
      {
        status: String,
        timestamp: {
          type: Date,
          default: Date.now,
        },
        notes: String,
      },
    ],
    deliveryAddress: String,
    notes: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
