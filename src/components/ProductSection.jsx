import { Link } from 'react-router-dom';
import { FaFire } from 'react-icons/fa';
import { BRAND } from '../brand';
import { errorMessage } from '../errorMessage';
import ProductCard, { GRID } from './ProductCard';
import { OutLink } from './ui/ContactLinks';
import { EmptyState, ErrorState, ProductGridLoading } from './ui/States';

// Centred rows, so a shop with only a few cloths still looks balanced.
const ROW = 'flex flex-wrap justify-center gap-3 sm:gap-6';
const FIVE = 'w-[calc(50%-0.375rem)] sm:w-[calc((100%-3rem)/3)] lg:w-[calc((100%-6rem)/5)]';
const THREE = 'w-[calc(50%-0.375rem)] sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]';

// A centred heading and a row of kente with its loading, empty and error states.
// featured: larger cards on a soft grey background.
export default function ProductSection({ label, title, text, query, page, featured = false }) {
  const { data: products, isLoading, error, refetch } = query;
  const Heading = page ? 'h1' : 'h2';
  return (
    <section className={featured ? 'bg-linear-to-br from-soft to-soft-2' : ''}>
      <div className="container py-14 sm:py-16">
        <div className={`mx-auto max-w-3xl text-center ${featured ? 'mb-12' : 'mb-10'}`}>
          <p className={`inline-flex items-center gap-2 text-sm font-medium text-accent ${featured ? 'mb-4 rounded-full bg-gold/15 px-4 py-2' : 'mb-1'}`}><FaFire aria-hidden="true" className="text-orange-600 dark:text-orange-400" />{label}</p>
          <Heading className={featured ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'}>{title}</Heading>
          <p className={`text-muted ${featured ? 'mt-4 sm:text-lg' : 'mt-2'}`}>{text}</p>
        </div>
        {isLoading ? <ProductGridLoading className={GRID} />
          : error ? <ErrorState title="The kente did not load" message={errorMessage(error)} onRetry={refetch} />
            : products.length === 0 ? (
              <EmptyState
                picture
                title="New kente is on the way"
                action={<><OutLink href={BRAND.whatsappLink} className="btn btn-primary">Ask on WhatsApp</OutLink>{page && <Link to="/products" className="btn btn-outline">See all products</Link>}</>}
              >
                Nothing is listed here yet. Tell us what you are looking for.
              </EmptyState>
            ) : (
              <>
                <ul className={ROW}>
                  {products.map((product, index) => <li key={product.id} className={featured ? THREE : FIVE}><ProductCard product={product} eager={page && index < 2} /></li>)}
                </ul>
                {!page && !featured && <p className="mt-12 text-center"><Link to="/products" className="btn btn-primary px-8">View all products</Link></p>}
              </>
            )}
      </div>
    </section>
  );
}
