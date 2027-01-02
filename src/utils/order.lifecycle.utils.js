
const { ORDER_STATUS } = require("./../constants/order.constants");
const ApiError = require("./apiError");

// Define allowed order status transitions
const ORDER_STATUS_TRANSITIONS = {
  [ORDER_STATUS.PENDING_PAYMENT]: [
    ORDER_STATUS.CONFIRMED,
    ORDER_STATUS.CANCELLED,
  ],

  [ORDER_STATUS.CONFIRMED]: [
    ORDER_STATUS.PROCESSING,
    ORDER_STATUS.CANCELLED,
  ],

  [ORDER_STATUS.PROCESSING]: [
    ORDER_STATUS.SHIPPED,
    ORDER_STATUS.CANCELLED,
  ],

  [ORDER_STATUS.SHIPPED]: [
    ORDER_STATUS.DELIVERED,
  ],

  [ORDER_STATUS.DELIVERED]: [],

  [ORDER_STATUS.CANCELLED]: [],
};

// Check whether a transition is allowed
const isValidOrderStatusTransition = (currentStatus, newStatus) => {
  const allowedTransitions = ORDER_STATUS_TRANSITIONS[currentStatus];

  if (!allowedTransitions) {
    return false;
  }

  return allowedTransitions.includes(newStatus);
};

// Validate transition and throw error if invalid
const validateOrderStatusTransition = (currentStatus, newStatus) => {
  if (!isValidOrderStatusTransition(currentStatus, newStatus)) {
    throw new ApiError(
      400,
      `Invalid order status transition: ${currentStatus} -> ${newStatus}`,
    );
  }

  return true;
};

module.exports = {
  ORDER_STATUS_TRANSITIONS,
  isValidOrderStatusTransition,
  validateOrderStatusTransition,
};
