import { Link } from 'react-router-dom';
import { FaWhatsapp } from 'react-icons/fa';
import cloth from '../../assets/kente/kente4.jpg';
import { BRAND, CUSTOM_ORDER_MESSAGE, whatsappWith } from '../../brand';
import { CONTACTS, OutLink } from '../../components/ui/ContactLinks';
import usePageTitle from '../../hooks/usePageTitle';

const SELL = [
  ['Premium kente', 'Quality, authentic Bonwire kente.'],
  ['Custom kente', 'You choose the colours, the yards and the event date. We agree the order on WhatsApp.'],
  ['Ready-made kente', 'Choose it in the shop and order it online.'],
];

export default function AboutUs() {
  usePageTitle('About Us');
  return (
    <>
      <section className="container grid items-center gap-8 py-10 sm:grid-cols-2 sm:gap-12 sm:py-14">
        <div>
          <h1 className="text-3xl sm:text-4xl">Kente from Bonwire</h1>
          <p className="mt-4 max-w-prose text-lg">{BRAND.name} sells quality, authentic Bonwire kente for all occasions. You will find us in {BRAND.location}.</p>
          <Link to="/products" className="btn btn-primary mt-6">Shop kente</Link>
        </div>
        <img src={cloth} alt="Three folded kente cloths in gold, green and wine" width="1080" height="810" className="aspect-[4/3] w-full rounded-3xl object-cover" />
      </section>
      <section className="bg-sunk">
        <div className="container py-10 sm:py-14">
          <h2 className="text-2xl sm:text-3xl">What we sell</h2>
          <dl className="mt-6 grid gap-6 sm:grid-cols-3 sm:gap-10">
            {SELL.map(([name, text]) => (
              <div key={name} className="border-t-4 border-gold pt-4">
                <dt className="font-bold text-2xl">{name}</dt>
                <dd className="mt-1 text-muted">{text}</dd>
              </div>
            ))}
          </dl>
          <OutLink href={whatsappWith(CUSTOM_ORDER_MESSAGE)} className="btn btn-outline mt-8"><FaWhatsapp aria-hidden="true" />Order custom kente</OutLink>
        </div>
      </section>
      <section className="container py-10 sm:py-14">
        <h2 className="text-2xl sm:text-3xl">Find us</h2>
        <ul className="mt-4 grid gap-x-10 sm:grid-cols-2">
          {Object.values(CONTACTS).map(({ name, detail, href, icon: Icon }) => (
            <li key={name} className="border-b"><OutLink href={href} className="flex min-h-14 items-center gap-4 hover:bg-sunk"><Icon size={20} aria-hidden="true" /><span className="font-semibold">{name}</span><span className="ml-auto min-w-0 truncate text-muted">{detail}</span></OutLink></li>
          ))}
        </ul>
      </section>
    </>
  );
}
