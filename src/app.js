const express = require("express");
const productRouter = require("./routes/product.routes");
const reviewRouter = require("./routes/review.routes");
const inventoryRouter = require("./routes/inventory.routes");
const cartRouter = require("./routes/cart.routes");
const orderRouter = require("./routes/order.routes");
const globalErrorHandler = require("./controllers/error.controller");

const app = express();

//Body parser
app.use(express.json());

//add routes for app
app.use("/api/v1/products", productRouter);
app.use("/api/v1/reviews", reviewRouter);
app.use("/api/v1/inventory", inventoryRouter);
app.use("/api/v1/cart", cartRouter);
app.use("/api/v1/orders", orderRouter);

//Global error handler
app.use(globalErrorHandler);

module.exports = app;
