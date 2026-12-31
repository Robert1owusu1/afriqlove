import { Link } from 'react-router-dom';
import { FaCheck } from 'react-icons/fa';
import { errorMessage } from '../../errorMessage';
import { useGetSetupQuery, useTestSetupMutation } from '../../slices/adminApiSlice';

// Really saves a photo or sends an email, so "ready" is not only a filled-in setting.
const Try = ({ what, children }) => {
  const [run, { isLoading, data, error }] = useTestSetupMutation();
  return (
    <>
      <button type="button" onClick={() => run(what)} disabled={isLoading} className="btn btn-outline mt-3">{isLoading ? 'Testing…' : children}</button>
      <p role="status" className={`text-sm font-semibold ${data || error ? 'mt-2' : ''} ${error ? 'text-danger' : ''}`}>{error ? errorMessage(error, 'The test did not work. Please try again.') : data?.message}</p>
    </>
  );
};

const Names = ({ children }) => <ul className="mt-2 flex flex-wrap gap-2">{children.map((name) => <li key={name}><code className="break-all rounded-sm bg-sunk px-2 py-1 text-sm">{name}</code></li>)}</ul>;
const Go = ({ to, children }) => <Link to={`/admin?section=${to}`} className="text-link inline-flex min-h-11 items-center">{children}</Link>;

const stepsOf = (shop) => [
  {
    name: 'Photo storage', done: shop.photos, after: <Try what="photos">Test photo storage</Try>,
    help: (
      <>
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>In Cloudflare, open R2 Object Storage and create a bucket named afriqlove-photos. Keep it private.</li>
          <li>Under Manage API tokens, create a token with Object Read &amp; Write for that bucket.</li>
          <li>In Render, open your server, then Environment, and add these four together. The endpoint is the S3 address without the bucket name.</li>
        </ol>
        <Names>{['R2_ENDPOINT', 'R2_BUCKET', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY']}</Names>
        <p className="mt-2">Until then, photos cannot be added.</p>
      </>
    ),
  },
  {
    name: 'Payments', done: shop.payments === 'live',
    help: (
      <>
        <p>{shop.payments === 'test' ? 'Paystack is in test mode, so no real money is taken. When you are ready to sell, replace the test key in Render with your live secret key.' : 'Customers cannot pay yet. In Render, add your secret key from Paystack.'}</p>
        <Names>{['PAYSTACK_SECRET_KEY']}</Names>
      </>
    ),
  },
  {
    name: 'Emails', done: shop.email && Boolean(shop.shopEmail), after: shop.email && <Try what="email">Send me a test email</Try>,
    help: shop.email ? <p>Add your shop email in Settings, so you hear about new orders. <Go to="settings">Open settings</Go></p> : (
      <>
        <p>Customers get no receipts yet. In Render, add these three. With Gmail, the password is an app password from your Google account, not your normal one.</p>
        <Names>{['EMAIL_USER', 'EMAIL_PASSWORD', 'EMAIL_FROM']}</Names>
      </>
    ),
  },
  { name: 'Delivery fees and tax', done: shop.delivery, help: <p>Check what you charge, then save. Tax is now {shop.taxRate}%, added on top of the price. <Go to="settings">Open settings</Go></p> },
  {
    name: 'Products', done: shop.products > 0 && shop.productsWithoutPhoto === 0,
    help: <p>{shop.products === 0 ? 'Add your first kente. You need the photo storage first.' : `${shop.productsWithoutPhoto} of your ${shop.products} products ${shop.productsWithoutPhoto === 1 ? 'has' : 'have'} no photo.`} <Go to="products">Open products</Go></p>,
  },
  { name: 'A first paid order', done: shop.paidOrder, help: <p>Buy something small yourself, to see the payment, the email and the order arrive.</p> },
];

const Step = ({ number, step, open }) => (
  <li className="flex gap-3 border-t py-4 first:border-t-0">
    <span aria-hidden="true" className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${step.done ? 'bg-amber text-gray-900' : 'border-2 border-control'}`}>{step.done ? <FaCheck /> : number}</span>
    <div className="min-w-0 flex-1">
      {step.done ? <p className="pt-1 font-semibold">{step.name}<span className="ml-2 font-normal text-muted">Ready</span></p> : (
        <details open={open}>
          <summary className="cursor-pointer pt-1 font-semibold">{step.name}</summary>
          <div className="mt-2 max-w-prose">{step.help}</div>
        </details>
      )}
      {step.after && (step.done || step.name === 'Emails') && step.after}
    </div>
  </li>
);

export default function SetupList({ hideWhenDone = false }) {
  const { data } = useGetSetupQuery(undefined, { refetchOnMountOrArgChange: true });
  if (!data) return null;
  const steps = stepsOf(data);
  const done = steps.filter((step) => step.done).length;
  if (hideWhenDone && done === steps.length) return null;
  const next = steps.findIndex((step) => !step.done);
  return (
    <section className="panel mb-10 max-w-3xl p-5 sm:p-6" aria-labelledby="setup-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="setup-title" className="text-xl">Get your shop ready</h2>
        <p className="text-muted">{done} of {steps.length} ready</p>
      </div>
      <div aria-hidden="true" className="mb-2 mt-3 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-amber" style={{ width: `${(done / steps.length) * 100}%` }} /></div>
      <ol>{steps.map((step, index) => <Step key={step.name} number={index + 1} step={step} open={hideWhenDone && index === next} />)}</ol>
    </section>
  );
}
