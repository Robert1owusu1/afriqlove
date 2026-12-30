import { Link } from 'react-router-dom';
import { FaMapMarkerAlt } from 'react-icons/fa';
import { BRAND } from '../../brand';
import { CONTACTS, OutLink } from '../ui/ContactLinks';
import Logo from '../ui/Logo';

const GROUPS = [
  { title: 'Shop', links: [['Shop Kente', '/products'], ['Trending kente', '/trendingproducts'], ['Best kente', '/topproducts'], ['Your cart', '/cartpage']] },
  { title: 'Help', links: [['About Us', '/aboutus'], ['Contact Us', '/contactus'], ['Delivery and payment', '/delivery'], ['Privacy', '/privacy'], ['Your profile', '/profile']] },
];
const link = 'inline-flex min-h-11 items-center gap-3 hover:underline underline-offset-4';

export default function Footer() {
  return (
    <footer className="dark-area bg-coal text-cream">
      <div className="container grid grid-cols-2 gap-x-6 gap-y-10 py-12 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div className="col-span-2 lg:col-span-1">
          <Logo className="h-24 bg-white p-1" />
          <p className="mt-4 max-w-xs text-cream/80">{BRAND.sells}</p>
        </div>
        {GROUPS.map(({ title, links }) => (
          <nav key={title} aria-label={title}>
            <h2 className="mb-2 text-base text-gold">{title}</h2>
            <ul className="text-cream/80">{links.map(([name, to]) => <li key={to}><Link to={to} className={link}>{name}</Link></li>)}</ul>
          </nav>
        ))}
        <div className="col-span-2 lg:col-span-1">
          <h2 className="mb-2 text-base text-gold">Talk to us</h2>
          <ul className="text-cream/80 sm:columns-2 lg:columns-1">
            <li><span className="inline-flex min-h-11 items-center gap-3"><FaMapMarkerAlt aria-hidden="true" />{BRAND.location}</span></li>
            {Object.values(CONTACTS).map(({ name, detail, href, icon: Icon }) => (
              <li key={name}><OutLink href={href} className={link}><Icon aria-hidden="true" /><span>{name}: {detail}</span></OutLink></li>
            ))}
          </ul>
        </div>
      </div>
      <p className="container border-t border-cream/20 py-5 text-sm text-cream/70">© {new Date().getFullYear()} {BRAND.name}</p>
    </footer>
  );
}
