const Product = require('../models/Product');

/**
 * Get all products (customer view - no auth required)
 * Returns only active products with pagination and filtering
 */
const getAllProducts = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 12,
      category,
      search,
      minPrice,
      maxPrice,
      brand,
      categoryId,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;
    const skip = (page - 1) * limit;

    // Build filter for active products
    const filter = { isActive: true };

    // Legacy category filter (string-based)
    if (category) {
      filter.category = category;
    }

    // New category filter (by ID)
    if (categoryId) {
      filter.categories = categoryId;
    }

    // Search filter
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    // Price range filter
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    // Brand filter
    if (brand) {
      filter.brand = brand;
    }

    // Attribute filters (passed as JSON string or individual params)
    // Example: ?attributes={"dietType":"vegan","itemForm":"capsule"}
    if (req.query.attributes) {
      try {
        const attributes = JSON.parse(req.query.attributes);
        Object.keys(attributes).forEach((key) => {
          filter[`attributes.${key}`] = attributes[key];
        });
      } catch (e) {
        // Invalid JSON, ignore
      }
    }

    // Get total count for pagination
    const total = await Product.countDocuments(filter);

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Get paginated products with seller info
    const products = await Product.find(filter)
      .populate('categories')
      .populate('sellerId', 'businessName logo')
      .limit(Number(limit))
      .skip(skip)
      .sort(sort);

    res.json({
      success: true,
      products,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get product by ID (customer view - no auth required)
 */
const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await Product.findOne({ _id: id, isActive: true })
      .populate('categories')
      .populate('sellerId', 'businessName logo ownerName phone');

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({
      success: true,
      product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all categories (no auth required)
 */
const getCategories = async (req, res, next) => {
  try {
    const categories = await Product.distinct('category', { isActive: true });

    res.json({
      success: true,
      categories: categories.sort(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create product (admin only)
 * Requires JWT token in header
 */
const createProduct = async (req, res, next) => {
  try {
    const { name, description, price, category, stock, images } = req.body;

    // Validate input
    if (!name || !description || !price || !category) {
      return res.status(400).json({ message: 'Name, description, price, and category are required' });
    }

    const product = new Product({
      name,
      description,
      price,
      category,
      stock: stock || 0,
      images: images || [],
    });

    await product.save();

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update product (admin only)
 */
const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Don't allow updating _id
    delete updates._id;

    const product = await Product.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({
      success: true,
      message: 'Product updated successfully',
      product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Soft delete product (mark as inactive)
 * Admin only
 */
const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await Product.findByIdAndUpdate(id, { isActive: false }, { new: true });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get filter options (brands, price range, attribute values)
 * Used to populate filter UI
 */
const getFilterOptions = async (req, res, next) => {
  try {
    // Get unique brands
    const brands = await Product.distinct('brand', { isActive: true, brand: { $ne: null } });

    // Get price range
    const priceStats = await Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          minPrice: { $min: '$price' },
          maxPrice: { $max: '$price' },
        },
      },
    ]);

    // Get all attribute keys and their unique values
    const products = await Product.find({ isActive: true }).select('attributes');
    const attributeMap = {};

    products.forEach((product) => {
      if (product.attributes) {
        product.attributes.forEach((value, key) => {
          if (!attributeMap[key]) {
            attributeMap[key] = new Set();
          }
          attributeMap[key].add(value);
        });
      }
    });

    // Convert Sets to Arrays
    const attributes = {};
    Object.keys(attributeMap).forEach((key) => {
      attributes[key] = Array.from(attributeMap[key]);
    });

    res.json({
      success: true,
      filterOptions: {
        brands: brands.sort(),
        priceRange: priceStats[0] || { minPrice: 0, maxPrice: 0 },
        attributes,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  getCategories,
  createProduct,
  updateProduct,
  deleteProduct,
  getFilterOptions,
};
