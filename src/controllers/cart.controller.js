
const cartService = require("./../services/cart.service");
const catchAsync = require("./../utils/catchAsync");
const sendResponse = require("./../utils/sendResponse.utils");

// Add product to cart
const addItemToCart = catchAsync(async (req, res) => {
  const result = await cartService.addItemToCart({
    cartToken: req.get("x-cart-token"),
    productId: req.body.productId,
    quantity: req.body.quantity,
  });

  sendResponse(res, {
    statusCode: 200,
    message: "Product added to cart successfully.",
    data: result,
  });
});

// Get guest cart
const getCart = catchAsync(async (req, res) => {
  const cart = await cartService.getCart(
    req.get("x-cart-token"),
  );

  sendResponse(res, {
    statusCode: 200,
    message: "Cart retrieved successfully.",
    data: cart,
  });
});

// Update cart item quantity
const updateCartItem = catchAsync(async (req, res) => {
  const cart = await cartService.updateCartItem({
    cartToken: req.get("x-cart-token"),
    productId: req.params.productId,
    quantity: req.body.quantity,
  });

  sendResponse(res, {
    statusCode: 200,
    message: "Cart item updated successfully.",
    data: cart,
  });
});

// Remove product from cart
const removeCartItem = catchAsync(async (req, res) => {
  const cart = await cartService.removeCartItem({
    cartToken: req.get("x-cart-token"),
    productId: req.params.productId,
  });

  sendResponse(res, {
    statusCode: 200,
    message: "Product removed from cart successfully.",
    data: cart,
  });
});

// Clear entire cart
const clearCart = catchAsync(async (req, res) => {
  const cart = await cartService.clearCart(
    req.get("x-cart-token"),
  );

  sendResponse(res, {
    statusCode: 200,
    message: "Cart cleared successfully.",
    data: cart,
  });
});

module.exports = {
  addItemToCart,
  getCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
