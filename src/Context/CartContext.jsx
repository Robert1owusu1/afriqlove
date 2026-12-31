import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react';
import { cartReducer, readCart, toCartItem } from '../cart';
import { REGIONS } from '../ghana';
import { countStep } from '../visits';

const STORAGE_KEY = 'cartItems';
const load = () => {
  try {
    return readCart(localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
};

// The region and discount code last until the tab closes, like the rest of what is typed at checkout.
const loadChoices = () => {
  try {
    const { region, code } = JSON.parse(sessionStorage.getItem('orderChoices')) ?? {};
    return { region: REGIONS.includes(region) ? region : '', code: typeof code === 'string' ? code : '' };
  } catch {
    return { region: '', code: '' };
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

  const [choices, setChoices] = useState(loadChoices);
  useEffect(() => {
    try {
      sessionStorage.setItem('orderChoices', JSON.stringify(choices));
    } catch {
      // Saving can be blocked. The page itself still remembers.
    }
  }, [choices]);
  const setRegion = useCallback((region) => setChoices((before) => (before.region === region ? before : { ...before, region })), []);
  const setCode = useCallback((code) => setChoices((before) => ({ ...before, code })), []);

  const refresh = useCallback((product) => dispatch({ type: 'refresh', product }), []);
  const value = useMemo(() => ({
    cartItems,
    cartCount: cartItems.reduce((count, item) => count + item.quantity, 0),
    region: choices.region,
    code: choices.code,
    setRegion,
    setCode,
    addToCart: (product) => {
      dispatch({ type: 'add', item: toCartItem(product) });
      countStep('cart', product.id);
    },
    removeItem: (index) => dispatch({ type: 'remove', index }),
    updateQuantity: (index, quantity) => dispatch({ type: 'quantity', index, quantity }),
    updateSize: (index, size) => dispatch({ type: 'size', index, size }),
    updateColor: (index, color) => dispatch({ type: 'color', index, color }),
    refresh,
    clearCart: () => { dispatch({ type: 'clear' }); setCode(''); },
  }), [cartItems, choices, refresh, setRegion, setCode]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
};
