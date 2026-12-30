import { FaCalendarAlt, FaCreditCard, FaPalette, FaRulerHorizontal, FaWhatsapp } from 'react-icons/fa';
import cloth from '../../assets/kente/kente4.jpg';
import { CUSTOM_ORDER_MESSAGE, whatsappWith } from '../../brand';
import { OutLink } from '../ui/ContactLinks';

const DETAILS = [
  { icon: FaPalette, text: 'Your own colours, or a photo of what you have in mind', tint: 'bg-[#fbeacb] dark:bg-amber-900/40 dark:text-amber-200' },
  { icon: FaRulerHorizontal, text: 'As many yards as you need', tint: 'bg-orange-100 dark:bg-orange-900/40 dark:text-orange-200' },
  { icon: FaCalendarAlt, text: 'Planned around the date of your event', tint: 'bg-green-100 dark:bg-green-900/40 dark:text-green-200' },
  { icon: FaCreditCard, text: 'Mobile Money and card payments in the shop', tint: 'bg-yellow-100 dark:bg-yellow-900/40 dark:text-yellow-200' },
];

export default function CustomOrders() {
  return (
    <section className="container grid items-center gap-8 py-12 sm:min-h-[34rem] sm:grid-cols-2 sm:gap-6">
      <img src={cloth} alt="Three folded kente cloths in gold, green and wine" width="1080" height="810" loading="lazy" className="mx-auto h-[350px] w-full max-w-[400px] rounded-xl object-cover shadow-[-10px_10px_24px_rgba(0,0,0,0.45)]" />
      <div className="flex flex-col gap-6">
        <h2 className="text-3xl sm:text-4xl">Bonwire kente, made for you</h2>
        <p className="max-w-prose text-muted">Tell us your colours, your yards and your event date on WhatsApp. We agree the details and the price with you there.</p>
        <ul className="flex flex-col gap-4">
          {DETAILS.map(({ icon: Icon, text, tint }) => (
            <li key={text} className="flex items-center gap-4"><span aria-hidden="true" className={`flex size-12 shrink-0 items-center justify-center rounded-full shadow-xs ${tint}`}><Icon size={17} /></span>{text}</li>
          ))}
        </ul>
        <OutLink href={whatsappWith(CUSTOM_ORDER_MESSAGE)} className="btn btn-primary w-full rounded-full px-7 sm:w-fit"><FaWhatsapp aria-hidden="true" />Order custom kente</OutLink>
      </div>
    </section>
  );
}
