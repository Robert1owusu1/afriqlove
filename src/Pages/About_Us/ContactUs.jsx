import { useState } from 'react';
import { FaMapMarkerAlt, FaWhatsapp } from 'react-icons/fa';
import { BRAND, whatsappWith } from '../../brand';
import { CONTACTS, OutLink } from '../../components/ui/ContactLinks';
import Field from '../../components/ui/Field';
import usePageTitle from '../../hooks/usePageTitle';

export default function ContactUs() {
  usePageTitle('Contact Us');
  const [form, setForm] = useState({ name: '', message: '' });
  const [errors, setErrors] = useState({});
  const [link, setLink] = useState('');
  const change = ({ target: { name, value } }) => {
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: undefined });
  };

  const submit = (event) => {
    event.preventDefault();
    const found = {
      ...(form.name.trim() ? {} : { name: 'Enter your name' }),
      ...(form.message.trim() ? {} : { message: 'Write your message' }),
    };
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return event.currentTarget.elements[first].focus();
    const address = whatsappWith(`Hello ${BRAND.name}, my name is ${form.name.trim()}.\n\n${form.message.trim()}`);
    setLink(address);
    window.open(address, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="container py-10 sm:py-14">
      <h1 className="text-3xl sm:text-4xl">Contact Us</h1>
      <p className="mt-2 text-muted">Call, send a message or write to us below.</p>
      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {Object.values(CONTACTS).map(({ name, detail, href, icon: Icon }) => (
              <li key={name}>
                <OutLink href={href} className="panel flex min-h-20 items-center gap-4 px-4 hover:bg-sunk">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-strong text-cream"><Icon size={19} aria-hidden="true" /></span>
                  <span className="min-w-0"><span className="block font-semibold">{name}</span><span className="block break-words text-sm text-muted">{detail}</span></span>
                </OutLink>
              </li>
            ))}
          </ul>
          <p className="mt-6 flex items-center gap-3"><FaMapMarkerAlt aria-hidden="true" />{BRAND.location}</p>
        </div>
        <form onSubmit={submit} noValidate className="panel space-y-5 p-5 sm:p-7">
          <h2 className="text-2xl">Write a message</h2>
          <p className="text-muted">The button opens WhatsApp with your message ready. Press send there.</p>
          <Field label="Your name" name="name" autoComplete="name" maxLength={100} value={form.name} onChange={change} error={errors.name} />
          <Field label="Message" name="message" as="textarea" maxLength={1000} value={form.message} onChange={change} error={errors.message} />
          <button type="submit" className="btn btn-primary w-full"><FaWhatsapp aria-hidden="true" />Continue on WhatsApp</button>
          {link && <p role="status" className="text-muted">Your message has not been sent yet. <OutLink href={link} className="text-link">Open WhatsApp</OutLink> if it did not open by itself.</p>}
        </form>
      </div>
    </div>
  );
}
