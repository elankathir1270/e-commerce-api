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

module.exports = {
  createOrderSchema,
};
