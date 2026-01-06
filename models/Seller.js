const mongoose = require('mongoose');

/**
 * Seller Schema
 * Stores seller/vendor information for multi-vendor marketplace
 */
const sellerSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    businessName: {
      type: String,
      required: true,
      trim: true,
    },
    ownerName: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      default: 'seller',
      immutable: true, // Prevent role escalation
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isApproved: {
      type: Boolean,
      default: false, // Require admin approval
    },
    businessAddress: String,
    description: String,
    logo: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Seller', sellerSchema);
