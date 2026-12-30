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
    <div className="bg-linear-to-br from-[#111827] via-black to-[#1f2937] sm:px-6 sm:py-16">
      <div className="mx-auto grid max-w-6xl gap-8 bg-linear-to-br from-[#26272b] to-[#2c3440] px-4 py-10 text-white sm:rounded-2xl sm:p-12 lg:grid-cols-2">
        <div className="dark-area">
          <h1 className="text-3xl text-[#facc15] sm:text-4xl">Get in Touch</h1>
          <p className="mt-4 text-gray-200">Do you have a question about our kente or a custom order? Call, send a message or write to us here.</p>
          <ul className="mt-5">
            {Object.values(CONTACTS).map(({ name, detail, href, icon: Icon }) => (
              <li key={name}><OutLink href={href} className="inline-flex min-h-11 items-center gap-3 hover:text-[#facc15]"><Icon size={17} aria-hidden="true" className="text-[#facc15]" />{name}: {detail}</OutLink></li>
            ))}
            <li className="flex min-h-11 items-center gap-3"><FaMapMarkerAlt size={17} aria-hidden="true" className="text-[#facc15]" />{BRAND.location}</li>
          </ul>
        </div>
        <form onSubmit={submit} noValidate className="panel text-ink space-y-5 border-0 p-5 sm:p-8">
          <h2 className="text-2xl">Send us a message</h2>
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
