const express = require("express");

const orderController = require("./../controllers/order.controller");
const validate = require("./../middlewares/validate.middleware");
const { createOrderSchema,getGuestOrderSchema, cancelOrderSchema } = require("../validators/order.validators");

const router = express.Router();

// Create order from guest cart
router.post("/", validate(createOrderSchema), orderController.createOrder);
router.get("/:orderNumber", validate(getGuestOrderSchema),orderController.getGuestOrderByNumber);

// Cancel unpaid order
router.patch("/:orderId/cancel", validate(cancelOrderSchema), orderController.cancelOrder);

module.exports = router;
