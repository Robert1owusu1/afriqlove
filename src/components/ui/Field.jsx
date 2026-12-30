import { useId, useState } from 'react';
import { FaEye, FaEyeSlash } from 'react-icons/fa';

// A label, its input, a hint and an error, joined up for screen readers.
// Pass as="select" or as="textarea" for the other kinds.
export default function Field({ label, error, hint, as: Tag = 'input', className = '', optional = false, icon: Icon, children, ...props }) {
  const autoId = useId();
  const id = props.id ?? autoId;
  const [shown, setShown] = useState(false);
  const isPassword = props.type === 'password';
  const note = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}{optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      <div className="relative">
        {Icon && <Icon aria-hidden="true" className="pointer-events-none absolute left-4 top-3.5 text-muted" />}
        <Tag
          {...props}
          id={id}
          type={isPassword && shown ? 'text' : props.type}
          aria-invalid={error ? true : undefined}
          aria-describedby={note || undefined}
          className={`field ${isPassword ? 'pr-12' : ''} ${Icon ? 'pl-11' : ''} ${Tag === 'textarea' ? 'min-h-32' : ''}`}
        >
          {children}
        </Tag>
        {isPassword && (
          <button type="button" onClick={() => setShown(!shown)} className="icon-btn absolute right-0 top-0" aria-label={shown ? 'Hide password' : 'Show password'}>
            {shown ? <FaEyeSlash /> : <FaEye />}
          </button>
        )}
      </div>
      {hint && <p id={`${id}-hint`} className="mt-1 text-sm text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1 text-sm font-semibold text-danger">{error}</p>}
    </div>
  );
}
