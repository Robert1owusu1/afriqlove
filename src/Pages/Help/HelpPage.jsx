import { FaWhatsapp } from 'react-icons/fa';
import { BRAND, whatsappWith } from '../../brand';
import { OutLink } from '../../components/ui/ContactLinks';
import usePageTitle from '../../hooks/usePageTitle';

// The frame around the pages that only explain something.
export default function HelpPage({ title, intro, sections, question }) {
  usePageTitle(title);
  return (
    <div className="container py-10 sm:py-14">
      <div className="max-w-3xl">
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        <p className="mt-4 text-lg text-muted">{intro}</p>
        {sections.map(({ name, body }) => (
          <section key={name} className="mt-8 border-t-4 border-gold pt-4">
            <h2 className="text-2xl">{name}</h2>
            <div className="mt-3 space-y-3">{body}</div>
          </section>
        ))}
        <OutLink href={whatsappWith(`Hello ${BRAND.name}, ${question}`)} className="btn btn-primary mt-10"><FaWhatsapp aria-hidden="true" />Ask us on WhatsApp</OutLink>
      </div>
    </div>
  );
}
