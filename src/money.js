import { BRAND } from './brand.js';

const format = new Intl.NumberFormat('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// The database sends prices as text such as "850.00".
export const cedis = (amount) => {
  const value = Number(amount);
  return amount === null || amount === undefined || amount === '' || !Number.isFinite(value)
    ? '' : `${BRAND.currency} ${format.format(value)}`;
};
