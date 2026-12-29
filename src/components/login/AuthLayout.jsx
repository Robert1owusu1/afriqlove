import { Link } from 'react-router-dom';
import cloth from '../../assets/kente/sign-in-kente.webp';
import { BRAND } from '../../brand';
import usePageTitle from '../../hooks/usePageTitle';
import { OutLink } from '../ui/ContactLinks';
import Logo from '../ui/Logo';

// The frame around sign in, register, password and email pages.
export default function AuthLayout({ title, text, children }) {
  usePageTitle(title);
  return (
    <div className="grid min-h-dvh content-start lg:content-stretch lg:grid-cols-[2fr_3fr]">
      <div className="hidden bg-cover bg-center lg:block" style={{ backgroundImage: `url(${cloth})` }} aria-hidden="true" />
      <div className="kente-strip lg:hidden" aria-hidden="true" />
      <main className="mx-auto w-full max-w-md px-4 py-8">
        <Link to="/" className="inline-block rounded-md"><Logo className="h-24" /></Link>
        <h1 className="mt-7 text-4xl">{title}</h1>
        {text && <p className="mt-2 text-muted">{text}</p>}
        <div className="mt-6">{children}</div>
        <p className="mt-10 border-t pt-4 text-sm text-muted">
          <Link to="/" className="text-link inline-flex min-h-11 items-center">Back to the shop</Link>
          <span className="mx-2">or</span>
          <OutLink href={BRAND.whatsappLink} className="text-link inline-flex min-h-11 items-center">get help on WhatsApp</OutLink>
        </p>
      </main>
    </div>
  );
}

export const FormProblem = ({ children }) => (children ? <p role="alert" className="rounded-md bg-danger-soft p-4 font-semibold">{children}</p> : null);
