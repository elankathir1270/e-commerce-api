const crypto = require("crypto");

const cartService = require("./cart.service");
const inventoryService = require("./inventory.service");
const productRepository = require("./../repositories/product.repository");
const orderRepository = require("./../repositories/order.repository");

const {validateOrderStatusTransition} = require("./../utils/order.lifecycle.utils");
const ApiError = require("./../utils/apiError");
const {
  ORDER_STATUS,
  PAYMENT_STATUS,
} = require("./../constants/order.constants");

const PAYMENT_EXPIRY_MINUTES = 30;

// Generate unique customer-facing order number
const generateOrderNumber = () => {
  const timeStamp = Date.now();
  const random = crypto.randomBytes(3).toString("hex").toUpperCase();

  return `ORD-${timeStamp}-${random}`;
};

// Round monetary values to 2 decimal places
const roundMoney = (amount) => {
  return Number(amount.toFixed(2));
};

// Build product snapshots using current database data
const buildOrderItems = async (cartItems) => {
  const orderItems = await Promise.all(
    cartItems.map(async (cartItem) => {
      //This ensures that the order uses the latest database price rather than trusting potentially stale cart data.
      const product = await productRepository.getProductById(
        cartItem.productId,
      );

      if (!product) {
        throw new ApiError(404, "A product in your cart no longer exists");
      }

      if (!product.isAvailable || product.status !== "ACTIVE") {
        throw new ApiError(400, `${product.name} is currently unavailable`);
      }

      if (product.availableQuantity < cartItem.quantity) {
        throw new ApiError(400, `Insufficient stock for ${product.name}`);
      }

      // Always use the latest database price
      const unitPrice = product.salePrice ?? product.price;

      const lineTotal = roundMoney(unitPrice * cartItem.quantity);

      return {
        productId: product._id,
        name: product.name,
        sku: product.sku,
        image: product.images?.[0] ?? null,
        unitPrice,
        quantity: cartItem.quantity,
        lineTotal,
      };
    }),
  );
  return orderItems;
};

const reserveOrderInventory = async (order) => {
  const reservations = [];

  try {
    for (const item of order.items) {
      const reservation = await inventoryService.reserveStock({
        productId: item.productId,
        quantity: item.quantity,
        reference: {
          type: "ORDER",
          id: order._id.toString(),
        },
      });

      reservations.push(reservation);
    }

    // Store reservation IDs in the order
    await orderRepository.updateOrder(order._id, {
      reservationIds: reservations.map((reservation) => reservation._id),
    });

    return reservations;
  } catch (error) {
    // Compensate: release reservations already created
    for (const reservation of reservations) {
      try {
        await inventoryService.releaseReservation({
          reservationId: reservation._id,
          reason: "CANCELLED",
          note: `Order ${order.orderNumber} reservation rollback`,
        });
      } catch (releaseError) {
        console.error(
          "Failed to release reservation:",
          reservation._id,
          releaseError,
        );
      }
    }

    // Cancel the pending order
    await orderRepository.updateOrder(order._id, {
      orderStatus: ORDER_STATUS.CANCELLED,
    });

    throw error;
  }
};

// Create order from guest cart
const createOrder = async ({
  cartToken,
  customer,
  shippingAddress,
  billingAddress = null,
}) => {
  // 1. Retrieve and validate guest cart
  const cart = await cartService.getCart(cartToken);

  if (!cart.items.length) {
    throw new ApiError(400, "Cannot create order with an empty cart");
  }

  // 2. Build product snapshots
  const items = await buildOrderItems(cart.items);

  // 3. Calculate subtotal
  const subtotal = roundMoney(
    items.reduce((total, lineItem) => total + lineItem.lineTotal, 0),
  );

  // Shipping, discount and tax policies will be implemented later
  const shippingCost = 0;
  const discountAmount = 0;
  const taxAmount = 0;

  const totalAmount = roundMoney(
    subtotal + shippingCost - discountAmount + taxAmount,
  );

  // 4. Set payment expiry
  const paymentExpiresAt = new Date(
    Date.now() + PAYMENT_EXPIRY_MINUTES * 60 * 1000,
  );
  /**
   * note
   existing inventory.service.js uses a 30-minute reservation expiry. 
   so used the same duration for the order's payment window so that these can be coordinated later
   */

  // 5. Prepare order document
  const orderData = {
    orderNumber: generateOrderNumber(),
    customer,
    shippingAddress,
    billingAddress,

    items,

    subtotal,
    shippingCost,
    discountAmount,
    taxAmount,
    totalAmount,

    currency: "INR",

    orderStatus: ORDER_STATUS.PENDING_PAYMENT,
    paymentStatus: PAYMENT_STATUS.PENDING,

    paymentExpiresAt,
  };

  // 6. Save order
  const order = await orderRepository.createOrder(orderData);

  // Reserve inventory for every order item
  await reserveOrderInventory(order);

  return orderRepository.findOrderById(order._id);
};

const updateOrderStatus = async (orderId, newStatus) => {
  // 1. Find existing order
  const order = await orderRepository.findOrderById(orderId);

  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  // 2. Validate status transition
  validateOrderStatusTransition(order.orderStatus, newStatus);

  // 3. Update order status
  const updatedOrder = await orderRepository.updateOrder(orderId, {
    orderStatus: newStatus,
  });

  return updatedOrder;
};

const cancelOrder = async ({ orderId, email, note = "Order cancelled by customer" }) => { //It supports cancellation of unpaid orders
    //Find order
    const order = await orderRepository.findOrderById(orderId);

    if(!order){
        throw new ApiError(404, "Order not found");
    }

    // Verify customer ownership
    if (order.customer.email.toLowerCase() !== email.toLowerCase()) {
        throw new ApiError(404, "Order not found");
    }

    // 2. Don't allow cancellation of paid orders yet.
    // Refund handling will be implemented with the Payment module.
    if(order.paymentStatus === PAYMENT_STATUS.PAID){
        throw new ApiError(400, "Paid orders require refund processing before cancellation");
    }

    // 3. Validate order status transition
    validateOrderStatusTransition(order.orderStatus, ORDER_STATUS.CANCELLED);

    // 4. Release active inventory reservations
    for(const reservationId of order.reservationIds){
        try {
            await inventoryService.releaseReservation({
                reservationId,        
                reason: "CANCELLED",
                note: `Order ${order.orderNumber}: ${note}`})
        }catch (error) {
      // Reservation may already have been released by expiry job.
      if (error.statusCode === 404) {
        continue;
      }

      // Stop cancellation if an actual release operation fails.
      throw error;
    }
    }

    // 5. Update order status
    const cancelledOrder = await orderRepository.updateOrder(orderId, { orderStatus: ORDER_STATUS.CANCELLED });

    return cancelledOrder;

}

// Get order by MongoDB ID
const getOrderById = async (orderId) => {
  const order = await orderRepository.findOrderById(orderId);

  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  return order;
};

// Get guest order using order number and customer email
const getGuestOrderByNumber = async ({ orderNumber, email }) => {
  const order = await orderRepository.findOrderByNumber(orderNumber);

  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  // Verify customer ownership
  if (order.customer.email.toLowerCase() !== email.toLowerCase()) {
    throw new ApiError(404, "Order not found");
  }

  return order;
};

module.exports = {
  createOrder,
  updateOrderStatus,
  cancelOrder,
  getOrderById, //Retrieve an order by MongoDB ID (internal/admin use).
  getGuestOrderByNumber //Retrieve an order by order number and customer email (guest customer use).
};