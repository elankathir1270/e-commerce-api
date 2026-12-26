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

module.exports = {
  createOrder,
};
