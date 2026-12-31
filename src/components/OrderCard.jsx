import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaCheck, FaStar, FaWhatsapp } from 'react-icons/fa';
import { BRAND, whatsappWith } from '../brand';
import { errorMessage } from '../errorMessage';
import { NOT_RECEIVED } from '../hooks/usePayment';
import { cedis } from '../money';
import { showDate } from '../orderStatus';
import { useReviewItemMutation } from '../slices/ordersApiSlice';
import { OutLink } from './ui/ContactLinks';
import Dialog from './ui/Dialog';
import Field from './ui/Field';
import ProductImage from './ui/ProductImage';
import { StarChoice } from './ui/Stars';
import Status from './ui/Status';

const JOURNEY = [['pending', 'Received'], ['processing', 'Being prepared'], ['shipped', 'On the way'], ['delivered', 'Delivered']];

const Journey = ({ status }) => {
  const reached = JOURNEY.findIndex(([name]) => name === status);
  return (
    <ol className="isolate mt-5 grid grid-cols-4" aria-label="Where your order is">
      {JOURNEY.map(([name, label], index) => (
        <li key={name} aria-current={index === reached ? 'step' : undefined} className="relative text-center">
          {index > 0 && <span aria-hidden="true" className={`absolute right-1/2 top-3.5 h-1 w-full ${index <= reached ? 'bg-amber' : 'bg-line'}`} />}
          <span className={`relative z-10 mx-auto flex size-8 items-center justify-center rounded-full border-4 border-surface text-xs font-bold ${index <= reached ? 'bg-amber text-gray-900' : 'bg-line text-muted'}`}>{index <= reached ? <FaCheck aria-hidden="true" /> : index + 1}</span>
          <span className={`mt-1 block px-0.5 text-xs leading-tight sm:text-sm ${index === reached ? 'font-semibold' : 'text-muted'}`}>{label}{index <= reached && <span className="sr-only">, done</span>}</span>
        </li>
      ))}
    </ol>
  );
};

const ReviewDialog = ({ item, orderId, token, onClose }) => {
  const [send, { isLoading }] = useReviewItemMutation();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [problem, setProblem] = useState('');
  const submit = async (event) => {
    event.preventDefault();
    if (!rating) return setProblem('stars');
    try {
      const { message } = await send({ orderId, token, productId: item.product, rating, text: text.trim() }).unwrap();
      toast.success(message);
      onClose();
    } catch (error) {
      setProblem(errorMessage(error, 'Your review was not sent. Please try again.'));
    }
  };
  return (
    <Dialog title="Review your cloth" onClose={onClose} form>
      <form onSubmit={submit} className="space-y-5">
        <div className="flex items-center gap-3"><ProductImage src={item.image} alt="" className="h-20 w-16 shrink-0 rounded-md" /><p className="font-semibold">{item.name}</p></div>
        {problem && problem !== 'stars' && <p role="alert" className="rounded-md bg-danger-soft p-3 font-semibold">{problem}</p>}
        <StarChoice value={rating} onChange={(value) => { setRating(value); setProblem(''); }} error={problem === 'stars' ? 'Choose your stars first' : ''} />
        <Field as="textarea" label="Your words" optional maxLength={1000} value={text} onChange={(event) => setText(event.target.value)} hint="How is the cloth? What did you wear it for?" />
        <p className="text-sm text-muted">Other shoppers will see your first name, the first letter of your last name, your stars and your words.</p>
        <button type="submit" disabled={isLoading} className="btn btn-primary w-full">{isLoading ? 'Sending…' : 'Send review'}</button>
      </form>
    </Dialog>
  );
};

// One order as its customer sees it. token: only for a guest order. open: show the cloth straight away.
export default function OrderCard({ order, token, pay, paying, open = false }) {
  const [reviewing, setReviewing] = useState(null);
  const { shippingAddress: to } = order;
  const cancelled = order.orderStatus === 'cancelled';
  // Orders from before online payment was rebuilt have no exact amount and cannot be paid here.
  const canPay = !['paid', 'refunded'].includes(order.paymentStatus) && !cancelled && order.totalPesewas !== null;
  const canReview = (item, index) => order.orderStatus === 'delivered' && order.paymentStatus === 'paid' && item.product
    && !order.reviewed?.includes(item.product) && order.items.findIndex((other) => other.product === item.product) === index;
  const payNow = async () => {
    const { result, error } = await pay(order.id, { token });
    if (error) toast.error(error);
    else if (result === 'paid') toast.success('Your payment was received. Thank you.');
    else if (result === 'checking') toast.info('We are checking your payment. Please do not pay again yet.');
    else toast.info(NOT_RECEIVED);
  };
  return (
    <article className="panel p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{showDate(order.created_at)}</p>
          <p className="break-all text-sm text-muted">{order.orderNumber}</p>
        </div>
        <p className="text-lg font-bold">{cedis(order.totalAmount)}</p>
      </div>
      <div className="mt-3 flex flex-wrap gap-2"><Status kind="payment" value={order.paymentStatus} />{cancelled && <Status value={order.orderStatus} />}</div>
      {!cancelled && !canPay && <Journey status={order.orderStatus} />}
      <details open={open || order.orderStatus === 'delivered'} className="mt-2">
        <summary className="text-link flex min-h-11 items-center">What I ordered</summary>
        <ul className="space-y-3 border-t pt-3">
          {order.items.map((item, index) => (
            <li key={index} className="flex flex-wrap items-center gap-3">
              <ProductImage src={item.image} alt="" className="h-16 w-12 shrink-0 rounded-sm" />
              <span className="min-w-0 flex-1">{item.qty} × {item.name}<span className="block text-sm text-muted">{[item.selectedSize, item.selectedColor].filter(Boolean).join(', ')}</span></span>
              <span className="whitespace-nowrap">{cedis(item.price * item.qty)}</span>
              {canReview(item, index) && <button type="button" onClick={() => setReviewing(item)} className="btn btn-gold w-full sm:w-auto"><FaStar aria-hidden="true" />Write a review</button>}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted">{Number(order.discount) > 0 && `Discount ${cedis(order.discount)}. `}Delivery {Number(order.shippingCost) > 0 ? cedis(order.shippingCost) : 'free'}{Number(order.tax) > 0 && `, tax ${cedis(order.tax)}`}. {to?.address && `Going to ${to.address}, ${to.city}, ${to.region}.`}</p>
      </details>
      <div className="mt-2 flex flex-wrap gap-3">
        {canPay && <button type="button" onClick={payNow} disabled={paying} className="btn btn-primary">{paying ? 'Opening payment…' : 'Pay now'}</button>}
        <OutLink href={whatsappWith(`Hello ${BRAND.name}, I have a question about my order ${order.orderNumber}.`)} className="btn btn-outline"><FaWhatsapp aria-hidden="true" />Ask about this order</OutLink>
        {cancelled && <Link to="/products" className="btn btn-outline">Shop kente</Link>}
      </div>
      {reviewing && <ReviewDialog item={reviewing} orderId={order.id} token={token} onClose={() => setReviewing(null)} />}
    </article>
  );
}
