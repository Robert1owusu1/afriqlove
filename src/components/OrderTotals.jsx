import { cedis } from '../money';

// Every amount comes from the server. quote is the answer from /api/orders/quote.
export default function OrderTotals({ quote }) {
  const unknown = quote.shipping === null;
  const rows = [
    ['Cloth', cedis(quote.subtotal)],
    ...(Number(quote.discount) > 0 ? [[`Discount ${quote.discountCode}`, `− ${cedis(quote.discount)}`]] : []),
    ['Delivery', unknown ? 'Choose your region' : Number(quote.shipping) === 0 ? 'Free' : cedis(quote.shipping)],
    ...(Number(quote.tax) > 0 ? [[`Tax (${quote.taxPercent}%)`, cedis(quote.tax)]] : []),
  ];
  return (
    <dl className="space-y-2">
      {rows.map(([name, amount]) => (
        <div key={name} className="flex justify-between gap-4"><dt className="min-w-0 text-muted">{name}</dt><dd className="whitespace-nowrap tabular-nums">{amount}</dd></div>
      ))}
      <div className="flex justify-between gap-4 border-t pt-3 text-xl font-bold"><dt>{unknown ? 'Total before delivery' : 'Total'}</dt><dd className="whitespace-nowrap tabular-nums">{cedis(quote.total)}</dd></div>
    </dl>
  );
}
