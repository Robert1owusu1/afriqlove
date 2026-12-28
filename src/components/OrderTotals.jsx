import { cedis } from '../money';

// Every amount comes from the server. quote is the answer from /api/orders/quote.
export default function OrderTotals({ quote }) {
  const rows = [
    ['Cloth', quote.subtotal],
    ['Delivery', quote.shipping],
    ...(Number(quote.tax) > 0 ? [[`Tax (${quote.taxPercent}%)`, quote.tax]] : []),
  ];
  return (
    <dl className="space-y-2">
      {rows.map(([name, amount]) => (
        <div key={name} className="flex justify-between gap-4"><dt className="text-muted">{name}</dt><dd className="tabular-nums">{name === 'Delivery' && Number(amount) === 0 ? 'Free' : cedis(amount)}</dd></div>
      ))}
      <div className="flex justify-between gap-4 border-t pt-3 text-xl font-bold"><dt>Total</dt><dd className="tabular-nums">{cedis(quote.total)}</dd></div>
    </dl>
  );
}
