import { Link } from 'react-router-dom';
import { BRAND } from '../brand';
import { errorMessage } from '../errorMessage';
import ProductCard, { GRID } from './ProductCard';
import { OutLink } from './ui/ContactLinks';
import { EmptyState, ErrorState, ProductGridLoading } from './ui/States';

// A heading and a row of kente with its loading, empty and error states.
export default function ProductSection({ title, text, query, page }) {
  const { data: products, isLoading, error, refetch } = query;
  const Heading = page ? 'h1' : 'h2';
  return (
    <section className="container py-10 sm:py-14">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <Heading className="text-4xl sm:text-5xl">{title}</Heading>
          <p className="mt-2 text-muted">{text}</p>
        </div>
        {!page && <Link to="/products" className="text-link inline-flex min-h-11 items-center">See all kente</Link>}
      </div>
      {isLoading ? <ProductGridLoading className={GRID} />
        : error ? <ErrorState title="The kente did not load" message={errorMessage(error)} onRetry={refetch} />
          : products.length === 0 ? (
            <EmptyState
              picture
              title="New kente is on the way"
              action={<><OutLink href={BRAND.whatsappLink} className="btn btn-primary">Ask on WhatsApp</OutLink>{page && <Link to="/products" className="btn btn-outline">See all kente</Link>}</>}
            >
              Nothing is listed here yet. Tell us what you are looking for.
            </EmptyState>
          ) : (
            <ul className={GRID}>
              {products.map((product, index) => <li key={product.id}><ProductCard product={product} eager={page && index < 2} /></li>)}
            </ul>
          )}
    </section>
  );
}
