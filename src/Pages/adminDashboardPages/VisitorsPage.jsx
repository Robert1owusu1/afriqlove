import { useState } from 'react';
import { AdminTitle } from '../../components/admin/AdminList';
import { EmptyState, ErrorState, Loading } from '../../components/ui/States';
import { errorMessage } from '../../errorMessage';
import { useGetVisitsQuery } from '../../slices/adminApiSlice';
import { niceTop, toBars } from '../../visitStats';
import { Numbers } from './SalesPage';

const RANGES = [[7, 'Last 7 days'], [30, 'Last 30 days'], [91, 'Last 3 months']];
const STEPS = { visit: 'Opened the shop', product: 'Looked at a cloth', cart: 'Added to cart', checkout: 'Went to checkout', paid: 'Paid' };
const SOURCES = { direct: 'Direct or unknown', whatsapp: 'WhatsApp', instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', google: 'Google', other: 'Other websites' };
const count = (value) => value.toLocaleString('en-GB');
const visitsWord = (value) => `${count(value)} ${value === 1 ? 'visit' : 'visits'}`;

const Columns = ({ bars, weekly }) => {
  const [active, setActive] = useState(null);
  const top = niceTop(Math.max(...bars.map((bar) => bar.visits)));
  const shown = active === null ? null : bars[active];
  const move = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive(Math.min(bars.length - 1, Math.max(0, (active ?? (step > 0 ? -1 : bars.length)) + step)));
  };
  const centre = active === null ? 0 : ((active + 0.5) / bars.length) * 100;
  return (
    <figure>
      <div className="flex gap-3">
        <div aria-hidden="true" className="relative h-56 w-9 shrink-0 text-right text-xs tabular-nums text-muted">
          {[1, 0.5, 0].map((part) => <span key={part} className="absolute right-0 translate-y-1/2" style={{ bottom: `${part * 100}%` }}>{count(top * part)}</span>)}
        </div>
        <div role="group" tabIndex={0} aria-label={`Visits ${weekly ? 'by week' : 'by day'}. Use the left and right arrow keys, or open the table below.`} onKeyDown={move} onFocus={() => setActive((before) => before ?? bars.length - 1)} onBlur={() => setActive(null)} onPointerLeave={() => setActive(null)} className="relative h-56 min-w-0 flex-1 rounded-sm">
          {[0, 50, 100].map((height) => <span key={height} aria-hidden="true" className="absolute inset-x-0 h-px bg-line" style={{ bottom: `${height}%` }} />)}
          <div className="absolute inset-0 flex">
            {bars.map((bar, index) => (
              <div key={bar.name} onPointerEnter={() => setActive(index)} onPointerDown={() => setActive(index)} className="flex h-full flex-1 items-end justify-center px-px">
                <span className={`w-full max-w-6 rounded-t-[4px] bg-link transition-opacity ${active !== null && active !== index ? 'opacity-55' : ''}`} style={{ height: `${(bar.visits / top) * 100}%` }} />
              </div>
            ))}
          </div>
          <div role="status" className={`panel pointer-events-none absolute bottom-full z-10 mb-1 whitespace-nowrap px-3 py-2 text-sm shadow-lg ${shown ? '' : 'invisible'}`} style={centre > 60 ? { right: `${100 - centre}%` } : { left: `${centre}%` }}>
            {shown && <><strong className="block text-base">{visitsWord(shown.visits)}</strong><span className="text-muted">{shown.name}</span></>}
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="ml-12 mt-2 flex justify-between text-xs text-muted">
        {[0, Math.floor((bars.length - 1) / 2), bars.length - 1].map((index) => <span key={index}>{bars[index].short ?? bars[index].name}</span>)}
      </div>
      <details className="mt-3">
        <summary className="text-link inline-flex min-h-11 items-center">See the numbers</summary>
        <table className="w-full max-w-sm text-left">
          <thead><tr className="border-b-2"><th scope="col" className="py-2">{weekly ? 'Week' : 'Day'}</th><th scope="col" className="py-2 text-right">Visits</th></tr></thead>
          <tbody>{bars.map((bar) => <tr key={bar.name} className="border-b"><th scope="row" className="py-1.5 font-normal">{bar.name}</th><td className="py-1.5 text-right tabular-nums">{count(bar.visits)}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
};

// Every bar has its name and number beside it, so it reads as a table too.
const Rows = ({ rows, heading }) => {
  const highest = Math.max(...rows.map((row) => row.visits), 1);
  return (
    <table className="mt-4 w-full">
      <thead className="sr-only"><tr><th scope="col">{heading}</th><th scope="col">Bar</th><th scope="col">Visits</th></tr></thead>
      <tbody>
        {rows.map(({ name, visits }) => (
          <tr key={name}>
            <th scope="row" className="w-36 py-1.5 pr-3 text-left font-normal sm:w-40">{name}</th>
            <td aria-hidden="true" className="border-l border-control py-1.5"><div className="h-5 rounded-r-[4px] bg-link" style={{ width: `${(visits / highest) * 100}%` }} /></td>
            <td className="w-16 py-1.5 pl-3 text-right font-semibold tabular-nums">{count(visits)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

const Report = ({ report }) => {
  const steps = Object.fromEntries(report.steps.map(({ step, visits }) => [step, visits]));
  const weekly = report.days.length > 31;
  if (steps.visit === 0) return <EmptyState title="No visits counted yet">Your own visits are not counted while you are signed in as admin.</EmptyState>;
  return (
    <>
      <Numbers items={[['Visits', count(steps.visit)], ['Looked at a cloth', count(steps.product)], ['Added to cart', count(steps.cart)], ['Paid', count(steps.paid)]]} />
      <section className="mt-12">
        <h2 className="mb-14 text-2xl">Visits {weekly ? 'by week' : 'by day'}</h2>
        <Columns key={report.days.length} bars={toBars(report.days)} weekly={weekly} />
      </section>
      <div className="mt-12 grid gap-12 xl:grid-cols-2">
        <section>
          <h2 className="text-2xl">How far people get</h2>
          <p className="mt-1 text-muted">A big drop shows where shoppers give up.</p>
          <Rows heading="Step" rows={report.steps.map(({ step, visits }) => ({ name: STEPS[step], visits }))} />
        </section>
        <section>
          <h2 className="text-2xl">Where they come from</h2>
          <p className="mt-1 text-muted">Add <strong className="break-all">?from=instagram</strong> or <strong className="break-all">?from=tiktok</strong> to the link in your profile to count it surely.</p>
          <Rows heading="Source" rows={report.sources.map(({ source, visits }) => ({ name: SOURCES[source] ?? 'Direct or unknown', visits }))} />
        </section>
      </div>
      <section className="mt-12">
        <h2 className="text-2xl">Most viewed cloth</h2>
        {report.products.length === 0 ? <p className="mt-3 text-muted">Nobody has opened a cloth yet.</p> : (
          <table className="mt-4 w-full text-left">
            <thead><tr className="border-b-2"><th scope="col" className="py-3">Cloth</th><th scope="col" className="py-3 pl-3 text-right">Views</th><th scope="col" className="py-3 pl-3 text-right">Added to cart</th></tr></thead>
            <tbody>{report.products.map(({ productId, title, views, carts }) => <tr key={productId} className="border-b"><th scope="row" className="py-3 font-normal">{title}</th><td className="py-3 pl-3 text-right tabular-nums">{count(views)}</td><td className="py-3 pl-3 text-right tabular-nums">{count(carts)}</td></tr>)}</tbody>
          </table>
        )}
      </section>
    </>
  );
};

export default function VisitorsPage() {
  const [days, setDays] = useState(30);
  const { data, isLoading, isFetching, error, refetch } = useGetVisitsQuery(days, { refetchOnMountOrArgChange: true });
  return (
    <>
      <AdminTitle title="Visitors" />
      <fieldset className="mb-8 flex flex-wrap gap-2">
        <legend className="sr-only">Period</legend>
        {RANGES.map(([value, name]) => (
          <label key={value} className="cursor-pointer">
            <input type="radio" name="period" checked={days === value} onChange={() => setDays(value)} className="peer sr-only" />
            <span className="inline-flex min-h-11 items-center rounded-full border border-control bg-surface px-4 text-sm peer-checked:border-strong peer-checked:bg-strong peer-checked:font-semibold peer-checked:text-cream peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-link">{name}</span>
          </label>
        ))}
      </fieldset>
      {data ? <div className={`transition-opacity ${isFetching ? 'opacity-50' : ''}`}><Report report={data} /></div>
        : isLoading ? <Loading /> : <ErrorState title="The numbers did not load" message={errorMessage(error)} onRetry={refetch} />}
    </>
  );
}
