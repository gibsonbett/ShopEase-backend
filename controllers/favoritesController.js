const Product = require('../models/Product');

/**
 * Validate favorite product IDs
 * Returns full product details for valid IDs
 * Used to sync localStorage favorites with backend
 */
const validateFavorites = async (req, res, next) => {
  try {
    const { productIds } = req.body;

    if (!productIds || !Array.isArray(productIds)) {
      return res.status(400).json({ message: 'productIds array is required' });
    }

    // Fetch all valid, active products
    const products = await Product.find({
      _id: { $in: productIds },
      isActive: true,
    })
      .populate('categories')
      .populate('sellerId', 'businessName logo');

    res.json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  validateFavorites,
};
