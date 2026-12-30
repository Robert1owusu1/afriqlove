import { FaArrowRight } from 'react-icons/fa';
import gown from '../../assets/kente/kente1.jpg';
import { BRAND, whatsappWith } from '../../brand';
import { OutLink } from '../ui/ContactLinks';

const OCCASIONS = [
  { name: 'Weddings', ask: 'a wedding' },
  { name: 'Graduation', ask: 'a graduation' },
  { name: 'Naming', ask: 'a naming ceremony' },
  { name: 'Festivals', ask: 'a festival' },
  { name: 'Funerals', ask: 'a funeral' },
];

// Each occasion opens WhatsApp with the question already written.
export default function Occasions() {
  return (
    <section className="container grid items-center gap-8 py-12 sm:grid-cols-2 sm:gap-14 sm:py-20">
      <div className="sm:order-2">
        <h2 className="text-3xl sm:text-4xl">Kente for every occasion</h2>
        <p className="mt-3 text-muted">Tell us what you are celebrating and we will help you choose.</p>
        <ul className="mt-6 border-t">
          {OCCASIONS.map(({ name, ask }) => (
            <li key={name} className="border-b">
              <OutLink href={whatsappWith(`Hello ${BRAND.name}, I am looking for kente for ${ask}.`)} className="group flex min-h-14 items-center justify-between text-lg font-semibold">
                <span className="group-hover:underline underline-offset-4">{name}</span>
                <span className="flex items-center gap-3 text-sm font-normal text-muted">Ask on WhatsApp<FaArrowRight aria-hidden="true" className="text-accent transition-transform group-hover:translate-x-1" /></span>
              </OutLink>
            </li>
          ))}
        </ul>
      </div>
      <img src={gown} alt="A smiling woman in a kente gown with red beadwork" width="735" height="1209" loading="lazy" className="mx-auto aspect-[4/5] w-full max-w-md rounded-3xl object-cover object-top" />
    </section>
  );
}
