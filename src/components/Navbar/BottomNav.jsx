import { NavLink } from 'react-router-dom';
import { FaHome, FaInfoCircle, FaStore, FaUser, FaWhatsapp } from 'react-icons/fa';
import { BRAND } from '../../brand';
import { OutLink } from '../ui/ContactLinks';

const TABS = [
  { name: 'Home', to: '/', icon: FaHome },
  { name: 'Shop', to: '/products', icon: FaStore },
  { name: 'WhatsApp', href: BRAND.whatsappLink, icon: FaWhatsapp },
  { name: 'About', to: '/aboutus', icon: FaInfoCircle },
  { name: 'Profile', to: '/profile', icon: FaUser },
];

export default function BottomNav() {
  const style = 'flex min-h-16 flex-col items-center justify-center gap-1 border-t-3 text-xs';
  return (
    <nav aria-label="Phone menu" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-page pb-[env(safe-area-inset-bottom)] lg:hidden">
      {TABS.map(({ name, to, href, icon: Icon }) => (href ? (
        <OutLink key={name} href={href} className={`${style} border-transparent`}><Icon size={20} aria-hidden="true" />{name}</OutLink>
      ) : (
        <NavLink key={name} to={to} end className={({ isActive }) => `${style} ${isActive ? 'border-gold font-bold' : 'border-transparent'}`}><Icon size={20} aria-hidden="true" />{name}</NavLink>
      )))}
    </nav>
  );
}
