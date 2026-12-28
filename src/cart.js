// The rules of the cart, kept apart from React so they can be tested alone.
export const MAX_QUANTITY = 999;

const list = (value) => (Array.isArray(value) ? value.filter(Boolean).map(String) : []);
// A cloth sold in only one size or colour needs no question.
const choose = (chosen, options) => {
  if (options.length === 0) return null;
  return options.find((option) => option.toLowerCase() === String(chosen ?? '').toLowerCase())
    ?? (options.length === 1 ? options[0] : null);
};
const quantityOf = (value) => Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(Number(value)) || 1));

// Also reads carts saved by earlier versions of the site.
export const toCartItem = (product) => {
  const sizes = list(product.sizes);
  const colors = list(product.colorsAvailable ?? product.colors);
  return {
    id: Number(product.id),
    title: String(product.title ?? ''),
    img: product.img || product.image || '',
    price: Number(product.price) || 0,
    quantity: quantityOf(product.quantity),
    sizes,
    colors,
    size: choose(product.selectedSize ?? product.size, sizes),
    color: choose(product.selectedColor ?? product.color, colors),
  };
};

// The same cloth in another size or colour is a separate line.
export const lineKey = ({ id, size, color }) => JSON.stringify([id, size, color]);
export const needsChoice = (item) =>
  (item.sizes.length > 0 && !item.size) || (item.colors.length > 0 && !item.color);

const merge = (items) => {
  const lines = new Map();
  for (const item of items) {
    const key = lineKey(item);
    const same = lines.get(key);
    lines.set(key, same ? { ...same, quantity: quantityOf(same.quantity + item.quantity) } : item);
  }
  return [...lines.values()];
};

export const cartReducer = (items, action) => {
  const change = (update) => merge(items.map((item) => (lineKey(item) === action.key ? { ...item, ...update } : item)));
  switch (action.type) {
    case 'add': return merge([...items, action.item]);
    case 'remove': return items.filter((item) => lineKey(item) !== action.key);
    case 'quantity': return change({ quantity: quantityOf(action.quantity) });
    case 'size': return change({ size: action.size });
    case 'color': return change({ color: action.color });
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
