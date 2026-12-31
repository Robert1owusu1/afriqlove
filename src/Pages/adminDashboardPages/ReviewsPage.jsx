import { toast } from 'react-toastify';
import AdminList, { AdminTitle } from '../../components/admin/AdminList';
import { Stars } from '../../components/ui/Stars';
import { errorMessage } from '../../errorMessage';
import { showDate } from '../../orderStatus';
import { useGetReviewsQuery, useUpdateReviewMutation } from '../../slices/adminApiSlice';

const NAMES = { waiting: 'Waiting for you', published: 'In the shop', hidden: 'Hidden' };
const COLOURS = { waiting: 'bg-gold/25', published: 'bg-good-soft', hidden: 'bg-sunk' };

export default function ReviewsPage() {
  const query = useGetReviewsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [update, { isLoading }] = useUpdateReviewMutation();
  const change = async (id, status) => {
    try {
      await update({ id, status }).unwrap();
      toast.success(status === 'published' ? 'The review is in the shop' : 'The review is hidden');
    } catch (error) {
      toast.error(errorMessage(error, 'The review was not changed. Please try again.'));
    }
  };
  const columns = [
    { name: 'Review', main: true, cell: (review) => (
      <div className="max-w-xl">
        <Stars value={review.rating} />
        <p className="mt-1 whitespace-pre-line">{review.text || <span className="text-muted">No words, only stars.</span>}</p>
        <p className="mt-1 text-sm text-muted">{review.name}, {showDate(review.created_at)}</p>
      </div>
    ) },
    { name: 'Cloth', cell: (review) => <span>{review.product ?? 'No longer in the shop'}</span> },
    { name: 'Shown', cell: (review) => <span className={`whitespace-nowrap rounded-sm px-2 py-0.5 text-sm font-semibold ${COLOURS[review.status]}`}>{NAMES[review.status]}</span> },
    { name: 'Change', cell: (review) => (
      <div className="flex gap-4">
        {review.status !== 'published' && <button type="button" disabled={isLoading} onClick={() => change(review.id, 'published')} className="text-link min-h-11 min-w-11" aria-label={`Publish the review by ${review.name}`}>Publish</button>}
        {review.status !== 'hidden' && <button type="button" disabled={isLoading} onClick={() => change(review.id, 'hidden')} className="text-link min-h-11 min-w-11" aria-label={`Hide the review by ${review.name}`}>Hide</button>}
      </div>
    ) },
  ];
  return (
    <>
      <AdminTitle title="Reviews" count={query.data?.length} />
      <p className="mb-5 max-w-2xl text-muted">Only customers whose cloth was delivered can write one. Publish honest reviews even when they are not perfect: shoppers trust them more.</p>
      <AdminList label="Reviews" query={query} rows={query.data ?? []} columns={columns} empty="No reviews yet" />
    </>
  );
}
