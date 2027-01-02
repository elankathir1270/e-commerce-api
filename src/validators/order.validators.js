const Joi = require("joi");

// Customer details
const customerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),

  email: Joi.string().trim().email().required(),

  phone: Joi.string()
    .trim()
    .min(7)
    .max(20)
    .pattern(/^[0-9+\-().\s]+$/)
    .required(),
});

// Address details
const addressSchema = Joi.object({
  fullName: Joi.string().trim().min(2).max(100).required(),

  phone: Joi.string()
    .trim()
    .min(7)
    .max(20)
    .pattern(/^[0-9+\-().\s]+$/)
    .required(),

  addressLine1: Joi.string().trim().min(3).max(200).required(),

  addressLine2: Joi.string().trim().max(200).allow("").default(""),

  city: Joi.string().trim().required(),

  state: Joi.string().trim().required(),

  postalCode: Joi.string().trim().min(3).max(12).required(),

  country: Joi.string().trim().required(),
});

// Guest cart token
const cartTokenSchema = Joi.string()
  .pattern(/^[a-f0-9]{64}$/i)
  .required()
  .messages({
    "string.pattern.base": "Invalid cart token.",
    "any.required": "Cart token is required.",
  });

// Create order
const createOrderSchema = {
  headers: Joi.object({
    "x-cart-token": cartTokenSchema,
  }).unknown(true),

  body: Joi.object({
    customer: customerSchema.required(),

    shippingAddress: addressSchema.required(),

    billingAddress: addressSchema.optional(),
  }),
};


const getGuestOrderSchema = {
  params: Joi.object({
    orderNumber: Joi.string()
      .trim()
      .pattern(/^ORD-\d+-[A-F0-9]{6}$/)
      .required()
      .messages({
        "string.pattern.base": "Invalid order number format.",
        "any.required": "Order number is required.",
      }),
  }),

  query: Joi.object({
    email: Joi.string()
      .trim()
      .email()
      .required(),
  }),
};

// Cancel order
const cancelOrderSchema = {
  params: Joi.object({
    orderId: Joi.string().hex().length(24).required(),
  }),

  body: Joi.object({
    email: Joi.string().trim().email().required(),

    // Empty note falls back to the service's default note
    note: Joi.string().trim().max(500).empty("").optional(),
  })
    .required()
    .messages({ "any.required": "Email is required." }),
};


module.exports = {
  createOrderSchema,
  getGuestOrderSchema,
  cancelOrderSchema,
};
