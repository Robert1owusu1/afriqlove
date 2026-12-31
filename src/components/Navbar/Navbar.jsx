import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { FaCaretDown, FaMoon, FaSun, FaTimes, FaUser } from 'react-icons/fa';
import { FaCartShopping } from 'react-icons/fa6';
import { HiMenuAlt3 } from 'react-icons/hi';
import { useCart } from '../../Context/CartContext';
import useLogout from '../../hooks/useLogout';
import { applyTheme, currentTheme } from '../../theme';
import CartDrawer from '../CartDrawer/CartDrawer';
import BrandName from '../ui/BrandName';
import SearchBox from './SearchBox';

const LINKS = [
  { name: 'Home', to: '/' },
  { name: 'All Products', to: '/products' },
  { name: 'Contact Us', to: '/contactus' },
  { name: 'About Us', to: '/aboutus' },
];
const TRENDING = [
  { name: 'Featured Kente', to: '/topproducts' },
  { name: 'Trending Kente', to: '/trendingproducts' },
];

const ThemeButton = () => {
  const [theme, setTheme] = useState(currentTheme);
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button type="button" className="flex min-h-11 items-center rounded-full" aria-label={`Use ${next} colours`} onClick={() => { applyTheme(next); setTheme(next); }}>
      <span className="flex h-6 w-12 rounded-full bg-gray-200 p-1 dark:bg-gray-700">
        <span className="flex size-4 items-center justify-center rounded-full bg-white text-amber-700 shadow-md transition-transform dark:translate-x-6 dark:bg-amber-400 dark:text-gray-900">{theme === 'dark' ? <FaMoon size={9} /> : <FaSun size={10} />}</span>
      </span>
    </button>
  );
};

const AccountMenu = ({ user }) => {
  const ref = useRef(null);
  const [logOut, busy] = useLogout();
  const close = () => { ref.current.open = false; };
  useEffect(() => {
    const outside = (event) => { if (!ref.current?.contains(event.target)) close(); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);
  const item = 'flex min-h-11 w-full items-center px-4 text-left hover:bg-sunk';
  return (
    <details
      ref={ref}
      className="relative"
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        close();
        ref.current.querySelector('summary').focus();
      }}
    >
      <summary className="flex min-h-11 list-none items-center gap-2 rounded-full bg-white/30 px-4 text-sm hover:bg-white/50 dark:bg-white/10 dark:hover:bg-white/20 [&::-webkit-details-marker]:hidden">
        <FaUser size={14} aria-hidden="true" />
        <span className="max-w-28 truncate font-semibold">{user.firstName || 'Account'}</span>
        <FaCaretDown aria-hidden="true" />
      </summary>
      <div className="panel absolute right-0 top-full z-40 mt-1 w-52 overflow-hidden py-1 shadow-lg">
        <Link to="/profile" onClick={close} className={item}>Profile</Link>
        <Link to="/profile?section=orders" onClick={close} className={item}>Orders</Link>
        {user.isAdmin && <Link to="/admin" onClick={close} className={item}>Manage shop</Link>}
        <button type="button" onClick={logOut} disabled={busy} className={item}>Sign out</button>
      </div>
    </details>
  );
};

export default function Navbar() {
  const { cartCount } = useCart();
  const { userInfo } = useSelector((state) => state.auth);
  const [cartOpen, setCartOpen] = useState(false);
  const { pathname, search } = useLocation();
  // The phone menu belongs to the page it was opened on, so it closes when the page changes.
  const place = pathname + search;
  const [openedOn, setOpenedOn] = useState('');
  const open = openedOn === place;

  return (
    <header className="sticky top-0 z-30 bg-page shadow-md">
      <div className="bg-gold/40">
        <div className="container flex min-h-15 items-center gap-2 py-2 sm:gap-4">
          <Link to="/" className="mr-auto min-w-0 rounded"><BrandName className="text-base min-[360px]:text-lg sm:text-2xl xl:text-3xl" /></Link>
          <div className="hidden w-52 transition-[width] duration-300 focus-within:w-72 lg:block"><SearchBox /></div>
          <button type="button" className="flex min-h-11 shrink-0 items-center rounded-full" onClick={() => setCartOpen(true)} aria-label={`Order, cart with ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}>
            <span className="relative flex h-9 items-center gap-3 rounded-full bg-linear-to-r from-gold to-amber px-3 text-gray-900 transition-shadow hover:shadow-md lg:px-4">
              <span className="hidden lg:block">Order</span><FaCartShopping size={19} />
              {cartCount > 0 && <span className="absolute -right-1 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-700 px-1 text-xs font-semibold text-white">{cartCount > 99 ? '99+' : cartCount}</span>}
            </span>
          </button>
          <div className="hidden lg:block">
            {userInfo ? <AccountMenu user={userInfo} /> : <Link to="/login" className="flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full bg-white/30 px-4 text-sm font-medium hover:bg-white/50 dark:bg-white/10 dark:hover:bg-white/20"><FaUser size={14} aria-hidden="true" />Sign in</Link>}
          </div>
          <ThemeButton />
          <button type="button" className="flex size-11 shrink-0 items-center justify-center rounded-full lg:hidden" onClick={() => setOpenedOn(open ? '' : place)} aria-expanded={open} aria-label="Menu">{open ? <FaTimes size={22} /> : <HiMenuAlt3 size={30} />}</button>
        </div>
      </div>

      <div className="container py-2 lg:hidden"><SearchBox /></div>

      <nav aria-label="Main" className="container hidden justify-center gap-4 lg:flex">
        {LINKS.map(({ name, to }) => (
          <NavLink key={to} to={to} end className={({ isActive }) => `flex min-h-11 items-center px-4 hover:text-accent ${isActive ? 'font-semibold text-accent' : ''}`}>{name}</NavLink>
        ))}
        <div className="group relative" onKeyDown={(event) => event.key === 'Escape' && document.activeElement.blur()}>
          <button type="button" aria-haspopup="true" className="flex min-h-11 items-center gap-1 px-4 group-hover:text-accent">Trending<FaCaretDown aria-hidden="true" className="transition-transform group-focus-within:rotate-180 group-hover:rotate-180" /></button>
          <div className="panel invisible absolute left-0 top-full z-40 w-48 p-2 opacity-0 shadow-xl transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
            {TRENDING.map(({ name, to }) => <Link key={to} to={to} onClick={(event) => event.currentTarget.blur()} className="flex min-h-11 items-center rounded-md px-3 hover:bg-gold/20">{name}</Link>)}
          </div>
        </div>
      </nav>

      {open && (
        <nav aria-label="Menu" className="container max-h-[calc(100dvh-11rem)] overflow-y-auto border-t pb-4 pt-2 lg:hidden">
          {[...LINKS, ...TRENDING, ...(userInfo ? [{ name: 'Profile and orders', to: '/profile' }, ...(userInfo.isAdmin ? [{ name: 'Manage shop', to: '/admin' }] : [])] : [{ name: 'Track your order', to: '/track' }])].map(({ name, to }) => (
            <NavLink key={to} to={to} end onClick={() => setOpenedOn('')} className={({ isActive }) => `flex min-h-12 items-center rounded-lg px-3 font-medium hover:bg-gold/15 ${isActive ? 'bg-gold/15 text-accent' : ''}`}>{name}</NavLink>
          ))}
          {!userInfo && <div className="mt-3 grid grid-cols-2 gap-3"><Link to="/login" className="btn btn-primary">Sign in</Link><Link to="/register" className="btn btn-outline">Create account</Link></div>}
        </nav>
      )}
      {cartOpen && <CartDrawer onClose={() => setCartOpen(false)} />}
    </header>
  );
}
