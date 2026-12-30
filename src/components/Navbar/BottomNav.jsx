import { NavLink } from 'react-router-dom';
import { FaBox, FaHome, FaUser, FaWhatsapp } from 'react-icons/fa';
import { FaCartShopping } from 'react-icons/fa6';
import { BRAND } from '../../brand';
import { useCart } from '../../Context/CartContext';
import { OutLink } from '../ui/ContactLinks';

const TABS = [
  { name: 'Home', to: '/', icon: FaHome },
  { name: 'Products', to: '/products', icon: FaBox },
  { name: 'WhatsApp', href: BRAND.whatsappLink, icon: FaWhatsapp },
  { name: 'Cart', to: '/cartpage', icon: FaCartShopping },
  { name: 'Profile', to: '/profile', icon: FaUser },
];

export default function BottomNav() {
  const { cartCount } = useCart();
  const style = 'flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs';
  const inside = (name, Icon, active) => (
    <>
      <span className={`relative rounded-lg px-4 py-1 ${active ? 'bg-gold/20' : ''}`}>
        <Icon size={20} aria-hidden="true" />
        {name === 'Cart' && cartCount > 0 && <span aria-hidden="true" className="absolute -top-1 right-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-700 px-1 text-[10px] font-bold text-white">{cartCount > 99 ? '99+' : cartCount}</span>}
      </span>
      {name}
    </>
  );
  return (
    <nav aria-label="Phone menu" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-page pb-[env(safe-area-inset-bottom)] text-muted lg:hidden">
      {TABS.map(({ name, to, href, icon }) => (href ? (
        <OutLink key={name} href={href} className={style}>{inside(name, icon, false)}</OutLink>
      ) : (
        <NavLink key={name} to={to} end className={({ isActive }) => `${style} ${isActive ? 'font-bold text-accent' : ''}`}>{({ isActive }) => inside(name, icon, isActive)}</NavLink>
      )))}
    </nav>
  );
}
