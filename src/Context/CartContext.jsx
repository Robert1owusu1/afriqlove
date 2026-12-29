import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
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

  const refresh = useCallback((product) => dispatch({ type: 'refresh', product }), []);
  const value = useMemo(() => ({
    cartItems,
    cartCount: cartItems.reduce((count, item) => count + item.quantity, 0),
    addToCart: (product) => dispatch({ type: 'add', item: toCartItem(product) }),
    removeItem: (index) => dispatch({ type: 'remove', index }),
    updateQuantity: (index, quantity) => dispatch({ type: 'quantity', index, quantity }),
    updateSize: (index, size) => dispatch({ type: 'size', index, size }),
    updateColor: (index, color) => dispatch({ type: 'color', index, color }),
    refresh,
    clearCart: () => dispatch({ type: 'clear' }),
  }), [cartItems, refresh]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
};
