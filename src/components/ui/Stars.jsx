import { useId } from 'react';
import { FaStar } from 'react-icons/fa';

const WORDS = ['', 'Poor', 'Not great', 'Okay', 'Good', 'Excellent'];

// The part of the last star shows the exact average.
export const Stars = ({ value, size = 16 }) => (
  <span role="img" aria-label={`${Number(value).toFixed(1)} out of 5 stars`} className="relative inline-flex shrink-0">
    <span aria-hidden="true" className="flex gap-0.5 text-line">{[1, 2, 3, 4, 5].map((star) => <FaStar key={star} size={size} />)}</span>
    <span aria-hidden="true" className="absolute inset-0 flex gap-0.5 overflow-hidden text-amber" style={{ width: `${(value / 5) * 100}%` }}>{[1, 2, 3, 4, 5].map((star) => <FaStar key={star} size={size} className="shrink-0" />)}</span>
  </span>
);

export const StarChoice = ({ value, onChange, error }) => {
  const name = useId();
  return (
    <fieldset aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="mb-1 font-semibold">Your stars</legend>
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) => (
          <label key={star} className="cursor-pointer">
            <input type="radio" name={name} value={star} checked={value === star} onChange={() => onChange(star)} className="peer sr-only" />
            <span className={`flex size-11 items-center justify-center rounded-md peer-focus-visible:outline-3 peer-focus-visible:outline-link ${star <= value ? 'text-amber' : 'text-control'}`}><FaStar size={26} aria-hidden="true" /></span>
            <span className="sr-only">{star} {star === 1 ? 'star' : 'stars'}, {WORDS[star]}</span>
          </label>
        ))}
        <span aria-hidden="true" className="ml-2 text-muted">{WORDS[value]}</span>
      </div>
      {error && <p id={`${name}-error`} role="alert" className="text-sm font-semibold text-danger">{error}</p>}
    </fieldset>
  );
};
