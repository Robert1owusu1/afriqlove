// How the shop page filters and sorts. Everything lives in the page address, so a view can be shared.
export const SORTS = {
  newest: { name: 'Newest first', compare: (a, b) => b.id - a.id },
  cheapest: { name: 'Price: low to high', compare: (a, b) => a.price - b.price },
  dearest: { name: 'Price: high to low', compare: (a, b) => b.price - a.price },
  name: { name: 'Name: A to Z', compare: (a, b) => a.title.localeCompare(b.title) },
};
export const FILTERS = ['category', 'color', 'size', 'min', 'max'];

const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
const amount = (text) => (text && Number.isFinite(Number(text)) && Number(text) >= 0 ? Number(text) : null);

export const filterProducts = (products, { category, color, size, min, max, sort }) => {
  const from = amount(min);
  const to = amount(max);
  return products
    .filter((product) => (!category || same(product.category, category))
      && (!color || product.colors.some((option) => same(option, color)))
      && (!size || product.sizes.some((option) => same(option, size)))
      && (from === null || Number(product.price) >= from)
      && (to === null || Number(product.price) <= to))
    .sort((Object.hasOwn(SORTS, sort ?? '') ? SORTS[sort] : SORTS.newest).compare);
};

// The answers customers can pick from: only what the listed kente really has.
const unique = (values) => {
  const found = new Map();
  for (const value of values) if (value) found.set(String(value).trim().toLowerCase(), String(value).trim());
  return [...found.values()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
};
export const optionsOf = (products) => ({
  category: unique(products.map((product) => product.category)),
  color: unique(products.flatMap((product) => product.colors)),
  size: unique(products.flatMap((product) => product.sizes)),
});
