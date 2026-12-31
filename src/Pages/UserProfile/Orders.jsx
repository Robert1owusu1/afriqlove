import { Link } from 'react-router-dom';
import OrderCard from '../../components/OrderCard';
import { EmptyState, ErrorState, Loading } from '../../components/ui/States';
import { errorMessage } from '../../errorMessage';
import usePayment from '../../hooks/usePayment';
import { useGetMyOrdersQuery } from '../../slices/ordersApiSlice';

export default function Orders({ limit }) {
  const { data: orders, isLoading, error, refetch } = useGetMyOrdersQuery();
  const { pay, paying } = usePayment();
  if (isLoading) return <Loading label="Loading your orders" />;
  if (error) return <ErrorState title="Your orders did not load" message={errorMessage(error)} onRetry={refetch} />;
  if (orders.length === 0) return <EmptyState picture title="No orders yet" action={<Link to="/products" className="btn btn-primary">Shop kente</Link>}>When you order, you can follow it here.</EmptyState>;
  return <ul className="space-y-4">{orders.slice(0, limit).map((order) => <li key={order.id}><OrderCard order={order} pay={pay} paying={paying} /></li>)}</ul>;
}
