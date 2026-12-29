import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaWhatsapp } from 'react-icons/fa';
import { BRAND, whatsappWith } from '../../brand';
import { OutLink } from '../../components/ui/ContactLinks';
import ProductImage from '../../components/ui/ProductImage';
import { EmptyState, ErrorState, Loading } from '../../components/ui/States';
import Status from '../../components/ui/Status';
import { errorMessage } from '../../errorMessage';
import usePayment, { NOT_RECEIVED } from '../../hooks/usePayment';
import { cedis } from '../../money';
import { showDate } from '../../orderStatus';
import { useGetMyOrdersQuery } from '../../slices/ordersApiSlice';

const Order = ({ order, pay, paying }) => {
  const { shippingAddress: to } = order;
  // Orders from before online payment was rebuilt have no exact amount and cannot be paid here.
  const canPay = order.paymentStatus !== 'paid' && order.paymentStatus !== 'refunded' && order.orderStatus !== 'cancelled' && order.totalPesewas !== null;
  const payNow = async () => {
    const { result, error } = await pay(order.id);
    if (error) toast.error(error);
    else if (result === 'paid') toast.success('Your payment was received. Thank you.');
    else if (result === 'checking') toast.info('We are checking your payment. Please do not pay again yet.');
    else toast.info(NOT_RECEIVED);
  };
  return (
    <li className="panel p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{showDate(order.created_at)}</p>
          <p className="break-all text-sm text-muted">{order.orderNumber}</p>
        </div>
        <p className="text-lg font-bold">{cedis(order.totalAmount)}</p>
      </div>
      <div className="mt-3 flex flex-wrap gap-2"><Status kind="payment" value={order.paymentStatus} /><Status value={order.orderStatus} /></div>
      <details className="mt-2">
        <summary className="text-link flex min-h-11 items-center">What I ordered</summary>
        <ul className="space-y-3 border-t pt-3">
          {order.items.map((item, index) => (
            <li key={index} className="flex items-center gap-3">
              <ProductImage src={item.image} alt="" className="h-16 w-12 shrink-0 rounded-sm" />
              <span className="min-w-0 flex-1">{item.qty} × {item.name}<span className="block text-sm text-muted">{[item.selectedSize, item.selectedColor].filter(Boolean).join(', ')}</span></span>
              <span className="whitespace-nowrap">{cedis(item.price * item.qty)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted">Delivery {Number(order.shippingCost) > 0 ? cedis(order.shippingCost) : 'free'}{Number(order.tax) > 0 && `, tax ${cedis(order.tax)}`}. {to?.address && `Going to ${to.address}, ${to.city}, ${to.region}.`}</p>
      </details>
      <div className="mt-2 flex flex-wrap gap-3">
        {canPay && <button type="button" onClick={payNow} disabled={paying} className="btn btn-primary">{paying ? 'Opening payment…' : 'Pay now'}</button>}
        <OutLink href={whatsappWith(`Hello ${BRAND.name}, I have a question about my order ${order.orderNumber}.`)} className="btn btn-outline"><FaWhatsapp aria-hidden="true" />Ask about this order</OutLink>
      </div>
    </li>
  );
};

export default function Orders({ limit }) {
  const { data: orders, isLoading, error, refetch } = useGetMyOrdersQuery();
  const { pay, paying } = usePayment();
  if (isLoading) return <Loading label="Loading your orders" />;
  if (error) return <ErrorState title="Your orders did not load" message={errorMessage(error)} onRetry={refetch} />;
  if (orders.length === 0) return <EmptyState picture title="No orders yet" action={<Link to="/products" className="btn btn-primary">Shop kente</Link>}>When you order, you can follow it here.</EmptyState>;
  return <ul className="space-y-4">{orders.slice(0, limit).map((order) => <Order key={order.id} order={order} pay={pay} paying={paying} />)}</ul>;
}
