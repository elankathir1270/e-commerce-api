const express = require("express");

const orderController = require("./../controllers/order.controller");
const validate = require("./../middlewares/validate.middleware");
const { createOrderSchema } = require("../validators/order.validators");

const router = express.Router();

// Create order from guest cart
router.post("/", validate(createOrderSchema), orderController.createOrder);

module.exports = router;
