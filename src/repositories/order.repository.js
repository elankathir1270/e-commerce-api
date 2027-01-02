
const Order = require("./../models/order.model");
const {
  ORDER_STATUS,
  PAYMENT_STATUS,
} = require("./../constants/order.constants");

// Create order
const createOrder = (payload, session = null) => {
  return Order.create([payload], { session }).then(
    (result) => result[0],
  );
};

// Find order by MongoDB ID
const findOrderById = (orderId, session = null) => {
  return Order.findById(orderId).session(session);
};

// Find order by order number
const findOrderByNumber = (orderNumber, session = null) => {
  return Order.findOne({ orderNumber }).session(session);
};

// Update order
const updateOrder = (orderId, payload, session = null) => {
  return Order.findByIdAndUpdate(
    orderId,
    payload,
    {
      new: true,
      runValidators: true,
      session,
    },
  );
};

// Find orders whose payment window has expired
const findExpiredPendingOrders = (session = null) => {
  return Order.find({
    orderStatus: ORDER_STATUS.PENDING_PAYMENT,
    paymentStatus: PAYMENT_STATUS.PENDING,
    paymentExpiresAt: {
      $lte: new Date(),
      $ne: null,
    },
  }).session(session);
};

const findOrders = (filter = {}, options = {}) => {
  const {
    page = 1,
    limit = 10,
    sort = { createdAt: -1 },
  } = options;

  const skip = (page - 1) * limit;

  return Order.find(filter)
    .sort(sort)
    .skip(skip)
    .limit(limit);
};

const countOrders = (filter = {}) => {
  return Order.countDocuments(filter);
};





module.exports = {
  createOrder,
  findOrderById,
  findOrderByNumber,
  updateOrder,
  findExpiredPendingOrders,
  findOrders, //Later, we'll use these methods for customer order history when the User module is implemented
  countOrders,
};
