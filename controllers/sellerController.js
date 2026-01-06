const Product = require('../models/Product');
const Order = require('../models/Order');

/**
 * Get seller's products
 * Only returns products owned by the authenticated seller
 */
const getMyProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ sellerId: req.userId }).populate('categories');

    res.json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create new product as seller
 */
const createProduct = async (req, res, next) => {
  try {
    const { name, description, price, category, categories, brand, attributes, stock, images } =
      req.body;

    if (!name || !description || price === undefined || !category) {
      return res.status(400).json({
        message: 'Name, description, price, and category are required',
      });
    }

    const product = new Product({
      name,
      description,
      price,
      category,
      categories: categories || [],
      brand,
      attributes: attributes || {},
      stock: stock || 0,
      images: images || [],
      sellerId: req.userId, // Assign to current seller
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
 * Update seller's product
 */
const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, price, category, categories, brand, attributes, stock, images } =
      req.body;

    const product = await Product.findOne({ _id: id, sellerId: req.userId });

    if (!product) {
      return res.status(404).json({ message: 'Product not found or access denied' });
    }

    // Update fields
    if (name) product.name = name;
    if (description) product.description = description;
    if (price !== undefined) product.price = price;
    if (category) product.category = category;
    if (categories) product.categories = categories;
    if (brand) product.brand = brand;
    if (attributes) product.attributes = attributes;
    if (stock !== undefined) product.stock = stock;
    if (images) product.images = images;

    await product.save();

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
 * Delete seller's product
 */
const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await Product.findOneAndDelete({ _id: id, sellerId: req.userId });

    if (!product) {
      return res.status(404).json({ message: 'Product not found or access denied' });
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
 * Get orders containing seller's products
 * Only returns order items for this seller's products
 */
const getMyOrders = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;

    // Find orders that contain items from this seller
    const query = {
      'items.sellerId': req.userId,
    };

    // Filter by status if provided
    if (status) {
      query['items.sellerStatus'] = status;
    }

    const orders = await Order.find(query)
      .populate('items.productId')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    // Filter items to only show this seller's items
    const filteredOrders = orders.map((order) => {
      const orderObj = order.toObject();
      orderObj.items = orderObj.items.filter(
        (item) => item.sellerId && item.sellerId.toString() === req.userId
      );
      return orderObj;
    });

    const totalOrders = await Order.countDocuments(query);

    res.json({
      success: true,
      count: filteredOrders.length,
      total: totalOrders,
      page: parseInt(page),
      pages: Math.ceil(totalOrders / parseInt(limit)),
      orders: filteredOrders,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update order item status (approve/reject/ship)
 * Seller can only update their own items
 */
const updateOrderItemStatus = async (req, res, next) => {
  try {
    const { orderId, itemId } = req.params;
    const { sellerStatus, sellerNotes } = req.body;

    if (!['pending', 'approved', 'rejected', 'shipped'].includes(sellerStatus)) {
      return res.status(400).json({ message: 'Invalid seller status' });
    }

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Find the item
    const item = order.items.id(itemId);

    if (!item) {
      return res.status(404).json({ message: 'Order item not found' });
    }

    // Verify this item belongs to the seller
    if (!item.sellerId || item.sellerId.toString() !== req.userId) {
      return res.status(403).json({ message: 'Access denied to this order item' });
    }

    // Update item status
    item.sellerStatus = sellerStatus;
    if (sellerNotes) item.sellerNotes = sellerNotes;

    // Update overall order status based on all items
    const allApproved = order.items.every((i) => i.sellerStatus === 'approved');
    const allShipped = order.items.every((i) => i.sellerStatus === 'shipped');
    const anyRejected = order.items.some((i) => i.sellerStatus === 'rejected');

    if (anyRejected) {
      order.orderStatus = 'partially_approved';
    } else if (allShipped) {
      order.orderStatus = 'shipped';
    } else if (allApproved) {
      order.orderStatus = 'seller_approved';
    } else {
      order.orderStatus = 'partially_approved';
    }

    // Add to status history
    order.statusHistory.push({
      status: sellerStatus,
      timestamp: new Date(),
      notes: `Seller updated item ${itemId} to ${sellerStatus}`,
    });

    await order.save();

    res.json({
      success: true,
      message: 'Order item status updated successfully',
      order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get seller dashboard stats
 */
const getDashboardStats = async (req, res, next) => {
  try {
    // Count total products
    const totalProducts = await Product.countDocuments({ sellerId: req.userId });

    // Count pending orders
    const pendingOrders = await Order.countDocuments({
      'items.sellerId': req.userId,
      'items.sellerStatus': 'pending',
    });

    // Count total orders containing seller's products
    const totalOrders = await Order.countDocuments({
      'items.sellerId': req.userId,
    });

    // Calculate total revenue (approved + shipped items)
    const orders = await Order.find({
      'items.sellerId': req.userId,
      'items.sellerStatus': { $in: ['approved', 'shipped'] },
    });

    let totalRevenue = 0;
    orders.forEach((order) => {
      order.items.forEach((item) => {
        if (
          item.sellerId &&
          item.sellerId.toString() === req.userId &&
          ['approved', 'shipped'].includes(item.sellerStatus)
        ) {
          totalRevenue += item.price * item.quantity;
        }
      });
    });

    res.json({
      success: true,
      stats: {
        totalProducts,
        totalOrders,
        pendingOrders,
        totalRevenue,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getMyOrders,
  updateOrderItemStatus,
  getDashboardStats,
};
