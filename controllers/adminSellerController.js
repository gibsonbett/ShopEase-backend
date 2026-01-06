const Seller = require('../models/Seller');

/**
 * Get all sellers (admin only)
 */
const getAllSellers = async (req, res, next) => {
  try {
    const sellers = await Seller.find()
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      sellers,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Approve a seller (admin only)
 */
const approveSeller = async (req, res, next) => {
  try {
    const { id } = req.params;

    const seller = await Seller.findByIdAndUpdate(
      id,
      { isApproved: true, isActive: true },
      { new: true }
    ).select('-password');

    if (!seller) {
      return res.status(404).json({ message: 'Seller not found' });
    }

    res.json({
      success: true,
      message: 'Seller approved successfully',
      seller,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Reject a seller (admin only)
 */
const rejectSeller = async (req, res, next) => {
  try {
    const { id } = req.params;

    const seller = await Seller.findByIdAndUpdate(
      id,
      { isApproved: false, isActive: false },
      { new: true }
    ).select('-password');

    if (!seller) {
      return res.status(404).json({ message: 'Seller not found' });
    }

    res.json({
      success: true,
      message: 'Seller rejected',
      seller,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Toggle seller active status (admin only)
 */
const toggleSellerActive = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    const seller = await Seller.findByIdAndUpdate(
      id,
      { isActive },
      { new: true }
    ).select('-password');

    if (!seller) {
      return res.status(404).json({ message: 'Seller not found' });
    }

    res.json({
      success: true,
      message: `Seller ${isActive ? 'activated' : 'deactivated'} successfully`,
      seller,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get seller stats (admin only)
 */
const getSellerStats = async (req, res, next) => {
  try {
    const totalSellers = await Seller.countDocuments();
    const pendingSellers = await Seller.countDocuments({ isApproved: false });
    const activeSellers = await Seller.countDocuments({ isApproved: true, isActive: true });

    res.json({
      success: true,
      stats: {
        totalSellers,
        pendingSellers,
        activeSellers,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllSellers,
  approveSeller,
  rejectSeller,
  toggleSellerActive,
  getSellerStats,
};
