import { Link, useLocation, useParams } from 'react-router-dom';
import OrderCard from '../../components/OrderCard';
import { EmptyState, ErrorState, Loading } from '../../components/ui/States';
import { errorMessage } from '../../errorMessage';
import usePageTitle from '../../hooks/usePageTitle';
import usePayment from '../../hooks/usePayment';
import { useGetOrderByIdQuery } from '../../slices/ordersApiSlice';

// A guest's order. The token comes after # in the address, so it is never sent to a server by the browser itself.
export default function OrderPage() {
  usePageTitle('Your order');
  const { id } = useParams();
  const token = useLocation().hash.slice(1);
  const { data: order, isLoading, error, refetch } = useGetOrderByIdQuery({ orderId: id, token }, { refetchOnMountOrArgChange: true });
  const { pay, paying } = usePayment();
  return (
    <div className="bg-soft"><div className="container max-w-3xl py-10 sm:py-12">
      <h1 className="text-center text-3xl sm:text-4xl">Your order</h1>
      <div className="mt-8">
        {order ? <OrderCard order={order} token={token} pay={pay} paying={paying} open />
          : isLoading ? <Loading label="Loading your order" />
            : [400, 401, 404].includes(error?.status) ? (
              <EmptyState picture title="We could not open this order" action={<Link to="/track" className="btn btn-primary">Find my order</Link>}>The link may be incomplete. You can find the order with its number and your email.</EmptyState>
            ) : <ErrorState title="Your order did not load" message={errorMessage(error)} onRetry={refetch} />}
      </div>
    </div></div>
  );
}
