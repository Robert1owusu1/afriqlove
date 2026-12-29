import { ORDER_STATUS, PAYMENT_STATUS } from '../../orderStatus';

const GOOD = ['paid', 'delivered'];
const BAD = ['failed', 'cancelled'];

export default function Status({ kind, value }) {
  const name = (kind === 'payment' ? PAYMENT_STATUS : ORDER_STATUS)[value] ?? value;
  const colour = GOOD.includes(value) ? 'bg-good-soft' : BAD.includes(value) ? 'bg-danger-soft' : 'bg-sunk';
  return <span className={`inline-block whitespace-nowrap rounded-sm px-2 py-0.5 text-sm font-semibold ${colour}`}>{name}</span>;
}
