import { useMemo } from 'react';
import { needsChoice, toOrderItems } from '../cart';
import { useCart } from '../Context/CartContext';
import { useGetQuoteQuery } from '../slices/ordersApiSlice';

// Asks the server what the cart costs. While a new answer is on its way, no old price is shown.
export default function useQuote() {
  const { cartItems, region, code } = useCart();
  const incomplete = cartItems.some(needsChoice);
  const items = useMemo(() => toOrderItems(cartItems), [cartItems]);
  const { currentData: quote, error, isFetching, refetch } = useGetQuoteQuery({ items, region, code }, { skip: items.length === 0 || incomplete });
  return { items, quote, error: isFetching ? undefined : error, isFetching, refetch, incomplete };
}
