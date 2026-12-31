import { useId, useState } from 'react';
import { FaTag, FaTimes } from 'react-icons/fa';
import { useCart } from '../Context/CartContext';

// Closed until somebody has a code, so nobody leaves to go looking for one.
export default function DiscountField({ quote }) {
  const { code, setCode } = useCart();
  const [text, setText] = useState('');
  const id = useId();
  if (code && !quote?.discountProblem) {
    return (
      <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg bg-good-soft px-3 text-sm">
        <span className="flex min-w-0 items-center gap-2 font-semibold"><FaTag aria-hidden="true" className="shrink-0" /><span className="truncate">{code}</span></span>
        <button type="button" onClick={() => setCode('')} className="icon-btn" aria-label={`Remove code ${code}`}><FaTimes /></button>
      </div>
    );
  }
  const apply = (event) => {
    event.preventDefault();
    if (text.trim()) setCode(text.trim().toUpperCase().slice(0, 40));
  };
  return (
    <details open={Boolean(quote?.discountProblem) || undefined}>
      <summary className="text-link flex min-h-11 items-center">Have a discount code?</summary>
      <form onSubmit={apply} className="flex gap-2">
        <input value={text} onChange={(event) => setText(event.target.value)} maxLength={40} aria-label="Discount code" aria-describedby={quote?.discountProblem ? id : undefined} autoCapitalize="characters" autoComplete="off" spellCheck="false" className="field min-w-0 flex-1 uppercase" />
        <button type="submit" className="btn btn-outline">Use code</button>
      </form>
      {quote?.discountProblem && <p id={id} role="alert" className="mt-1.5 text-sm font-semibold text-danger">{quote.discountProblem}</p>}
    </details>
  );
}
