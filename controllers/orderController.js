const Order = require('../models/Order');
const Product = require('../models/Product');

/**
 * Generate unique order number
 * Format: ORD-TIMESTAMP-RANDOM
 */
const generateOrderNumber = () => {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000);
  return `ORD-${timestamp}-${random}`;
};

/**
 * Create new order (customer - no auth required)
 * Receives cart items and customer phone number
 */
const createOrder = async (req, res, next) => {
  try {
    const { items, customerPhone, deliveryAddress, notes } = req.body;

    // Validate input
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Order items are required' });
    }

    if (!customerPhone) {
      return res.status(400).json({ message: 'Customer phone number is required' });
    }

    // Format phone number (ensure it starts with 254)
    let formattedPhone = customerPhone.replace(/^0/, '254');
    if (!formattedPhone.startsWith('254')) {
      formattedPhone = '254' + formattedPhone;
    }

    // Validate stock for each item
    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await Product.findById(item.productId);

      if (!product) {
        return res.status(400).json({ message: `Product ${item.productId} not found` });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({
          message: `Insufficient stock for ${product.name}. Available: ${product.stock}`,
        });
      }

      const itemTotal = product.price * item.quantity;
      totalAmount += itemTotal;

      orderItems.push({
        productId: product._id,
        productName: product.name,
        price: product.price,
        quantity: item.quantity,
        sellerId: product.sellerId || null, // Multi-vendor: attach seller
        sellerStatus: 'pending',
      });
    }

    // Create order
    const order = new Order({
      orderNumber: generateOrderNumber(),
      customerPhone: formattedPhone,
      items: orderItems,
      totalAmount,
      deliveryAddress: deliveryAddress || '',
      notes: notes || '',
      paymentStatus: 'pending',
      orderStatus: 'pending_payment',
      statusHistory: [
        {
          status: 'pending_payment',
          timestamp: new Date(),
          notes: 'Order created',
        },
      ],
    });

    await order.save();

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all orders (admin only)
 * With pagination and filtering
 */
const getOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, paymentStatus, orderStatus } = req.query;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (orderStatus) filter.orderStatus = orderStatus;

    // Get total count
    const total = await Order.countDocuments(filter);

    // Get paginated orders
    const orders = await Order.find(filter)
      .populate('items.productId', 'name price')
      .limit(limit)
      .skip(skip)
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      orders,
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
 * Get order by ID (admin only)
 */
const getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const order = await Order.findById(id).populate('items.productId');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json({
      success: true,
      order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update order status (admin only)
 */
const updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { orderStatus } = req.body;

    if (!orderStatus) {
      return res.status(400).json({ message: 'Order status is required' });
    }

    const order = await Order.findByIdAndUpdate(
      id,
      { orderStatus },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json({
      success: true,
      message: 'Order status updated successfully',
      order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get dashboard statistics (admin only)
 */
const getDashboardStats = async (req, res, next) => {
  try {
    // Total orders
    const totalOrders = await Order.countDocuments();

    // Paid orders
    const paidOrders = await Order.countDocuments({ paymentStatus: 'paid' });

    // Total revenue
    const revenue = await Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } },
    ]);

    const totalRevenue = revenue.length > 0 ? revenue[0].totalRevenue : 0;

    // Recent transactions (last 10)
    const recentTransactions = await Order.find()
      .limit(10)
      .sort({ createdAt: -1 })
      .select('orderNumber customerPhone totalAmount paymentStatus createdAt');

    res.json({
      success: true,
      stats: {
        totalOrders,
        paidOrders,
        totalRevenue,
        recentTransactions,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
  getDashboardStats,
};
