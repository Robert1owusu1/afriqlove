import { FaMinus, FaPlus } from 'react-icons/fa';
import { MAX_QUANTITY } from '../../cart';

export default function Quantity({ value, onChange, name, max = MAX_QUANTITY }) {
  return (
    <div role="group" aria-label={`Quantity of ${name}`} className="inline-flex items-center rounded-md border border-control bg-surface">
      <button type="button" className="icon-btn" disabled={value <= 1} onClick={() => onChange(value - 1)} aria-label="One less"><FaMinus size={12} /></button>
      <span className="min-w-8 text-center font-semibold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" className="icon-btn" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label="One more"><FaPlus size={12} /></button>
    </div>
  );
}
