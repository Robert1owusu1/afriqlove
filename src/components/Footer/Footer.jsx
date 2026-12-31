import { Link } from 'react-router-dom';
import { FaCreditCard, FaMapMarkerAlt, FaPalette, FaTruck } from 'react-icons/fa';
import pattern from '../../assets/website/footer-pattern.webp';
import { BRAND } from '../../brand';
import BrandName from '../ui/BrandName';
import { CONTACTS, OutLink } from '../ui/ContactLinks';

const FACTS = [[FaCreditCard, 'Mobile Money and card payments'], [FaTruck, 'Delivery in Ghana'], [FaPalette, 'Custom kente in your colours']];
const GROUPS = [
  { title: 'Shop', links: [['All Products', '/products'], ['Featured Kente', '/topproducts'], ['Trending Kente', '/trendingproducts'], ['Track your order', '/track']] },
  { title: 'Explore', links: [['About Us', '/aboutus'], ['Contact Us', '/contactus'], ['Delivery and payment', '/delivery'], ['Your profile', '/profile']] },
];
const link = 'inline-flex min-h-11 items-center gap-3 hover:text-gold lg:min-h-9';

export default function Footer() {
  return (
    <footer className="dark-area relative bg-coal bg-cover bg-bottom text-white" style={{ backgroundImage: `linear-gradient(rgb(26 22 17 / 0.96), rgb(26 22 17 / 0.9) 55%, rgb(26 22 17 / 0.72)), url(${pattern})` }}>
      <div className="container grid grid-cols-2 gap-x-8 gap-y-10 pb-10 pt-12 text-sm text-gray-200 lg:grid-cols-[1.7fr_0.9fr_0.9fr_1.4fr]">
        <div className="col-span-2 lg:col-span-1">
          <Link to="/" className="inline-block rounded text-white"><BrandName className="text-xl" /></Link>
          <p className="mt-4 max-w-sm leading-relaxed">{BRAND.sells}</p>
          <ul className="mt-5 space-y-3">
            {FACTS.map(([Icon, text]) => <li key={text} className="flex items-center gap-3"><Icon aria-hidden="true" className="text-gold" />{text}</li>)}
          </ul>
        </div>
        {GROUPS.map(({ title, links }) => (
          <nav key={title} aria-label={title}>
            <h2 className="mb-2 text-base tracking-normal text-white">{title}</h2>
            <ul>{links.map(([name, to]) => <li key={to}><Link to={to} className={link}>{name}</Link></li>)}</ul>
          </nav>
        ))}
        <div className="col-span-2 lg:col-span-1">
          <h2 className="mb-2 text-base tracking-normal text-white">Contact</h2>
          <ul>
            <li><span className="inline-flex min-h-11 items-center gap-3 lg:min-h-9"><FaMapMarkerAlt aria-hidden="true" className="text-gold" />{BRAND.location}</span></li>
            {Object.values(CONTACTS).map(({ name, detail, href, icon: Icon }) => (
              <li key={name}><OutLink href={href} className={link}><Icon aria-hidden="true" className="text-gold" /><span>{name}: {detail}</span></OutLink></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="container"><div className="flex flex-wrap items-center justify-between gap-x-6 border-t border-white/20 py-4 text-sm text-gray-200">
        <p>© {new Date().getFullYear()} {BRAND.name}</p>
        <Link to="/privacy" className="inline-flex min-h-11 items-center hover:text-gold">Privacy</Link>
      </div></div>
    </footer>
  );
}
