import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { cartReducer, readCart, toCartItem } from '../cart';

const STORAGE_KEY = 'cartItems';
const load = () => {
  try {
    return readCart(localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
};

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cartItems, dispatch] = useReducer(cartReducer, undefined, load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Saving can be blocked. The cart still works until the page closes.
    }
  }, [cartItems]);

  const value = useMemo(() => ({
    cartItems,
    cartCount: cartItems.reduce((count, item) => count + item.quantity, 0),
    addToCart: (product) => dispatch({ type: 'add', item: toCartItem(product) }),
    removeItem: (key) => dispatch({ type: 'remove', key }),
    updateQuantity: (key, quantity) => dispatch({ type: 'quantity', key, quantity }),
    updateSize: (key, size) => dispatch({ type: 'size', key, size }),
    updateColor: (key, color) => dispatch({ type: 'color', key, color }),
    clearCart: () => dispatch({ type: 'clear' }),
  }), [cartItems]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
};
