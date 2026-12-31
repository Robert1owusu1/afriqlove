import { Link } from 'react-router-dom';
import { FaShoppingCart } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { isSoldOut } from '../cart';
import { useCart } from '../Context/CartContext';
import { cedis } from '../money';
import ProductImage from './ui/ProductImage';
import { Stars } from './ui/Stars';

// Two across on phones, four on computers. Used by every list of kente.
export const GRID = 'grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 lg:grid-cols-4';

export const Price = ({ product, className = '' }) => {
  const before = Number(product.originalPrice) > Number(product.price) ? product.originalPrice : null;
  return (
    <p className={className}>
      <span className="font-bold">{cedis(product.price)}</span>
      {before && <span className="ml-2 text-sm font-normal text-muted">was <s>{cedis(before)}</s></span>}
    </p>
  );
};

// Shows only what the shop saved about the cloth. Nothing is filled in.
export default function ProductCard({ product, eager = false }) {
  const { addToCart } = useCart();
  const mustChoose = product.sizes.length > 1 || product.colors.length > 1;
  const soldOut = isSoldOut(product);
  const address = `/product/${product.id}`;
  return (
    <article className="panel group flex h-full flex-col overflow-hidden shadow-sm transition-shadow focus-within:shadow-md hover:shadow-md">
      <Link to={address} className="flex flex-1 flex-col">
        <div className="relative overflow-hidden">
          <ProductImage src={product.img} alt={product.title} eager={eager} className={`aspect-[4/5] w-full transition-transform duration-500 group-hover:scale-105 ${soldOut ? 'opacity-60' : ''}`} />
          {soldOut ? <span className="absolute left-2 top-2 rounded-full bg-cream px-2.5 py-1 text-xs font-bold text-coal shadow-sm">Sold out</span> : product.tag && <span className="absolute left-2 top-2 rounded-full bg-gray-800/90 px-2.5 py-1 text-xs font-semibold text-white">{product.tag}</span>}
        </div>
        <h3 className="line-clamp-2 px-3 pt-3 font-semibold leading-snug group-hover:underline underline-offset-4 sm:px-4 sm:pt-4">{product.title}</h3>
        {product.reviewCount > 0 && <p className="flex items-center gap-1.5 px-3 pt-1.5 text-sm text-muted sm:px-4"><Stars value={product.reviewAverage} size={13} />({product.reviewCount})</p>}
        <Price product={product} className="mt-auto px-3 pt-1.5 text-lg sm:px-4" />
      </Link>
      <div className="p-3 sm:p-4">
        {soldOut ? (
          <Link to={address} className="btn btn-outline w-full px-2 text-sm" aria-label={`Ask about ${product.title}`}>Ask about it</Link>
        ) : mustChoose ? (
          <Link to={address} className="btn btn-primary w-full px-2 text-sm" aria-label={`Choose options for ${product.title}`}>Choose options</Link>
        ) : (
          <button type="button" className="btn btn-primary w-full px-2 text-sm" aria-label={`Add ${product.title} to cart`} onClick={() => { addToCart(product); toast.success(`${product.title} is in your cart`); }}><FaShoppingCart aria-hidden="true" />Add to Cart</button>
        )}
      </div>
    </article>
  );
}
