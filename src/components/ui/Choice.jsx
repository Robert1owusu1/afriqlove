import { useId } from 'react';

// One question with a few written answers, such as size or colour.
export default function Choice({ label, options, value, onChange, error }) {
  const name = useId();
  if (options.length === 0) return null;
  return (
    <fieldset aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="mb-1.5 font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option} className="cursor-pointer">
            <input type="radio" name={name} value={option} checked={value === option} onChange={() => onChange(option)} className="peer sr-only" />
            <span className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-control bg-surface px-4 peer-checked:border-strong peer-checked:bg-strong peer-checked:font-semibold peer-checked:text-cream peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-link">{option}</span>
          </label>
        ))}
      </div>
      {error && <p id={`${name}-error`} role="alert" className="mt-1.5 text-sm font-semibold text-danger">{error}</p>}
    </fieldset>
  );
}
