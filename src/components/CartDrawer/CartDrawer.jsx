import { useNavigate } from 'react-router-dom';
import { lineKey } from '../../cart';
import { useCart } from '../../Context/CartContext';
import useQuote from '../../hooks/useQuote';
import { cedis } from '../../money';
import Dialog from '../ui/Dialog';
import ProductImage from '../ui/ProductImage';
import Quantity from '../ui/Quantity';
import { EmptyState } from '../ui/States';

// A quick look at the cart from any page.
export default function CartDrawer({ onClose }) {
  const { cartItems, updateQuantity, removeItem } = useCart();
  const { quote } = useQuote();
  const navigate = useNavigate();
  const go = (to) => { onClose(); navigate(to); };

  return (
    <Dialog title="Your cart" onClose={onClose} side>
      {cartItems.length === 0 ? (
        <EmptyState picture title="Your cart is empty" action={<button type="button" onClick={() => go('/products')} className="btn btn-primary">Shop kente</button>} />
      ) : (
        <div className="flex min-h-full flex-col">
          <ul className="flex-1">
            {cartItems.map((item) => {
              const key = lineKey(item);
              const options = [item.size, item.color].filter(Boolean).join(', ');
              return (
                <li key={key} className="flex gap-3 border-b py-4 first:pt-0">
                  <ProductImage src={item.img} alt="" className="h-24 w-18 shrink-0 rounded-md" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug">{item.title}</p>
                    {options && <p className="text-sm text-muted">{options}</p>}
                    <p className="text-sm">{cedis(item.price)}</p>
                    <div className="mt-1 flex items-center gap-3">
                      <Quantity value={item.quantity} onChange={(value) => updateQuantity(key, value)} name={item.title} />
                      <button type="button" onClick={() => removeItem(key)} className="text-link min-h-11" aria-label={`Remove ${item.title}`}>Remove</button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="sticky -bottom-4 -mx-4 -mb-4 border-t bg-page p-4">
            {quote && <p className="mb-3 flex justify-between text-lg font-bold"><span>Total with delivery and tax</span><span className="whitespace-nowrap">{cedis(quote.total)}</span></p>}
            <button type="button" onClick={() => go('/cartpage')} className="btn btn-primary w-full">Go to cart</button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
