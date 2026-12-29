import { Link } from 'react-router-dom';
import { FaMapMarkerAlt } from 'react-icons/fa';
import { BRAND } from '../../brand';
import { CONTACTS, OutLink } from '../ui/ContactLinks';
import Logo from '../ui/Logo';

const GROUPS = [
  { title: 'Shop', links: [['Shop Kente', '/products'], ['Trending kente', '/trendingproducts'], ['Best kente', '/topproducts'], ['Your cart', '/cartpage']] },
  { title: 'About', links: [['About Us', '/aboutus'], ['Contact Us', '/contactus'], ['Your profile', '/profile']] },
];
const link = 'inline-flex min-h-11 items-center gap-3 hover:underline underline-offset-4';

export default function Footer() {
  return (
    <footer className="dark-area mt-16 bg-coal text-cream">
      <div className="kente-strip" aria-hidden="true" />
      <div className="container grid grid-cols-2 gap-x-6 gap-y-10 py-10 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div className="col-span-2 lg:col-span-1">
          <Logo className="h-28" />
          <p className="mt-4 max-w-xs">{BRAND.sells}</p>
        </div>
        {GROUPS.map(({ title, links }) => (
          <nav key={title} aria-label={title}>
            <h2 className="mb-2 text-xl text-gold">{title}</h2>
            <ul>{links.map(([name, to]) => <li key={to}><Link to={to} className={link}>{name}</Link></li>)}</ul>
          </nav>
        ))}
        <div className="col-span-2 lg:col-span-1">
          <h2 className="mb-2 text-xl text-gold">Talk to us</h2>
          <ul className="sm:columns-2 lg:columns-1">
            <li><span className="inline-flex min-h-11 items-center gap-3"><FaMapMarkerAlt aria-hidden="true" />{BRAND.location}</span></li>
            {Object.values(CONTACTS).map(({ name, detail, href, icon: Icon }) => (
              <li key={name}><OutLink href={href} className={link}><Icon aria-hidden="true" /><span>{name}: {detail}</span></OutLink></li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
