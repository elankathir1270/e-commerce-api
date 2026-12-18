
const Cart = require("./../models/cart.model");

// Create a new cart
const createCart = (payload) => {
  return Cart.create(payload);
};

// Find an active cart using guest token hash
const findActiveCartByTokenHash = (tokenHash) => {
  return Cart.findOne({
    tokenHash,
    expiresAt: {
      $gt: new Date(),
    },
  });
};

// Update an existing cart
const updateCartByTokenHash = (tokenHash, payload) => {
  return Cart.findOneAndUpdate(
    {
      tokenHash,
      expiresAt: {
        $gt: new Date(),
      },
    },
    {
    //This updates only the supplied fields instead of replacing the entire document
      $set: payload,
    },
    {
      new: true,
      runValidators: true,
    },
  );
};

// Delete a cart
const deleteCartByTokenHash = (tokenHash) => {
  return Cart.findOneAndDelete({
    tokenHash,
  });
};

module.exports = {
  createCart,
  findActiveCartByTokenHash,
  updateCartByTokenHash,
  deleteCartByTokenHash,
};
