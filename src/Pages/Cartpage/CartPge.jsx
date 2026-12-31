import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { isSoldOut, mostOf, needsChoice } from '../../cart';
import DiscountField from '../../components/DiscountField';
import OrderTotals from '../../components/OrderTotals';
import Choice from '../../components/ui/Choice';
import Field from '../../components/ui/Field';
import ProductImage from '../../components/ui/ProductImage';
import Quantity from '../../components/ui/Quantity';
import { EmptyState, ErrorState, Loading } from '../../components/ui/States';
import { useCart } from '../../Context/CartContext';
import { errorMessage } from '../../errorMessage';
import { REGIONS } from '../../ghana';
import usePageTitle from '../../hooks/usePageTitle';
import useQuote from '../../hooks/useQuote';
import { cedis } from '../../money';
import { useGetProductsDetailsQuery } from '../../slices/productsApiSlice';

const Line = ({ item, index, serverLine }) => {
  const { addToCart, removeItem, updateQuantity, updateSize, updateColor, refresh } = useCart();
  const { currentData: product, error } = useGetProductsDetailsQuery(item.id, { refetchOnMountOrArgChange: true });
  useEffect(() => { if (product) refresh(product); }, [product, refresh]);
  const remove = () => {
    removeItem(index);
    toast.info(
      <span>{item.title} removed. <button type="button" className="text-link min-h-11 px-1" onClick={() => addToCart(item)}>Put it back</button></span>,
    );
  };
  return (
    <li className="border-b py-6 first:pt-0">
      <div className="flex gap-4">
        <Link to={`/product/${item.id}`} className="shrink-0 rounded-md"><ProductImage src={item.img} alt={item.title} className="h-32 w-24 rounded-md sm:h-40 sm:w-32" /></Link>
        <div className="min-w-0 flex-1">
          <Link to={`/product/${item.id}`} className="font-semibold hover:underline">{item.title}</Link>
          <p className="mt-0.5 text-muted">{cedis(serverLine?.price ?? item.price)} each</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Quantity value={item.quantity} onChange={(value) => updateQuantity(index, value)} name={item.title} max={mostOf(item.stock)} />
            <button type="button" onClick={remove} className="text-link min-h-11 px-1" aria-label={`Remove ${item.title}`}>Remove</button>
          </div>
        </div>
      </div>
      {error?.status !== 404 && isSoldOut(item) && <p role="alert" className="mt-4 rounded-md bg-danger-soft p-3 font-semibold">This cloth is sold out. Remove it to continue.</p>}
      {item.stock > 0 && item.quantity >= item.stock && <p className="mt-3 text-sm font-semibold">{item.stock === 1 ? 'This is the only one we have.' : `We have ${item.stock} of this cloth.`}</p>}
      {error?.status === 404 && <p role="alert" className="mt-4 rounded-md bg-danger-soft p-3 font-semibold">This cloth is no longer in the shop. Remove it to continue.</p>}
      {(item.sizes.length > 1 || item.colors.length > 1 || needsChoice(item)) && (
        <div className="mt-4 space-y-4">
          <Choice label="Size or yards" options={item.sizes} value={item.size} onChange={(value) => updateSize(index, value)} error={item.sizes.length > 0 && !item.size ? 'Choose a size to continue' : ''} />
          <Choice label="Colour" options={item.colors} value={item.color} onChange={(value) => updateColor(index, value)} error={item.colors.length > 0 && !item.color ? 'Choose a colour to continue' : ''} />
        </div>
      )}
    </li>
  );
};

export default function CartPage() {
  usePageTitle('Your cart');
  const { cartItems, cartCount, region, setRegion } = useCart();
  const { quote, error, refetch, incomplete } = useQuote();

  if (cartItems.length === 0) {
    return (
      <div className="container py-10">
        <h1 className="sr-only">Your cart</h1>
        <EmptyState picture title="Your cart is empty" action={<Link to="/products" className="btn btn-primary">Shop kente</Link>}>Add a cloth and it will wait for you here.</EmptyState>
      </div>
    );
  }
  return (
    <div className="container py-8 sm:py-12">
      <h1 className="text-3xl sm:text-4xl">Your cart</h1>
      <p className="mt-2 text-muted">{cartCount} {cartCount === 1 ? 'item' : 'items'}</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem] lg:gap-14">
        <ul>
          {cartItems.map((item, index) => <Line key={`${item.id}-${index}`} item={item} index={index} serverLine={quote?.items[index]} />)}
        </ul>
        <section aria-label="Order summary" className="panel self-start p-5 lg:sticky lg:top-40">
          <h2 className="mb-4 text-xl">Order summary</h2>
          {incomplete ? <p>Choose a size and colour for every cloth to see your total.</p>
            : error ? <ErrorState title={error.status === 409 ? 'Please change your cart' : 'We could not work out your total'} message={errorMessage(error)} onRetry={error.status === 409 ? undefined : refetch} />
              : quote ? (
                <div className="space-y-4">
                  {(quote.shipping === null || region) && (
                    <Field as="select" label="Deliver to" value={region} onChange={(event) => setRegion(event.target.value)}>
                      <option value="">Choose your region</option>
                      {REGIONS.map((name) => <option key={name}>{name}</option>)}
                    </Field>
                  )}
                  <OrderTotals quote={quote} />
                </div>
              ) : <Loading label="Working out your total" />}
          {!incomplete && !error && <div className="mt-3"><DiscountField quote={quote} /></div>}
          {quote && !incomplete && <Link to="/checkout" className="btn btn-primary mt-5 w-full text-lg">Checkout</Link>}
          <Link to="/products" className="btn btn-outline mt-3 w-full">Keep shopping</Link>
        </section>
      </div>
    </div>
  );
}
