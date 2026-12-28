import { useEffect, useId, useRef } from 'react';
import { FaTimes } from 'react-icons/fa';

// The browser's own dialog: it keeps the keyboard inside, and closes on Escape.
// form: a click outside does not close it, so nothing typed is lost by accident.
// side: a panel on the right. wide: more room for forms and photos.
export default function Dialog({ title, onClose, children, side = false, wide = false, form = false }) {
  const ref = useRef(null);
  const pressedOutside = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    const before = document.activeElement;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      dialog.close();
      // React has already taken the dialog off the page, so the browser cannot give focus back itself.
      before?.focus?.();
    };
  }, []);

  const place = side
    ? 'ml-auto mr-0 my-0 h-dvh max-h-none w-full max-w-md'
    : `m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] rounded-lg ${wide ? 'max-w-3xl' : 'max-w-md'}`;
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        if (event.target !== ref.current) return;
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => { pressedOutside.current = event.target === ref.current; }}
      onClick={(event) => !form && pressedOutside.current && event.target === ref.current && onClose()}
      className={`bg-page text-ink shadow-xl backdrop:bg-coal/70 ${place}`}
    >
      <div className={`flex flex-col ${side ? 'h-full' : 'max-h-[92dvh]'}`}>
        <div className="flex items-center justify-between gap-3 border-b px-4 py-2">
          <h2 id={titleId} className="min-w-0 text-2xl">{title}</h2>
          <button type="button" onClick={onClose} className="icon-btn shrink-0" aria-label="Close"><FaTimes /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </dialog>
  );
}

export const ConfirmDialog = ({ title, children, confirmLabel, busy = false, onConfirm, onClose }) => (
  <Dialog title={title} onClose={onClose}>
    <div className="text-muted">{children}</div>
    <div className="mt-5 flex flex-wrap justify-end gap-3">
      <button type="button" onClick={onClose} className="btn btn-outline">Cancel</button>
      <button type="button" onClick={onConfirm} disabled={busy} className="btn btn-danger">{busy ? 'Working…' : confirmLabel}</button>
    </div>
  </Dialog>
);
