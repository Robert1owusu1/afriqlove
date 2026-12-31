// The rules of the cart, kept apart from React so they can be tested alone.
export const MAX_QUANTITY = 999;

const list = (value) => (Array.isArray(value) ? value.filter(Boolean).map(String) : []);
// A cloth sold in only one size or colour needs no question.
const choose = (chosen, options) => {
  if (options.length === 0) return null;
  return options.find((option) => option.toLowerCase() === String(chosen ?? '').toLowerCase())
    ?? (options.length === 1 ? options[0] : null);
};
// stock is null when the shop does not count this cloth.
export const mostOf = (stock) => Math.max(1, Math.min(MAX_QUANTITY, stock ?? MAX_QUANTITY));
export const isSoldOut = ({ stock }) => stock === 0;
const quantityOf = (value, stock) => Math.min(mostOf(stock), Math.max(1, Math.trunc(Number(value)) || 1));

// Also reads carts saved by earlier versions of the site.
export const toCartItem = (product) => {
  const sizes = list(product.sizes);
  const colors = list(product.colorsAvailable ?? product.colors);
  const stock = Number.isInteger(product.stock) ? product.stock : null;
  return {
    id: Number(product.id),
    title: String(product.title ?? ''),
    img: product.img || product.image || '',
    price: Number(product.price) || 0,
    quantity: quantityOf(product.quantity, stock),
    stock,
    sizes,
    colors,
    size: choose(product.selectedSize ?? product.size, sizes),
    color: choose(product.selectedColor ?? product.color, colors),
  };
};

// The same cloth in another size or colour is a separate line.
const lineKey = ({ id, size, color }) => JSON.stringify([id, size, color]);
export const needsChoice = (item) =>
  (item.sizes.length > 0 && !item.size) || (item.colors.length > 0 && !item.color);

const merge = (items) => {
  const lines = new Map();
  for (const item of items) {
    const key = lineKey(item);
    const same = lines.get(key);
    lines.set(key, same ? { ...same, quantity: quantityOf(same.quantity + item.quantity, item.stock) } : item);
  }
  return [...lines.values()];
};

export const cartReducer = (items, action) => {
  // Lines are changed by their place in the list. They are not joined here: passing over another colour
  // with the keyboard must not swallow the line that already has that colour.
  const change = (update) => items.map((item, index) => (index === action.index ? { ...item, ...update } : item));
  switch (action.type) {
    case 'add': return merge([...items, action.item]);
    case 'remove': return items.filter((item, index) => index !== action.index);
    case 'quantity': return change({ quantity: quantityOf(action.quantity, items[action.index]?.stock) });
    case 'size': return change({ size: action.size });
    case 'color': return change({ color: action.color });
    // The shop may have changed the price, sizes or colours since the cloth was added.
    case 'refresh': {
      const fresh = items.map((item) => (item.id === Number(action.product.id)
        ? toCartItem({ ...action.product, quantity: item.quantity, size: item.size, color: item.color }) : item));
      return JSON.stringify(fresh) === JSON.stringify(items) ? items : fresh;
    }
    case 'clear': return [];
    default: return items;
  }
};

export const readCart = (text) => {
  try {
    const saved = JSON.parse(text ?? '[]');
    return Array.isArray(saved) ? merge(saved.map(toCartItem).filter((item) => item.id > 0 && item.title)) : [];
  } catch {
    return [];
  }
};

// What the server needs to know. Prices are left out because the server sets them.
export const toOrderItems = (items) =>
  items.map(({ id, quantity, size, color }) => ({ productId: id, quantity, size, color }));
