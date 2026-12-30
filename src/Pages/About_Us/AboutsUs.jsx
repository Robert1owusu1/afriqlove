import { Link } from 'react-router-dom';
import { FaWhatsapp } from 'react-icons/fa';
import cloth from '../../assets/kente/kente3.jpg';
import { BRAND, CUSTOM_ORDER_MESSAGE, whatsappWith } from '../../brand';
import { CONTACTS, OutLink } from '../../components/ui/ContactLinks';
import usePageTitle from '../../hooks/usePageTitle';

const SELL = [
  ['Premium', 'Quality, authentic Bonwire kente.'],
  ['Custom', 'You choose the colours, the yards and the event date. We agree the order on WhatsApp.'],
  ['Ready-made', 'Choose it in the shop and order it online.'],
];
// The meanings traditionally given to the colours of kente.
const COLOURS = [
  ['Gold', '#ffd700', 'Royalty, wealth and glory'],
  ['Black', '#1a1a1a', 'Maturity and the spirit of the ancestors'],
  ['Green', '#228b22', 'Growth, harvest and renewal'],
  ['Blue', '#1e90ff', 'Peace, harmony and love'],
  ['Red', '#dc143c', 'Sacrifice and strong feeling'],
  ['White', '#ffffff', 'Purity and festive occasions'],
  ['Grey', '#808080', 'Healing and cleansing'],
  ['Maroon', '#800020', 'Mother earth and healing'],
];

export default function AboutUs() {
  usePageTitle('About Us');
  return (
    <>
      <section className="bg-linear-to-r from-[#111827] via-[#1f2937] to-black text-white">
        <div className="container py-16 text-center sm:py-20">
          <h1 className="text-4xl sm:text-5xl">About <span className="text-[#facc15]">{BRAND.name}</span></h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-gray-200">{BRAND.sells}</p>
        </div>
      </section>
      <section className="bg-soft">
        <div className="container grid items-center gap-8 py-14 sm:grid-cols-2 sm:gap-16 sm:py-16">
          <img src={cloth} alt="Three rolled kente cloths in gold, green and blue" width="570" height="714" className="aspect-[4/5] w-full rounded-2xl object-cover shadow-lg" />
          <div>
            <h2 className="text-3xl">Kente from Bonwire</h2>
            <p className="mt-4 max-w-prose text-lg">{BRAND.name} sells quality, authentic Bonwire kente for all occasions. You will find us in {BRAND.location}.</p>
            <p className="mt-4 max-w-prose text-lg">Buy ready-made cloth here in the shop, or tell us your colours and we will agree a custom order with you.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/products" className="btn btn-primary rounded-full px-7">Shop Kente</Link>
              <OutLink href={whatsappWith(CUSTOM_ORDER_MESSAGE)} className="btn btn-outline rounded-full px-7"><FaWhatsapp aria-hidden="true" />Order custom kente</OutLink>
            </div>
          </div>
        </div>
      </section>
      <section className="container py-14 text-center sm:py-16">
        <h2 className="text-3xl">The language of kente colours</h2>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">Each colour has a traditional meaning. Choose the ones that speak for you.</p>
        <ul className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {COLOURS.map(([name, colour, meaning]) => (
            <li key={name} className="rounded-2xl bg-soft-2 p-5 shadow-md">
              <span aria-hidden="true" className="mx-auto block size-14 rounded-full border-4 border-gray-300 dark:border-gray-500" style={{ backgroundColor: colour }} />
              <h3 className="mt-4 text-lg font-semibold text-accent">{name}</h3>
              <p className="mt-1 text-sm">{meaning}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="bg-soft">
        <div className="container py-14 text-center sm:py-16">
          <h2 className="text-3xl">What we sell</h2>
          <ul className="mt-10 grid gap-6 sm:grid-cols-3">
            {SELL.map(([name, text]) => <li key={name} className="panel p-6 shadow-md"><h3 className="text-xl font-semibold text-accent">{name}</h3><p className="mt-2">{text}</p></li>)}
          </ul>
          <h2 className="mt-14 text-3xl">Find us</h2>
          <ul className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {Object.values(CONTACTS).map(({ name, detail, href, icon: Icon }) => (
              <li key={name}><OutLink href={href} className="panel flex h-full flex-col items-center p-5 shadow-sm hover:shadow-md"><span aria-hidden="true" className="flex size-12 items-center justify-center rounded-full bg-gold/25"><Icon size={19} /></span><span className="mt-3 font-semibold">{name}</span><span className="mt-1 max-w-full text-sm text-muted wrap-anywhere">{detail}</span></OutLink></li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
