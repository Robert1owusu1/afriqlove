// The only place that decides what an order costs. All sums are whole pesewas.
import Product from '../models/productModel.js';
import Setting from '../models/settingModel.js';
import { HttpError } from '../utils/httpError.js';

const DEFAULT_TAX_PERCENT = 10;
const DEFAULT_SHIPPING_CEDIS = 5;
const FREE_SHIPPING_FROM_PESEWAS = 5000;
const MAX_TOTAL_PESEWAS = 2_000_000_000;

// "25.5" -> 2550, using text so no decimal arithmetic is involved.
export const toPesewas = (amount) => {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(amount));
  if (!match) throw new Error('Invalid stored price');
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
};

const chooseOption = (label, chosen, available, title) => {
  if (available.length === 0) return null;
  const match = available.find((option) => String(option).toLowerCase() === String(chosen ?? '').toLowerCase());
  if (match === undefined) throw new HttpError(400, `Choose an available ${label} for ${title}`);
  return match;
};

export const priceOrder = async (items) => {
  const products = new Map((await Product.findByIds([...new Set(items.map((item) => item.productId))]))
    .map((product) => [product.id, product]));

  let subtotalPesewas = 0;
  const lines = items.map((item) => {
    const product = products.get(item.productId);
    if (!product) throw new HttpError(400, 'A product in your cart is no longer available');
    const unitPesewas = toPesewas(product.price);
    if (unitPesewas <= 0) throw new HttpError(400, `${product.title} cannot be ordered right now`);
    subtotalPesewas += unitPesewas * item.quantity;
    return {
      product: product.id,
      name: product.title,
      image: product.img,
      qty: item.quantity,
      price: unitPesewas / 100,
      unitPesewas,
      selectedSize: chooseOption('size', item.size, product.sizes, product.title),
      selectedColor: chooseOption('colour', item.color, product.colors, product.title),
    };
  });

  const settings = await Setting.getAll();
  const taxPercent = settings.tax_rate ?? DEFAULT_TAX_PERCENT;
  const taxPesewas = Math.round((subtotalPesewas * Math.round(taxPercent * 100)) / 10000);
  const shippingPesewas = subtotalPesewas >= FREE_SHIPPING_FROM_PESEWAS
    ? 0
    : Math.round((settings.shipping_cost ?? DEFAULT_SHIPPING_CEDIS) * 100);
  const totalPesewas = subtotalPesewas + taxPesewas + shippingPesewas;
  if (!Number.isSafeInteger(totalPesewas) || totalPesewas > MAX_TOTAL_PESEWAS) {
    throw new HttpError(400, 'This order is too large to place online. Please contact us.');
  }
  return {
    items: lines, subtotalPesewas, taxPesewas, shippingPesewas, totalPesewas, currency: 'GHS',
    taxPercent, freeShippingFromPesewas: FREE_SHIPPING_FROM_PESEWAS,
  };
};
