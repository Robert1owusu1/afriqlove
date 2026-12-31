import { Link } from 'react-router-dom';
import { BRAND } from '../../brand';
import HelpPage from './HelpPage';

// Only what the shop really does. Delivery times and returns are agreed with the shop, so none are promised here.
const SECTIONS = [
  { name: 'How to order', body: (
    <ol className="list-decimal space-y-2 pl-6">
      <li>Choose a cloth in <Link to="/products" className="text-link">the shop</Link>, with its size and colour.</li>
      <li>Open your cart and press Checkout. You can order with or without an account.</li>
      <li>Tell us where to deliver, then pay.</li>
      <li>Follow your order in your profile, or <Link to="/track" className="text-link">track it</Link> with its number and your email.</li>
    </ol>
  ) },
  { name: 'Payment', body: (
    <>
      <p>Pay with Mobile Money or a card, in {BRAND.currency}. You pay in a secure Paystack window, and we never see your card or Mobile Money PIN.</p>
      <p>If you closed the window after approving a payment on your phone, look at <Link to="/track" className="text-link">your order</Link> before you pay again.</p>
    </>
  ) },
  { name: 'Delivery', body: (
    <>
      <p>We deliver in Ghana. The fee can depend on your region. You see it, and any tax, in your cart before you pay.</p>
      <p>Do you need the cloth by a certain date? Ask us before you order.</p>
    </>
  ) },
  { name: 'Custom kente', body: <p>Cloth made in your own colours and yards is ordered on WhatsApp. We agree the details, the price and the date with you there.</p> },
  { name: 'A problem with your order', body: <p>Contact us with your order number. You see it after you pay and in <Link to="/profile?section=orders" className="text-link">your orders</Link>.</p> },
];

export default function DeliveryAndPayment() {
  return <HelpPage title="Delivery and payment" intro="How ordering kente online works, from your cart to your door." sections={SECTIONS} question="I have a question about delivery or payment." />;
}
