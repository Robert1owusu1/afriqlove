// The only place that decides what an order costs. All sums are whole pesewas.
import Discount from '../models/discountModel.js';
import Product from '../models/productModel.js';
import Setting from '../models/settingModel.js';
import { HttpError } from '../utils/httpError.js';
import { notEnough, quantities } from './stock.js';

const DEFAULT_TAX_PERCENT = 10;
const DEFAULT_SHIPPING_CEDIS = 5;
// Used until the shop saves its own delivery fees.
export const DEFAULT_FREE_FROM_CEDIS = 50;
const MAX_TOTAL_PESEWAS = 2_000_000_000;
// A discount never makes the cloth free: Paystack cannot take a payment of nothing.
const LEAST_PAID_PESEWAS = 100;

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

// { discount } or { problem }, where problem is a sentence for the customer.
const checkDiscount = async (code, subtotalPesewas) => {
  if (!code) return {};
  const found = await Discount.findByCode(code);
  if (!found || !found.active) return { problem: `${code} is not a code we know. Check the spelling.` };
  if (found.early) return { problem: `${code} cannot be used yet.` };
  if (found.late) return { problem: `${code} has ended.` };
  if (found.maxUses !== null && found.uses >= found.maxUses) return { problem: `${code} has been used up.` };
  const least = toPesewas(found.minSpend);
  if (subtotalPesewas < least) return { problem: `${code} works from GH₵ ${(least / 100).toFixed(2)} of cloth.` };
  const amount = found.kind === 'percent' ? Math.round((subtotalPesewas * toPesewas(found.value)) / 10000) : toPesewas(found.value);
  return { discount: { code: found.code, pesewas: Math.max(0, Math.min(amount, subtotalPesewas - LEAST_PAID_PESEWAS)) } };
};

// NULL means the fee depends on a region we do not know yet.
const deliveryFee = (settings, region, paidForCloth) => {
  const { freeFrom = DEFAULT_FREE_FROM_CEDIS, regions = {} } = settings.delivery_fees ?? {};
  if (freeFrom !== null && paidForCloth >= Math.round(freeFrom * 100)) return 0;
  const usual = settings.shipping_cost ?? DEFAULT_SHIPPING_CEDIS;
  if (!region && Object.values(regions).some((fee) => fee !== usual)) return null;
  return Math.round((regions[region] ?? usual) * 100);
};

export const priceOrder = async (items, { region, discountCode } = {}) => {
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
  for (const [id, quantity] of quantities(items)) {
    const product = products.get(id);
    if (product.stock !== null && product.stock < quantity) throw notEnough(product);
  }

  const settings = await Setting.getAll();
  const { discount, problem } = await checkDiscount(discountCode, subtotalPesewas);
  const paidForCloth = subtotalPesewas - (discount?.pesewas ?? 0);
  const taxPercent = settings.tax_rate ?? DEFAULT_TAX_PERCENT;
  const taxPesewas = Math.round((paidForCloth * Math.round(taxPercent * 100)) / 10000);
  const shippingPesewas = deliveryFee(settings, region, paidForCloth);
  const totalPesewas = paidForCloth + taxPesewas + (shippingPesewas ?? 0);
  if (!Number.isSafeInteger(totalPesewas) || totalPesewas > MAX_TOTAL_PESEWAS) {
    throw new HttpError(400, 'This order is too large to place online. Please contact us.');
  }
  return {
    items: lines, subtotalPesewas, taxPesewas, shippingPesewas, totalPesewas, currency: 'GHS', taxPercent,
    discountPesewas: discount?.pesewas ?? 0, discountCode: discount?.code ?? null, discountProblem: problem ?? null,
  };
};
