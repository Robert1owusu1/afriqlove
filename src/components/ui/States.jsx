import noPhoto from '../../assets/kente/no-photo.webp';

export const Loading = ({ label = 'Loading' }) => (
  <div role="status" className="flex flex-col items-center gap-4 py-16 text-muted">
    <span className="size-9 animate-spin rounded-full border-4 border-line border-t-link" aria-hidden="true" />
    <span>{label}…</span>
  </div>
);

export const ProductGridLoading = ({ count = 4, className }) => (
  <div role="status" className={className}>
    <span className="sr-only">Loading kente…</span>
    {Array.from({ length: count }, (_, index) => (
      <div key={index} aria-hidden="true" className="animate-pulse">
        <div className="aspect-[4/5] rounded-md bg-sunk" />
        <div className="mt-3 h-4 w-4/5 rounded-sm bg-sunk" />
        <div className="mt-2 h-4 w-2/5 rounded-sm bg-sunk" />
      </div>
    ))}
  </div>
);

export const ErrorState = ({ title = 'This did not load', message, onRetry }) => (
  <div role="alert" className="panel mx-auto max-w-lg p-6 text-center">
    <p className="text-lg font-semibold">{title}</p>
    <p className="mt-1 text-muted">{message}</p>
    {onRetry && <button type="button" onClick={onRetry} className="btn btn-primary mt-4">Try again</button>}
  </div>
);

export const EmptyState = ({ title, children, action, picture = false }) => (
  <div className="mx-auto max-w-lg py-8 text-center">
    {picture && <img src={noPhoto} alt="" width="500" height="500" className="mx-auto mb-5 size-40 rounded-md object-cover" />}
    <p className="font-display text-2xl">{title}</p>
    {children && <div className="mt-2 text-muted">{children}</div>}
    {action && <div className="mt-5 flex flex-wrap justify-center gap-3">{action}</div>}
  </div>
);
