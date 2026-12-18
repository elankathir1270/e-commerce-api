const crypto = require("crypto");
const mongoose = require("mongoose");

const cartRepository = require("./../repositories/cart.repository");
const productRepository = require("./../repositories/product.repository");
const ApiError = require("./../utils/apiError");

const CART_EXPIRY_DAYS = 30;

// Generate a secure random token for a new guest cart
const generateCartToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

// Store only the SHA-256 hash of the token
const hashCartToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

// Calculate cart expiry
const getCartExpiryDate = () => {
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + CART_EXPIRY_DAYS);
  return expiryDate;
};

// Validate guest token
const validateCartToken = (token) => {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) {
    throw new ApiError(400, "Invalid cart token");
  }
};

// Validate quantity
const validateQuantity = (quantity) => {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new ApiError(400, "Quantity must be a positive integer");
  }
};

// Find and validate a purchasable product
const getPurchasableProduct = async (productId, quantity) => {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ApiError(400, "Invalid product ID");
  }

  const product = await productRepository.getProductById(productId);

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  if (product.status !== "ACTIVE" || !product.isAvailable) {
    throw new ApiError(400, "Product is not available");
  }

  if (product.availableQuantity < quantity) {
    throw new ApiError(400, "Insufficient available stock");
  }

  return product;
};

// Find an active cart using the guest token
const findCartByToken = async (cartToken) => {
  if (!cartToken) {
    throw new ApiError(400, "Cart token is required");
  }

  validateCartToken(cartToken);

  const tokenHash = hashCartToken(cartToken);

  const cart = await cartRepository.findActiveCartByTokenHash(tokenHash);

  if (!cart) {
    throw new ApiError(404, "Cart not found or expired");
  }

  return { cart, tokenHash };
};

// Prepare cart response with current product information
const buildCartResponse = async (cart) => {
  const items = await Promise.all(
    cart.items.map(async (item) => {
      const product = await productRepository.getProductById(item.productId);

      if (!product) {
        return {
          product: null,
          productId: item.productId,
          quantity: item.quantity,
          isAvailable: false,
          unitPrice: 0,
          lineTotal: 0,
        };
      }

      const unitPrice = product.salePrice ?? product.price;

      const isAvailable =
        product.status === "ACTIVE" &&
        product.isAvailable &&
        product.availableQuantity >= item.quantity;

      return {
        product: {
          _id: product._id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          salePrice: product.salePrice,
          images: product.images,
        },
        productId: item.productId,
        quantity: item.quantity,
        isAvailable,
        unitPrice,
        lineTotal: unitPrice * item.quantity,
      };
    }),
  );

  const subtotal = items.reduce((total, item) => total + item.lineTotal, 0);

  return {
    _id: cart._id,
    items,
    totalItems: items.reduce((total, item) => total + item.quantity, 0),
    subtotal,
    expiresAt: cart.expiresAt,
  };
};

// Add product to cart
const addItemToCart = async ({ cartToken, productId, quantity }) => {
  validateQuantity(quantity);

  const product = await getPurchasableProduct(
    productId,
    quantity,
  );

  let token = cartToken;
  let tokenHash;
  let cart;
  let isNewToken = false;

  if (token) {
    validateCartToken(token);
    tokenHash = hashCartToken(token);

    cart = await cartRepository.findActiveCartByTokenHash(
      tokenHash,
    );
  }

  // Create a new cart if one does not exist or has expired
  if (!cart) {
    // Remove an expired cart before reusing the unique tokenHash
    if (tokenHash) {
      await cartRepository.deleteCartByTokenHash(tokenHash);
    }

    token = generateCartToken();
    tokenHash = hashCartToken(token);
    isNewToken = true;

    cart = await cartRepository.createCart({
      tokenHash,
      items: [
        {
          productId: product._id,
          quantity,
        },
      ],
      expiresAt: getCartExpiryDate(),
    });
  } else {
    const items = cart.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    }));

    const existingItem = items.find(
      (item) => item.productId.toString() === productId.toString(),
    );

    if (existingItem) {
      const newQuantity = existingItem.quantity + quantity;

      if (newQuantity > product.availableQuantity) {
        throw new ApiError(
          400,
          "Requested quantity exceeds available stock",
        );
      }

      existingItem.quantity = newQuantity;
    } else {
      items.push({
        productId: product._id,
        quantity,
      });
    }

    cart = await cartRepository.updateCartByTokenHash(
      tokenHash,
      {
        items,
        expiresAt: getCartExpiryDate(),
      },
    );
  }

  return {
    cart: await buildCartResponse(cart),
    ...(isNewToken && { cartToken: token }),
  };
};

// Get guest cart
const getCart = async (cartToken) => {
  const { cart } = await findCartByToken(cartToken);

  return buildCartResponse(cart);
};

// Update cart item quantity
const updateCartItem = async ({
  cartToken,
  productId,
  quantity,
}) => {
  validateQuantity(quantity);

  const { cart, tokenHash } = await findCartByToken(cartToken);

  const product = await getPurchasableProduct(
    productId,
    quantity,
  );

  const items = cart.items.map((item) => ({
    productId: item.productId,
    quantity: item.quantity,
  }));

  const existingItem = items.find(
    (item) => item.productId.toString() === productId.toString(),
  );

  if (!existingItem) {
    throw new ApiError(404, "Product not found in cart");
  }

  existingItem.quantity = quantity;

  const updatedCart = await cartRepository.updateCartByTokenHash(
    tokenHash,
    {
      items,
      expiresAt: getCartExpiryDate(),
    },
  );

  return buildCartResponse(updatedCart);
};

// Remove product from cart
const removeCartItem = async ({ cartToken, productId }) => {
  const { cart, tokenHash } = await findCartByToken(cartToken);

  const items = cart.items.filter(
    (item) => item.productId.toString() !== productId.toString(),
  );

  if (items.length === cart.items.length) {
    throw new ApiError(404, "Product not found in cart");
  }

  const updatedCart = await cartRepository.updateCartByTokenHash(
    tokenHash,
    {
      items,
      expiresAt: getCartExpiryDate(),
    },
  );

  return buildCartResponse(updatedCart);
};

// Clear all cart items
const clearCart = async (cartToken) => {
  const { tokenHash } = await findCartByToken(cartToken);

  const updatedCart = await cartRepository.updateCartByTokenHash(
    tokenHash,
    {
      items: [],
      expiresAt: getCartExpiryDate(),
    },
  );

  return buildCartResponse(updatedCart);
};

module.exports = {
  addItemToCart,
  getCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};