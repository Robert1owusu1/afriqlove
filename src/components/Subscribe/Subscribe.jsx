import pattern from '../../assets/website/orange-pattern.jpg';
import { CONTACTS, OutLink } from '../ui/ContactLinks';

// The dark tint keeps the white words easy to read on the pattern.
export default function SeeNewClothFirst() {
  return (
    <section className="dark-area bg-orange-700 bg-cover bg-center text-white" style={{ backgroundImage: `linear-gradient(rgb(180 70 10 / 0.72), rgb(180 70 10 / 0.72)), url(${pattern})` }}>
      <div className="container py-12 text-center">
        <h2 className="mx-auto max-w-xl text-2xl sm:text-4xl">Be the first to see new kente</h2>
        <p className="mt-3 text-lg font-semibold">Follow us, or ask on WhatsApp what is new.</p>
        <div className="mx-auto mt-6 flex max-w-xl flex-col justify-center gap-3 sm:flex-row sm:gap-4">
          {[CONTACTS.whatsapp, CONTACTS.instagram, CONTACTS.tiktok].map(({ name, href, icon: Icon }) => (
            <OutLink key={name} href={href} className="btn flex-1 bg-white text-coal hover:bg-orange-50"><Icon aria-hidden="true" />{name}</OutLink>
          ))}
        </div>
      </div>
    </section>
  );
}
