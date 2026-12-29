import festival from '../../assets/kente/occasion-festival.webp';
import funeral from '../../assets/kente/occasion-funeral.webp';
import graduation from '../../assets/kente/occasion-graduation.webp';
import naming from '../../assets/kente/occasion-naming.webp';
import wedding from '../../assets/kente/occasion-wedding.webp';
import { BRAND, whatsappWith } from '../../brand';
import { OutLink } from '../ui/ContactLinks';

const OCCASIONS = [
  { name: 'Weddings', image: wedding, ask: 'a wedding' },
  { name: 'Graduation', image: graduation, ask: 'a graduation' },
  { name: 'Naming', image: naming, ask: 'a naming ceremony' },
  { name: 'Festivals', image: festival, ask: 'a festival' },
  { name: 'Funerals', image: funeral, ask: 'a funeral' },
];

// Five cloths hanging from one rail. Each opens WhatsApp with the occasion already written.
export default function Occasions() {
  return (
    <section className="container py-10 sm:py-14">
      <h2 className="text-4xl sm:text-5xl">Kente for every occasion</h2>
      <p className="mt-2 text-muted">Choose an occasion to ask about it on WhatsApp.</p>
      <div className="mt-8 border-t-[10px] border-[#6e4522] max-sm:-mr-4 max-sm:rounded-l-full sm:rounded-full" aria-hidden="true" />
      <ul className="flex snap-x gap-4 overflow-x-auto pb-3 max-sm:-mr-4 max-sm:pr-4 sm:grid sm:grid-cols-5 sm:gap-5 sm:overflow-visible">
        {OCCASIONS.map(({ name, image, ask }) => (
          <li key={name} className="w-36 shrink-0 snap-start sm:w-auto">
            <OutLink href={whatsappWith(`Hello ${BRAND.name}, I am looking for kente for ${ask}.`)} className="block rounded-b-md px-1 text-center">
              <img src={image} alt="" width="360" height="460" loading="lazy" className="w-full" />
              <span className="flex min-h-11 items-center justify-center font-display text-xl underline decoration-gold decoration-2 underline-offset-4 sm:text-2xl">{name}</span>
            </OutLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
