import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FaChevronLeft, FaSearchPlus, FaShoppingCart, FaWhatsapp } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { BRAND, whatsappWith } from '../../brand';
import { needsChoice, toCartItem } from '../../cart';
import { Price } from '../../components/ProductCard';
import Choice from '../../components/ui/Choice';
import { OutLink } from '../../components/ui/ContactLinks';
import Dialog from '../../components/ui/Dialog';
import ProductImage from '../../components/ui/ProductImage';
import Quantity from '../../components/ui/Quantity';
import { EmptyState, ErrorState, Loading } from '../../components/ui/States';
import { useCart } from '../../Context/CartContext';
import { errorMessage } from '../../errorMessage';
import usePageTitle from '../../hooks/usePageTitle';
import { useGetProductsDetailsQuery } from '../../slices/productsApiSlice';

const Product = ({ product }) => {
  const { addToCart } = useCart();
  // A cloth with only one size or colour starts with it chosen.
  const [choice, setChoice] = useState(() => {
    const { size, color } = toCartItem({ ...product, color: null });
    return { size, color };
  });
  const [quantity, setQuantity] = useState(1);
  const [asked, setAsked] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [added, setAdded] = useState(false);

  const wanted = { ...product, ...choice, quantity };
  const facts = [['Category', product.category], ['Material', product.material], ['Fabric', product.fabricType]].filter(([, value]) => value);
  const question = `Hello ${BRAND.name}, I would like to ask about “${product.title}”.${choice.size ? ` Size: ${choice.size}.` : ''}${choice.color ? ` Colour: ${choice.color}.` : ''}\n${window.location.origin}/product/${product.id}`;

  const add = () => {
    setAsked(true);
    if (needsChoice(toCartItem(wanted))) return;
    addToCart(wanted);
    setAdded(true);
    toast.success(`${product.title} is in your cart`);
  };
  const choose = (name) => (value) => { setChoice({ ...choice, [name]: value }); setAdded(false); };

  return (
    <div className="panel grid gap-8 border-0 sm:p-6 sm:shadow-xl md:grid-cols-2 lg:gap-10">
      <button type="button" onClick={() => setZoomed(true)} className="group relative self-start overflow-hidden rounded-xl" aria-label={`Make the photo of ${product.title} bigger`}>
        <ProductImage src={product.img} alt={product.title} eager className="aspect-[4/5] w-full transition-transform duration-300 group-hover:scale-105" />
        <span className="absolute bottom-3 right-3 flex size-11 items-center justify-center rounded-full bg-cream text-coal shadow-sm"><FaSearchPlus aria-hidden="true" /></span>
      </button>

      <div>
        <h1 className="text-3xl sm:text-4xl">{product.title}</h1>
        <Price product={product} className="mt-3 text-2xl" />
        <div className="mt-7 space-y-6">
          <Choice label="Size or yards" options={product.sizes} value={choice.size} onChange={choose('size')} error={asked && product.sizes.length > 0 && !choice.size ? 'Choose a size first' : ''} />
          <Choice label="Colour" options={product.colors} value={choice.color} onChange={choose('color')} error={asked && product.colors.length > 0 && !choice.color ? 'Choose a colour first' : ''} />
          <div>
            <p className="mb-1.5 font-semibold">Quantity</p>
            <Quantity value={quantity} onChange={(value) => { setQuantity(value); setAdded(false); }} name={product.title} />
          </div>
        </div>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={add} className="btn btn-primary flex-1 text-lg"><FaShoppingCart aria-hidden="true" />Add to Cart</button>
          <OutLink href={whatsappWith(question)} className="btn btn-outline flex-1"><FaWhatsapp aria-hidden="true" />Ask about it</OutLink>
        </div>
        {added && <Link to="/cartpage" className="btn btn-gold mt-3 w-full">Go to cart</Link>}
        <p className="mt-4 text-sm text-muted">Delivery and tax are shown in your cart before you pay.</p>

        {product.isCustomizable && (
          <p className="mt-6 border-l-4 border-gold pl-4">This cloth can be made to order. <OutLink href={whatsappWith(`Hello ${BRAND.name}, I would like “${product.title}” made to order.\n\nColours:\nYards:\nEvent date:`)} className="text-link">Tell us your colours and yards</OutLink></p>
        )}
        {facts.length > 0 && (
          <dl className="mt-8 border-t">
            {facts.map(([name, value]) => <div key={name} className="flex gap-4 border-b py-3"><dt className="w-28 shrink-0 text-muted">{name}</dt><dd>{value}</dd></div>)}
          </dl>
        )}
      </div>

      {zoomed && (
        <Dialog title={product.title} onClose={() => setZoomed(false)} wide>
          <div className="-m-4 max-h-[78dvh] overflow-auto" tabIndex={0} role="group" aria-label="Photo. Scroll to see all of it.">
            <ProductImage src={product.img} alt={product.title} eager className="w-[170%] max-w-none sm:w-[135%]" />
          </div>
        </Dialog>
      )}
    </div>
  );
};

export default function ProductDetails() {
  const { id } = useParams();
  const { currentData: product, isFetching, error, refetch } = useGetProductsDetailsQuery(id);
  usePageTitle(product?.title ?? 'Kente');

  return (
    <div className="container max-w-6xl py-6 sm:py-10">
      <Link to="/products" className="mb-4 inline-flex min-h-11 items-center gap-3 text-muted hover:text-accent"><FaChevronLeft size={13} aria-hidden="true" />Back to Products</Link>
      {product ? <Product key={product.id} product={product} />
        : isFetching ? <Loading label="Loading this cloth" />
          : [400, 404].includes(error?.status) ? (
            <EmptyState picture title="This cloth is no longer listed" action={<Link to="/products" className="btn btn-primary">See all kente</Link>}>It may have been sold or taken down.</EmptyState>
          ) : <ErrorState title="This cloth did not load" message={errorMessage(error)} onRetry={refetch} />}
    </div>
  );
}
