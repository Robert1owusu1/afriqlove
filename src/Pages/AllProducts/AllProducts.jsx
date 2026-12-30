import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FaSearch, FaSlidersH, FaTimes } from 'react-icons/fa';
import { BRAND } from '../../brand';
import ProductCard, { GRID } from '../../components/ProductCard';
import { OutLink } from '../../components/ui/ContactLinks';
import Dialog from '../../components/ui/Dialog';
import Field from '../../components/ui/Field';
import { EmptyState, ErrorState, ProductGridLoading } from '../../components/ui/States';
import { errorMessage } from '../../errorMessage';
import usePageTitle from '../../hooks/usePageTitle';
import { FILTERS, filterProducts, optionsOf, SORTS } from '../../shopFilters';
import { useGetProductsQuery } from '../../slices/productsApiSlice';

const PAGE = 24;
const LABELS = { category: 'Category', color: 'Colour', size: 'Size or yards' };

const FilterFields = ({ options, values, set }) => (
  <div className="space-y-5">
    {Object.entries(LABELS).map(([name, label]) => (options[name].length > 0 || values[name] ? (
      <Field key={name} as="select" label={label} value={values[name]} onChange={(event) => set({ [name]: event.target.value })}>
        <option value="">All</option>
        {options[name].map((option) => <option key={option} value={option}>{option}</option>)}
        {values[name] && !options[name].includes(values[name]) && <option value={values[name]}>{values[name]}</option>}
      </Field>
    ) : null))}
    <fieldset>
      <legend className="mb-1.5 font-semibold">Price in {BRAND.currency}</legend>
      <div className="grid grid-cols-2 gap-3">
        {[['min', 'From'], ['max', 'To']].map(([name, label]) => (
          <input key={name} type="number" inputMode="decimal" min="0" aria-label={`Price ${label.toLowerCase()}`} placeholder={label} value={values[name]} onChange={(event) => set({ [name]: event.target.value })} className="field" />
        ))}
      </div>
    </fieldset>
  </div>
);

const ShopSearch = ({ search, onSearch }) => {
  const [text, setText] = useState(search);
  const [shownFor, setShownFor] = useState(search);
  if (search !== shownFor) {
    setShownFor(search);
    setText(search);
  }
  return (
    <form role="search" onSubmit={(event) => { event.preventDefault(); onSearch(text.trim()); }} className="relative flex-1">
      <input type="search" value={text} maxLength={100} onChange={(event) => { setText(event.target.value); if (!event.target.value) onSearch(''); }} placeholder="Search by name or category" aria-label="Search the shop" className="field pr-12" />
      <button type="submit" className="icon-btn absolute right-0 top-0" aria-label="Search"><FaSearch /></button>
    </form>
  );
};

export default function AllProducts() {
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const address = params.toString();
  const [more, setMore] = useState({ address, count: PAGE });
  const count = more.address === address ? more.count : PAGE;

  const values = Object.fromEntries(['search', 'sort', ...FILTERS].map((name) => [name, params.get(name) ?? '']));
  const { search } = values;
  usePageTitle(search ? `Search: ${search}` : 'Shop Kente');
  const { currentData: products, isFetching, error, refetch } = useGetProductsQuery({ search, limit: 500 });

  const set = (changes) => {
    const next = new URLSearchParams(params);
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    setParams(next, { replace: true });
  };
  const options = useMemo(() => optionsOf(products ?? []), [products]);
  const shown = filterProducts(products ?? [], values);
  const active = FILTERS.filter((name) => values[name]);
  const clear = () => set(Object.fromEntries(FILTERS.map((name) => [name, ''])));
  const describe = (name) => ({ min: `From ${BRAND.currency} ${values.min}`, max: `Up to ${BRAND.currency} ${values.max}` })[name] ?? values[name];
  const empty = products?.length === 0 && !search;

  return (
    <div className="container py-8 sm:py-12">
      <h1 className="text-3xl sm:text-4xl">Shop Kente</h1>
      <p className="mt-2 text-muted">Ready-made kente you can order now.</p>

      {error && !products ? <div className="mt-8"><ErrorState title="The kente did not load" message={errorMessage(error)} onRetry={refetch} /></div>
        : empty ? (
          <EmptyState picture title="The shop is being stocked" action={<OutLink href={BRAND.whatsappLink} className="btn btn-primary">Ask on WhatsApp</OutLink>}>
            No kente is listed yet. Tell us what you need and we will help you.
          </EmptyState>
        ) : (
          <div className="mt-6 lg:grid lg:grid-cols-[15rem_1fr] lg:gap-10">
            <aside aria-label="Filters" className="hidden lg:block">
              <h2 className="mb-4 text-xl">Filter</h2>
              <FilterFields options={options} values={values} set={set} />
            </aside>
            <div className="min-w-0">
              <div className="flex flex-wrap gap-3">
                <ShopSearch search={search} onSearch={(value) => set({ search: value })} />
                <div className="flex w-full gap-3 sm:w-auto">
                  <button type="button" onClick={() => setFiltersOpen(true)} className="btn btn-outline flex-1 px-3 lg:hidden"><FaSlidersH aria-hidden="true" />Filter{active.length > 0 && ` (${active.length})`}</button>
                  <select aria-label="Sort by" value={values.sort || 'newest'} onChange={(event) => set({ sort: event.target.value === 'newest' ? '' : event.target.value })} className="field flex-1 sm:w-auto">
                    {Object.entries(SORTS).map(([key, { name }]) => <option key={key} value={key}>{name}</option>)}
                  </select>
                </div>
              </div>

              <div className="my-4 flex min-h-11 flex-wrap items-center gap-2">
                <p role="status" className="mr-2 text-muted">
                  {products ? `${shown.length} ${shown.length === 1 ? 'cloth' : 'cloths'}${search ? ` for “${search}”` : ''}` : 'Loading…'}
                </p>
                {active.map((name) => (
                  <button key={name} type="button" onClick={() => set({ [name]: '' })} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-sunk px-4 text-sm font-semibold" aria-label={`Remove filter ${describe(name)}`}>{describe(name)}<FaTimes size={11} aria-hidden="true" /></button>
                ))}
                {active.length > 1 && <button type="button" onClick={clear} className="text-link min-h-11 px-2">Clear all</button>}
              </div>

              {!products && isFetching ? <ProductGridLoading count={8} className={GRID} />
                : shown.length === 0 ? (
                  <EmptyState
                    picture
                    title="No kente matches"
                    action={<>
                      {active.length > 0 && <button type="button" onClick={clear} className="btn btn-primary">Clear filters</button>}
                      {search && <button type="button" onClick={() => set({ search: '' })} className="btn btn-outline">Clear search</button>}
                      <OutLink href={BRAND.whatsappLink} className="btn btn-outline">Ask on WhatsApp</OutLink>
                    </>}
                  >
                    Try another word or fewer filters.
                  </EmptyState>
                ) : (
                  <>
                    <ul className={`${GRID} lg:grid-cols-3!`}>
                      {shown.slice(0, count).map((product, index) => <li key={product.id}><ProductCard product={product} eager={index < 2} /></li>)}
                    </ul>
                    {shown.length > count && <div className="mt-10 text-center"><button type="button" onClick={() => setMore({ address, count: count + PAGE })} className="btn btn-outline">Show more ({shown.length - count} left)</button></div>}
                  </>
                )}
            </div>
          </div>
        )}

      {filtersOpen && (
        <Dialog title="Filter" onClose={() => setFiltersOpen(false)} side>
          <FilterFields options={options} values={values} set={set} />
          <div className="mt-7 space-y-3">
            <button type="button" onClick={() => setFiltersOpen(false)} className="btn btn-primary w-full">Show {shown.length} {shown.length === 1 ? 'cloth' : 'cloths'}</button>
            {active.length > 0 && <button type="button" onClick={clear} className="btn btn-outline w-full">Clear filters</button>}
          </div>
        </Dialog>
      )}
    </div>
  );
}
