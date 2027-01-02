const orderService = require("./../services/order.service");
const catchAsync = require("./../utils/catchAsync");
const sendResponse = require("./../utils/sendResponse.utils");

// Create order from guest cart
const createOrder = catchAsync(async (req, res) => {
  const order = await orderService.createOrder({
    cartToken: req.get("x-cart-token"),
    customer: req.body.customer,
    shippingAddress: req.body.shippingAddress,
    billingAddress: req.body.billingAddress,
  });

  sendResponse(res, {
    statusCode: 201,
    message: "Order created successfully.",
    data: order,
  });
});


const getGuestOrderByNumber = catchAsync(async (req, res) => {
  const order = await orderService.getGuestOrderByNumber({
    orderNumber: req.params.orderNumber,
    email: req.query.email,
  });

  sendResponse(res, {
    statusCode: 200,
    message: "Order retrieved successfully.",
    data: order,
  });
});

// Cancel unpaid order
const cancelOrder = catchAsync(async (req, res) => {
  const order = await orderService.cancelOrder({
    orderId: req.params.orderId,
    email: req.body.email,
    note: req.body.note,
  });

  sendResponse(res, {
    statusCode: 200,
    message: "Order cancelled successfully.",
    data: order,
  });
});


module.exports = {
  createOrder,
  getGuestOrderByNumber,
  cancelOrder,
};


/**
 * note
 * Security note: This is a basic guest lookup. Before production, 
 * add rate limiting and preferably an unguessable order-access token or OTP verification.
 */
