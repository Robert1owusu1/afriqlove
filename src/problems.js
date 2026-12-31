// Tells the shop when a page breaks. The server removes private details and sends the email.
const reported = new Set();

export const reportProblem = (message, place = window.location.pathname) => {
  // Without a connection it is not the shop's fault, and it could not be sent anyway.
  if (!navigator.onLine || reported.has(message) || reported.size >= 5) return;
  reported.add(message);
  fetch('/api/report/problem', {
    method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message: String(message).slice(0, 1000), place: String(place).slice(0, 300) }),
  }).catch(() => {});
};

export const watchForProblems = () => {
  // Browser extensions break too. Only errors from the shop's own files count.
  const ours = (text) => String(text ?? '').includes(window.location.origin);
  window.addEventListener('error', ({ error, message, filename }) => {
    if (ours(filename)) reportProblem(error ? `${error.name}: ${error.message}` : message);
  });
  window.addEventListener('unhandledrejection', ({ reason }) => {
    if (reason instanceof Error && ours(reason.stack)) reportProblem(`${reason.name}: ${reason.message}`);
  });
};
