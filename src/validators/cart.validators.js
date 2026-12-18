
const Joi = require("joi");

const objectId = Joi.string().hex().length(24);

const quantitySchema = Joi.number()
  .integer()
  .min(1);

const cartTokenSchema = Joi.string()
  .pattern(/^[a-f0-9]{64}$/i)
  .messages({
    "string.pattern.base": "Invalid cart token.",
  });

// First add request: token is optional
const optionalCartTokenHeader = {
  headers: Joi.object({
    "x-cart-token": cartTokenSchema.optional(),
  }).unknown(true),
};

// Existing cart operations: token is required
const requiredCartTokenHeader = {
  headers: Joi.object({
    "x-cart-token": cartTokenSchema.required(),
  }).unknown(true),
};

// Add product to cart
const addItemToCartSchema = {
  ...optionalCartTokenHeader,

  body: Joi.object({
    productId: objectId.required(),
    quantity: quantitySchema.required(),
  }),
};

// Get cart
const getCartSchema = {
  ...requiredCartTokenHeader,
};

// Update product quantity
const updateCartItemSchema = {
  ...requiredCartTokenHeader,

  params: Joi.object({
    productId: objectId.required(),
  }),

  body: Joi.object({
    quantity: quantitySchema.required(),
  }),
};

// Remove product from cart
const removeCartItemSchema = {
  ...requiredCartTokenHeader,

  params: Joi.object({
    productId: objectId.required(),
  }),
};

// Clear cart
const clearCartSchema = {
  ...requiredCartTokenHeader,
};

module.exports = {
  addItemToCartSchema,
  getCartSchema,
  updateCartItemSchema,
  removeCartItemSchema,
  clearCartSchema,
};
