import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FaChevronLeft, FaShareAlt, FaShoppingCart, FaWhatsapp } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { BRAND, whatsappWith } from '../../brand';
import { isSoldOut, mostOf, needsChoice, toCartItem } from '../../cart';
import { Price } from '../../components/ProductCard';
import Choice from '../../components/ui/Choice';
import { OutLink } from '../../components/ui/ContactLinks';
import Quantity from '../../components/ui/Quantity';
import { Stars } from '../../components/ui/Stars';
import { EmptyState, ErrorState, Loading } from '../../components/ui/States';
import { useCart } from '../../Context/CartContext';
import { errorMessage } from '../../errorMessage';
import usePageTitle from '../../hooks/usePageTitle';
import { useGetProductsDetailsQuery } from '../../slices/productsApiSlice';
import { countStep } from '../../visits';
import Gallery from './Gallery';
import Reviews from './Reviews';

// Facts for Google in the form it asks for. Stars are named only when customers really gave them.
const Facts = ({ product, address }) => {
  const facts = {
    '@context': 'https://schema.org', '@type': 'Product', name: product.title, category: product.category,
    image: [product.img, ...product.images].filter(Boolean).map((image) => new URL(image, window.location.origin).href),
    offers: { '@type': 'Offer', url: address, price: product.price, priceCurrency: 'GHS', availability: `https://schema.org/${isSoldOut(product) ? 'OutOfStock' : 'InStock'}` },
    ...(product.reviewCount > 0 && { aggregateRating: { '@type': 'AggregateRating', ratingValue: product.reviewAverage, reviewCount: product.reviewCount } }),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(facts).replace(/</g, '\\u003c') }} />;
};

const Product = ({ product }) => {
  const { addToCart } = useCart();
  // A cloth with only one size or colour starts with it chosen.
  const [choice, setChoice] = useState(() => {
    const { size, color } = toCartItem({ ...product, color: null });
    return { size, color };
  });
  const [quantity, setQuantity] = useState(1);
  const [asked, setAsked] = useState(false);
  const [added, setAdded] = useState(false);

  const soldOut = isSoldOut(product);
  const address = `${window.location.origin}/product/${product.id}`;
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: product.title, url: address });
      else {
        await navigator.clipboard.writeText(address);
        toast.success('Link copied');
      }
    } catch (error) {
      if (error?.name !== 'AbortError') toast.info(address, { autoClose: false });
    }
  };

  const wanted = { ...product, ...choice, quantity };
  const facts = [['Category', product.category], ['Material', product.material], ['Fabric', product.fabricType]].filter(([, value]) => value);
  const question = `Hello ${BRAND.name}, I would like to ask about “${product.title}”.${choice.size ? ` Size: ${choice.size}.` : ''}${choice.color ? ` Colour: ${choice.color}.` : ''}\n${address}`;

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
      <Facts product={product} address={address} />
      <Gallery photos={[product.img, ...product.images]} title={product.title} />

      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <h1 className="min-w-0 text-3xl sm:text-4xl">{product.title}</h1>
          <button type="button" onClick={share} className="icon-btn shrink-0 border border-control" aria-label="Share this cloth"><FaShareAlt aria-hidden="true" /></button>
        </div>
        {product.reviewCount > 0 && <a href="#reviews" className="mt-2 inline-flex min-h-11 items-center gap-2"><Stars value={product.reviewAverage} /><span className="text-link">{product.reviewCount} {product.reviewCount === 1 ? 'review' : 'reviews'}</span></a>}
        <Price product={product} className="mt-3 text-2xl" />
        {soldOut ? <p className="mt-3 inline-block rounded-full bg-danger-soft px-4 py-1.5 font-semibold">Sold out</p>
          : product.stock !== null && product.stock <= 3 && <p className="mt-3 inline-block rounded-full bg-gold/20 px-4 py-1.5 font-semibold">{product.stock === 1 ? 'Only one left' : `Only ${product.stock} left`}</p>}
        <div className="mt-7 space-y-6">
          <Choice label="Size or yards" options={product.sizes} value={choice.size} onChange={choose('size')} error={asked && product.sizes.length > 0 && !choice.size ? 'Choose a size first' : ''} />
          <Choice label="Colour" options={product.colors} value={choice.color} onChange={choose('color')} error={asked && product.colors.length > 0 && !choice.color ? 'Choose a colour first' : ''} />
          <div className={soldOut ? 'hidden' : ''}>
            <p className="mb-1.5 font-semibold">Quantity</p>
            <Quantity value={quantity} onChange={(value) => { setQuantity(value); setAdded(false); }} name={product.title} max={mostOf(product.stock)} />
          </div>
        </div>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          {!soldOut && <button type="button" onClick={add} className="btn btn-primary flex-1 text-lg"><FaShoppingCart aria-hidden="true" />Add to Cart</button>}
          <OutLink href={whatsappWith(question)} className={`btn flex-1 ${soldOut ? 'btn-primary' : 'btn-outline'}`}><FaWhatsapp aria-hidden="true" />Ask about it</OutLink>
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
    </div>
  );
};

export default function ProductDetails() {
  const { id } = useParams();
  const { currentData: product, isFetching, error, refetch } = useGetProductsDetailsQuery(id);
  usePageTitle(product?.title ?? 'Kente');
  const found = product?.id;
  useEffect(() => { if (found) countStep('product', found); }, [found]);

  return (
    <div className="container max-w-6xl py-6 sm:py-10">
      <Link to="/products" className="mb-4 inline-flex min-h-11 items-center gap-3 text-muted hover:text-accent"><FaChevronLeft size={13} aria-hidden="true" />Back to Products</Link>
      {product ? <><Product key={product.id} product={product} />{product.reviewCount > 0 && <Reviews product={product} />}</>
        : isFetching ? <Loading label="Loading this cloth" />
          : [400, 404].includes(error?.status) ? (
            <EmptyState picture title="This cloth is no longer listed" action={<Link to="/products" className="btn btn-primary">See all kente</Link>}>It may have been sold or taken down.</EmptyState>
          ) : <ErrorState title="This cloth did not load" message={errorMessage(error)} onRetry={refetch} />}
    </div>
  );
}
