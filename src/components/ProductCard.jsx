import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useCart } from '../Context/CartContext';
import { cedis } from '../money';
import ProductImage from './ui/ProductImage';

// Two across on phones, four on computers. Used by every list of kente.
export const GRID = 'grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4';

export const Price = ({ product, className = '' }) => {
  const before = Number(product.originalPrice) > Number(product.price) ? product.originalPrice : null;
  return (
    <p className={className}>
      <span className="font-semibold">{cedis(product.price)}</span>
      {before && <span className="ml-2 text-sm text-muted">was <s>{cedis(before)}</s></span>}
    </p>
  );
};

// Shows only what the shop saved about the cloth. Nothing is filled in.
export default function ProductCard({ product, eager = false }) {
  const { addToCart } = useCart();
  const mustChoose = product.sizes.length > 1 || product.colors.length > 1;
  const address = `/product/${product.id}`;
  return (
    <article className="group flex h-full flex-col">
      <Link to={address} className="flex-1 rounded-md">
        <div className="relative overflow-hidden rounded-md">
          <ProductImage src={product.img} alt={product.title} eager={eager} className="aspect-[4/5] w-full" />
          {product.tag && <span className="absolute left-2 top-2 rounded-sm bg-gold px-2 py-0.5 text-sm font-semibold text-coal">{product.tag}</span>}
        </div>
        <h3 className="mt-3 line-clamp-3 leading-snug group-hover:underline underline-offset-4">{product.title}</h3>
        <Price product={product} className="mt-1" />
      </Link>
      {mustChoose ? (
        <Link to={address} className="btn btn-outline mt-3 w-full px-2" aria-label={`Choose options for ${product.title}`}>Choose options</Link>
      ) : (
        <button type="button" className="btn btn-primary mt-3 w-full px-2" aria-label={`Add ${product.title} to cart`} onClick={() => { addToCart(product); toast.success(`${product.title} is in your cart`); }}>Add to cart</button>
      )}
    </article>
  );
}
