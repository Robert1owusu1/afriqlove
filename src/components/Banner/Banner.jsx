import { FaCalendarAlt, FaPalette, FaRulerHorizontal, FaWhatsapp } from 'react-icons/fa';
import cloth from '../../assets/kente/custom-order.webp';
import { CUSTOM_ORDER_MESSAGE, whatsappWith } from '../../brand';
import { OutLink } from '../ui/ContactLinks';

const DETAILS = [
  { icon: FaPalette, name: 'Colours', text: 'Name them, or send a photo of what you have in mind.' },
  { icon: FaRulerHorizontal, name: 'Yards', text: 'Say how many, or tell us what you want to sew.' },
  { icon: FaCalendarAlt, name: 'Event date', text: 'So we can tell you what is possible in time.' },
];

export default function CustomOrders() {
  return (
    <section className="bg-sunk">
      <div className="container grid items-center gap-8 py-10 sm:grid-cols-2 sm:gap-12 sm:py-14">
        <img src={cloth} alt="Drawing of a gold, green, red and black kente cloth" width="900" height="640" loading="lazy" className="w-full rounded-md" />
        <div>
          <h2 className="text-4xl sm:text-5xl">Order kente made for you</h2>
          <p className="mt-3 text-muted">Send us three things on WhatsApp. We agree the details and the price with you there.</p>
          <dl className="mt-6 space-y-4">
            {DETAILS.map(({ icon: Icon, name, text }) => (
              <div key={name} className="grid grid-cols-[2.75rem_1fr] gap-x-4">
                <span className="row-span-2 flex size-11 items-center justify-center rounded-full bg-gold text-coal" aria-hidden="true"><Icon size={18} /></span>
                <dt className="font-semibold">{name}</dt>
                <dd className="text-muted">{text}</dd>
              </div>
            ))}
          </dl>
          <OutLink href={whatsappWith(CUSTOM_ORDER_MESSAGE)} className="btn btn-primary mt-7 w-full sm:w-auto"><FaWhatsapp aria-hidden="true" />Order custom kente</OutLink>
        </div>
      </div>
    </section>
  );
}
