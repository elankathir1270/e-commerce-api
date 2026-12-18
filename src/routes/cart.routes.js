
const express = require("express");

const cartController = require("../controllers/cart.controller");
const validate = require("../middlewares/validate.middleware");

const {
  addItemToCartSchema,
  getCartSchema,
  updateCartItemSchema,
  removeCartItemSchema,
  clearCartSchema,
} = require("../validators/cart.validators");

const cartRouter = express.Router();

// Add product to cart
cartRouter
  .route("/items")
  .post(
    validate(addItemToCartSchema),
    cartController.addItemToCart,
  );

// Get guest cart and Clear entire cart
cartRouter
  .route("/")
  .get(
    validate(getCartSchema),
    cartController.getCart,
  )
  .delete(
    validate(clearCartSchema),
    cartController.clearCart,
  );
;

// Update product quantity and Remove product from cart
cartRouter
  .route("/items/:productId")
  .patch(
    validate(updateCartItemSchema),
    cartController.updateCartItem,
  )
  .delete(
    validate(removeCartItemSchema),
    cartController.removeCartItem,
  );

// Remove product from cart
// cartRouter
//   .route("/items/:productId")
//   .delete(
//     validate(removeCartItemSchema),
//     cartController.removeCartItem,
//   );

// // Clear entire cart
// cartRouter
//   .route("/")
//   .delete(
//     validate(clearCartSchema),
//     cartController.clearCart,
//   );

module.exports = cartRouter;
