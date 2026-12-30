import { CONTACTS, OutLink } from '../ui/ContactLinks';

export default function SeeNewClothFirst() {
  return (
    <section className="dark-area bg-coal text-cream">
      <div className="container flex flex-col items-center gap-6 py-12 text-center lg:flex-row lg:justify-between lg:text-left">
        <div>
          <h2 className="text-2xl sm:text-3xl">See new cloth first</h2>
          <p className="mt-2 text-cream/80">Follow us, or message us on WhatsApp to ask what is new.</p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          {[CONTACTS.whatsapp, CONTACTS.instagram, CONTACTS.tiktok].map(({ name, href, icon: Icon }) => (
            <OutLink key={name} href={href} className="btn btn-gold"><Icon aria-hidden="true" />{name}</OutLink>
          ))}
        </div>
      </div>
    </section>
  );
}
