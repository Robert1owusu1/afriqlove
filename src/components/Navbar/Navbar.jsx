import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { FaBars, FaMoon, FaSearch, FaShoppingBag, FaSun, FaTimes, FaUser } from 'react-icons/fa';
import { useCart } from '../../Context/CartContext';
import useLogout from '../../hooks/useLogout';
import { applyTheme, currentTheme } from '../../theme';
import CartDrawer from '../CartDrawer/CartDrawer';
import Logo from '../ui/Logo';
import SearchBox from './SearchBox';

const LINKS = [
  { name: 'Home', to: '/' },
  { name: 'Shop Kente', to: '/products' },
  { name: 'Contact Us', to: '/contactus' },
  { name: 'About Us', to: '/aboutus' },
  { name: 'Trending', to: '/trendingproducts' },
];

const ThemeButton = () => {
  const [theme, setTheme] = useState(currentTheme);
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button type="button" className="icon-btn" aria-label={`Use ${next} colours`} onClick={() => { applyTheme(next); setTheme(next); }}>
      {theme === 'dark' ? <FaSun size={18} /> : <FaMoon size={18} />}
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
      <summary className="icon-btn list-none gap-2 px-3 [&::-webkit-details-marker]:hidden">
        <FaUser size={18} aria-hidden="true" />
        <span className="max-w-28 truncate font-semibold">{user.firstName || 'Account'}</span>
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
  // The phone menu and search belong to the page they were opened on, so they close when it changes.
  const place = pathname + search;
  const [opened, setOpened] = useState({ place: '', what: '' });
  const open = opened.place === place ? opened.what : '';
  const toggle = (what) => setOpened({ place, what: open === what ? '' : what });

  return (
    <header className="sticky top-0 z-30 bg-page">
      <div className="container flex min-h-16 items-center gap-1 py-1.5 lg:gap-5">
        <Link to="/" className="mr-auto shrink-0 rounded-md lg:mr-0"><Logo className="h-12 lg:h-16" /></Link>
        <div className="mx-auto hidden w-full max-w-md lg:block"><SearchBox /></div>
        <button type="button" className="icon-btn lg:hidden" onClick={() => toggle('search')} aria-expanded={open === 'search'} aria-label="Search"><FaSearch size={18} /></button>
        <ThemeButton />
        <button type="button" className="icon-btn relative" onClick={() => setCartOpen(true)} aria-label={`Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}>
          <FaShoppingBag size={19} />
          {cartCount > 0 && <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-xs font-bold text-coal">{cartCount > 99 ? '99+' : cartCount}</span>}
        </button>
        <div className="hidden lg:block">
          {userInfo ? <AccountMenu user={userInfo} /> : <Link to="/login" className="btn btn-outline whitespace-nowrap">Sign in</Link>}
        </div>
        <button type="button" className="icon-btn lg:hidden" onClick={() => toggle('menu')} aria-expanded={open === 'menu'} aria-label="Menu">{open === 'menu' ? <FaTimes size={20} /> : <FaBars size={20} />}</button>
      </div>

      <nav aria-label="Main" className="container hidden justify-center gap-1 lg:flex">
        {LINKS.map(({ name, to }) => (
          <NavLink key={to} to={to} end className={({ isActive }) => `flex min-h-11 items-center border-b-3 px-4 font-semibold hover:border-control ${isActive ? 'border-gold!' : 'border-transparent'}`}>{name}</NavLink>
        ))}
      </nav>

      {open === 'search' && <div className="container pb-3 lg:hidden"><SearchBox autoFocus /></div>}
      {open === 'menu' && (
        <nav aria-label="Menu" className="container border-t pb-3 lg:hidden">
          {[...LINKS, ...(userInfo
            ? [{ name: 'Profile and orders', to: '/profile' }, ...(userInfo.isAdmin ? [{ name: 'Manage shop', to: '/admin' }] : [])]
            : [{ name: 'Sign in', to: '/login' }, { name: 'Create account', to: '/register' }])].map(({ name, to }) => (
            <NavLink key={to} to={to} end onClick={() => setOpened({ place: '', what: '' })} className={({ isActive }) => `flex min-h-12 items-center border-b px-1 text-lg ${isActive ? 'font-bold' : ''}`}>{name}</NavLink>
          ))}
        </nav>
      )}
      <div className="kente-strip" aria-hidden="true" />
      {cartOpen && <CartDrawer onClose={() => setCartOpen(false)} />}
    </header>
  );
}
