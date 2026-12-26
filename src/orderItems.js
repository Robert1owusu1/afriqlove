// What the server needs to know about a cart. Prices are left out because the server sets them.
export const toOrderItems = (cartItems) => cartItems.map((item) => ({
  productId: Number(item.id),
  quantity: Number(item.quantity),
  size: item.size || item.selectedSize || null,
  color: item.selectedColor || null,
}));
