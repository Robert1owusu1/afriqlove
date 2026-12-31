import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { FaCreditCard, FaMobileAlt } from 'react-icons/fa';
import { BRAND } from '../../brand';
import { clearDraft, readDraft, readPlaced, saveDraft, savePlaced } from '../../checkoutDraft';
import DiscountField from '../../components/DiscountField';
import OrderTotals from '../../components/OrderTotals';
import { OutLink } from '../../components/ui/ContactLinks';
import Field from '../../components/ui/Field';
import { EmptyState, ErrorState, Loading } from '../../components/ui/States';
import { useCart } from '../../Context/CartContext';
import { errorMessage, fieldErrors } from '../../errorMessage';
import { cleanPhone, isEmail, isGhanaPhone, REGIONS } from '../../ghana';
import usePageTitle from '../../hooks/usePageTitle';
import usePayment, { NOT_RECEIVED } from '../../hooks/usePayment';
import useQuote from '../../hooks/useQuote';
import { cedis } from '../../money';
import { useCreateOrderMutation } from '../../slices/ordersApiSlice';
import { countStep } from '../../visits';

const FIELDS = ['firstName', 'lastName', 'phone', 'email', 'address', 'city', 'region'];
const METHODS = [
  { id: 'momo', name: 'Mobile Money', text: 'You enter your number in the Paystack window.', icon: FaMobileAlt },
  { id: 'card', name: 'Card', text: 'You enter your card in the Paystack window.', icon: FaCreditCard },
];

const checkDetails = (form) => {
  const errors = {};
  if (!form.firstName.trim()) errors.firstName = 'Enter your first name';
  if (!form.lastName.trim()) errors.lastName = 'Enter your last name';
  if (!isGhanaPhone(form.phone)) errors.phone = 'Enter a Ghana number with 10 digits, such as 024 123 4567';
  if (!isEmail(form.email)) errors.email = 'Enter your email address';
  if (!form.address.trim()) errors.address = 'Enter your street, area or landmark';
  if (!form.city.trim()) errors.city = 'Enter your town or city';
  if (!form.region) errors.region = 'Choose your region';
  return errors;
};

const Done = ({ order, result }) => (
  <div className="container py-12">
    <div role="status" className="panel mx-auto max-w-xl p-7 text-center">
      <h1 className="text-2xl sm:text-3xl">{result === 'paid' ? 'Thank you. We have your order' : 'We are checking your payment'}</h1>
      <p className="mt-3">{result === 'paid' ? 'Your payment was received.' : 'Please do not pay again yet. Your order will show when the payment is confirmed.'}</p>
      <p className="mt-3 text-muted">Order number <strong className="block text-ink sm:inline">{order.orderNumber}</strong></p>
      {order.token && <p className="mt-3 rounded-lg bg-sunk p-3 text-sm">Please save your order number. With it and your email you can <Link to="/track" className="text-link">track your order</Link> at any time.</p>}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {order.token ? <Link to={`/order/${order.id}#${order.token}`} className="btn btn-primary">Follow my order</Link> : <Link to="/profile?section=orders" className="btn btn-primary">See my orders</Link>}
        <Link to="/products" className="btn btn-outline">Keep shopping</Link>
      </div>
    </div>
  </div>
);

const Checkout = ({ userInfo }) => {
  const customer = userInfo?.id ?? 'guest';
  const { cartItems, clearCart, region, setRegion } = useCart();
  const { items, quote, error: quoteError, refetch, incomplete } = useQuote();
  const [createOrder, { isLoading: ordering }] = useCreateOrderMutation();
  const { pay, paying } = usePayment();

  const [form, setForm] = useState(() => {
    const known = userInfo ? { ...userInfo, region: REGIONS.includes(userInfo.state) ? userInfo.state : '' } : {};
    // The region may just have been chosen in the cart.
    const draft = { ...readDraft(customer), ...(region && { region }) };
    return Object.fromEntries(FIELDS.map((name) => [name, String(draft[name] ?? known[name] ?? '')]));
  });
  const [errors, setErrors] = useState({});
  const [step, setStep] = useState(1);
  const [method, setMethod] = useState('momo');
  const [problem, setProblem] = useState('');
  const [finished, setFinished] = useState(null);
  // Remembered so that trying to pay again uses the same order instead of making another.
  const [placed, setPlaced] = useState(() => readPlaced(customer));
  const heading = useRef(null);
  const formRef = useRef(null);
  const busy = ordering || paying;

  useEffect(() => { if (!finished) saveDraft(customer, form); }, [form, finished, customer]);
  // The delivery fee follows the region.
  useEffect(() => { setRegion(form.region); }, [form.region, setRegion]);
  const remember = (value) => { setPlaced(value); savePlaced(customer, value); };

  if (finished) return <Done {...finished} />;
  if (cartItems.length === 0) {
    return <div className="container py-10"><h1 className="sr-only">Checkout</h1><EmptyState picture title="Your cart is empty" action={<Link to="/products" className="btn btn-primary">Shop kente</Link>}>Add a cloth before you check out.</EmptyState></div>;
  }

  const goTo = (next) => {
    setStep(next);
    setProblem('');
    window.scrollTo(0, 0);
    requestAnimationFrame(() => heading.current?.focus());
  };
  const change = ({ target: { name, value } }) => {
    setForm((before) => ({ ...before, [name]: value }));
    setErrors((before) => ({ ...before, [name]: undefined }));
  };
  const showErrors = (found) => {
    setErrors(found);
    const first = FIELDS.find((name) => found[name]);
    if (first) requestAnimationFrame(() => formRef.current?.elements[first]?.focus());
    return Boolean(first);
  };
  const toPayment = (event) => {
    event.preventDefault();
    if (!showErrors(checkDetails(form))) goTo(2);
  };
  const props = (name, label) => ({ name, label, value: form[name], error: errors[name], onChange: change, required: true, maxLength: name === 'address' ? 255 : 100 });

  // Order first, then payment. Only what was chosen is sent, never a price.
  const placeAndPay = async () => {
    setProblem('');
    const shippingAddress = { ...Object.fromEntries(FIELDS.map((name) => [name, form[name].trim()])), phone: cleanPhone(form.phone), country: 'Ghana' };
    const { discountCode } = quote;
    const body = { items, shippingAddress, paymentMethod: method, ...(discountCode && { discountCode }) };
    const keyFor = (total) => JSON.stringify([items, shippingAddress, discountCode, Number(total)]);
    let { order } = placed;
    if (placed.key !== keyFor(quote.total)) {
      try {
        const { id, orderNumber, totalAmount, token } = await createOrder(body).unwrap();
        order = { id, orderNumber, token };
        remember({ key: keyFor(totalAmount), order });
        if (Number(totalAmount) !== Number(quote.total)) {
          refetch();
          setProblem(`The price has changed while you were here. Your new total is ${cedis(totalAmount)}. Check it, then press pay again.`);
          return;
        }
      } catch (error) {
        const found = fieldErrors(error);
        if (FIELDS.some((name) => found[name])) {
          setStep(1);
          showErrors(found);
        }
        if (error?.status === 409) refetch();
        setProblem(errorMessage(error, 'Your order was not placed. Please try again.'));
        return;
      }
    }
    const { result, error, cancelled } = await pay(order.id, { paymentMethod: method, token: order.token });
    if (cancelled) remember({ key: '', order: null });
    if (error) setProblem(error);
    else if (result === 'closed') setProblem(NOT_RECEIVED);
    else {
      setFinished({ order, result });
      clearDraft();
      clearCart();
      window.scrollTo(0, 0);
    }
  };

  return (
    <div className="container py-8 sm:py-12">
      <h1 className="text-3xl sm:text-4xl">Checkout</h1>
      <ol className="mt-5 flex max-w-md gap-3">
        {['Delivery details', 'Payment'].map((name, index) => (
          <li key={name} aria-current={step === index + 1 ? 'step' : undefined} className={`flex-1 border-t-4 pt-2 ${step > index ? 'border-gold font-semibold' : 'border-line text-muted'}`}>{index + 1}. {name}</li>
        ))}
      </ol>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_23rem] lg:gap-14">
        <div>
          <h2 ref={heading} tabIndex={-1} className="mb-5 text-2xl outline-none">{step === 1 ? 'Where should we deliver?' : 'How will you pay?'}</h2>
          {!userInfo && step === 1 && <p className="mb-6 rounded-lg bg-gold/15 px-4 py-3">No account needed. Have one already? <Link to="/login?redirect=/checkout" className="text-link">Sign in</Link> to fill this in faster.</p>}
          {problem && <p role="alert" className="mb-5 rounded-md bg-danger-soft p-4 font-semibold">{problem}</p>}

          {step === 1 ? (
            <form ref={formRef} onSubmit={toPayment} noValidate className="grid gap-5 sm:grid-cols-2">
              <Field {...props('firstName', 'First name')} autoComplete="given-name" />
              <Field {...props('lastName', 'Last name')} autoComplete="family-name" />
              <Field {...props('phone', 'Phone')} type="tel" inputMode="tel" autoComplete="tel" hint="We use it for your delivery." />
              <Field {...props('email', 'Email')} type="email" inputMode="email" autoComplete="email" hint="For your receipt and to track your order." />
              <Field {...props('address', 'Address')} autoComplete="street-address" hint="Street, area or landmark, or your digital address." className="sm:col-span-2" />
              <Field {...props('city', 'Town or city')} autoComplete="address-level2" />
              <Field {...props('region', 'Region')} as="select" autoComplete="address-level1">
                <option value="">Choose</option>
                {REGIONS.map((region) => <option key={region}>{region}</option>)}
              </Field>
              <button type="submit" className="btn btn-primary text-lg sm:col-span-2">Continue to payment</button>
            </form>
          ) : (
            <div>
              <fieldset disabled={busy} className="space-y-3">
                <legend className="sr-only">Payment method</legend>
                {METHODS.map(({ id, name, text, icon: Icon }) => (
                  <label key={id} className={`panel flex min-h-20 cursor-pointer items-center gap-4 px-4 py-3 ${method === id ? 'border-link! ring-1 ring-link' : ''}`}>
                    <input type="radio" name="method" value={id} checked={method === id} onChange={() => setMethod(id)} className="size-5 shrink-0 accent-amber" />
                    <Icon size={22} aria-hidden="true" className="shrink-0" />
                    <span><span className="block font-semibold">{name}</span><span className="block text-sm text-muted">{text}</span></span>
                  </label>
                ))}
              </fieldset>
              <div className="panel mt-6 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="font-semibold">Deliver to</h3>
                    <p className="mt-1 text-muted">{form.firstName} {form.lastName}, {form.phone}<br />{form.address}, {form.city}, {form.region}</p>
                  </div>
                  <button type="button" disabled={busy} onClick={() => goTo(1)} className="text-link min-h-11 shrink-0">Change</button>
                </div>
              </div>
              {/* On phones the order summary is further down, so the fees are repeated above the button. */}
              {quote && <div className="mt-6 lg:hidden"><OrderTotals quote={quote} /></div>}
              <button type="button" onClick={placeAndPay} disabled={busy || !quote} className="btn btn-primary mt-6 w-full text-lg">
                {busy ? 'Opening payment…' : quote ? `Pay ${cedis(quote.total)}` : 'Working out your total…'}
              </button>
              <p className="mt-3 text-sm text-muted">You pay in a secure Paystack window. We never see your card or Mobile Money PIN. Read more about <Link to="/delivery" className="text-link">delivery and payment</Link>.</p>
            </div>
          )}
        </div>

        <aside aria-label="Your order" className="panel self-start p-5 lg:sticky lg:top-40">
          <div className="flex items-center justify-between"><h2 className="text-2xl">Your order</h2><Link to="/cartpage" className="text-link inline-flex min-h-11 items-center">Change</Link></div>
          {incomplete ? <p className="mt-3">Choose a size and colour for every cloth in <Link to="/cartpage" className="text-link">your cart</Link>.</p>
            : quoteError ? <ErrorState title={quoteError.status === 409 ? 'Please change your cart' : 'We could not work out your total'} message={errorMessage(quoteError)} onRetry={quoteError.status === 409 ? undefined : refetch} />
              : !quote ? <Loading label="Working out your total" /> : (
                <>
                  <ul className="my-3 space-y-3">
                    {quote.items.map((item, index) => (
                      <li key={index} className="flex justify-between gap-4">
                        <span className="min-w-0">{item.qty} × {item.name}{(item.selectedSize || item.selectedColor) && <span className="block text-sm text-muted">{[item.selectedSize, item.selectedColor].filter(Boolean).join(', ')}</span>}</span>
                        <span className="whitespace-nowrap tabular-nums">{cedis((item.unitPesewas * item.qty) / 100)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="border-t pt-3"><OrderTotals quote={quote} /></div>
                  <div className="mt-3"><DiscountField quote={quote} /></div>
                </>
              )}
          <p className="mt-5 border-t pt-4 text-sm text-muted">Need help? Call <a href={BRAND.phoneLink} className="text-link">{BRAND.phone}</a> or <OutLink href={BRAND.whatsappLink} className="text-link">message us on WhatsApp</OutLink>.</p>
        </aside>
      </div>
    </div>
  );
};

// Waits until we know who is signed in, so the form starts with the right details.
export default function CheckoutPage() {
  usePageTitle('Checkout');
  const { userInfo, checked } = useSelector((state) => state.auth);
  useEffect(() => { countStep('checkout'); }, []);
  if (!checked) return <Loading />;
  return <Checkout key={userInfo?.id ?? 'guest'} userInfo={userInfo} />;
}
