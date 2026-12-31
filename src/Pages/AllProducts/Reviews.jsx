import { ErrorState, Loading } from '../../components/ui/States';
import { Stars } from '../../components/ui/Stars';
import { errorMessage } from '../../errorMessage';
import { showDate } from '../../orderStatus';
import { useGetProductReviewsQuery } from '../../slices/productsApiSlice';

// Shown only when there is a review. Each one belongs to an order that was paid and delivered.
export default function Reviews({ product }) {
  const { data: reviews, error, refetch } = useGetProductReviewsQuery(product.id);
  return (
    <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-40 pt-14">
      <div className="text-center">
        <h2 id="reviews-title" className="text-2xl sm:text-3xl">What customers say</h2>
        <p className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1"><Stars value={product.reviewAverage} size={20} /><span><strong>{Number(product.reviewAverage).toFixed(1)}</strong> <span className="text-muted">from {product.reviewCount} {product.reviewCount === 1 ? 'customer' : 'customers'} who bought this cloth</span></span></p>
      </div>
      <div className="mt-8">
        {reviews ? (
          <ul className="flex flex-wrap justify-center gap-4 sm:gap-6">
            {reviews.map(({ id, name, rating, text, created_at: date }) => (
              <li key={id} className="panel w-full p-5 shadow-sm md:w-[calc((100%-1.5rem)/2)]">
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gold/25 text-lg font-bold text-accent">{[...name][0]}</span>
                  <div className="min-w-0"><p className="font-semibold">{name}</p><p className="text-sm text-muted">{showDate(date)}</p></div>
                  <span className="ml-auto"><Stars value={rating} /></span>
                </div>
                {text && <p className="mt-4 whitespace-pre-line">{text}</p>}
              </li>
            ))}
          </ul>
        ) : error ? <ErrorState title="The reviews did not load" message={errorMessage(error)} onRetry={refetch} /> : <Loading label="Loading reviews" />}
      </div>
    </section>
  );
}
