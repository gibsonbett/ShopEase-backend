const Order = require('../models/Order');

/**
 * Track order by order number and phone number
 * Public endpoint - no auth required
 */
const trackOrder = async (req, res, next) => {
  try {
    const { orderNumber, phone } = req.body;

    if (!orderNumber || !phone) {
      return res.status(400).json({ message: 'Order number and phone number are required' });
    }

    // Find order by order number and customer phone
    const order = await Order.findOne({
      orderNumber,
      customerPhone: phone,
    })
      .populate('items.productId')
      .populate('items.sellerId', 'businessName');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json({
      success: true,
      order: {
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        totalAmount: order.totalAmount,
        items: order.items,
        statusHistory: order.statusHistory,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get order status timeline
 * Public endpoint - no auth required
 */
const getOrderTimeline = async (req, res, next) => {
  try {
    const { orderNumber, phone } = req.query;

    if (!orderNumber || !phone) {
      return res.status(400).json({ message: 'Order number and phone number are required' });
    }

    const order = await Order.findOne({
      orderNumber,
      customerPhone: phone,
    }).select('orderNumber orderStatus statusHistory items.sellerStatus createdAt');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json({
      success: true,
      timeline: order.statusHistory,
      currentStatus: order.orderStatus,
      itemStatuses: order.items.map((item) => ({
        productId: item.productId,
        sellerStatus: item.sellerStatus,
      })),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  trackOrder,
  getOrderTimeline,
};
