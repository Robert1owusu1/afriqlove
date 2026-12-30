import { Link } from 'react-router-dom';
import gown from '../../assets/kente/kente2.jpg';
import { BRAND } from '../../brand';
import usePageTitle from '../../hooks/usePageTitle';
import BrandName from '../ui/BrandName';
import { OutLink } from '../ui/ContactLinks';

// The frame around sign in, register, password and email pages: a dark form beside an amber picture.
// The dark class gives everything on the form side its dark colours, whichever theme is chosen.
export default function AuthLayout({ title, text, children }) {
  usePageTitle(title);
  return (
    <div className="dark flex min-h-dvh items-center bg-linear-to-br from-[#0f172a] via-[#1c1917] to-[#2a1810] text-ink sm:px-6 sm:py-8">
      <div className="mx-auto grid min-h-dvh w-full max-w-6xl overflow-hidden sm:min-h-0 sm:rounded-3xl sm:border sm:shadow-2xl lg:grid-cols-2">
        <main className="bg-linear-to-br from-[#1f2937] to-[#374151] px-5 py-8 sm:p-10">
          <Link to="/" className="inline-block rounded"><BrandName className="text-xl" /></Link>
          <h1 className="mt-8 text-3xl sm:text-4xl">{title}</h1>
          {text && <p className="mt-2 text-lg text-muted">{text}</p>}
          <div className="mt-7">{children}</div>
          <p className="mt-8 border-t border-control/50 pt-3 text-center text-sm text-muted">
            <Link to="/" className="text-link inline-flex min-h-11 items-center">Back to the shop</Link>
            <span className="mx-2">or</span>
            <OutLink href={BRAND.whatsappLink} className="text-link inline-flex min-h-11 items-center">get help on WhatsApp</OutLink>
          </p>
        </main>
        <div className="relative hidden flex-col items-center justify-center overflow-hidden bg-linear-to-br from-[#fbbf24] via-[#fea928] to-[#f97316] p-10 text-center text-coal lg:flex">
          <span aria-hidden="true" className="absolute -right-32 -top-32 size-64 rounded-full bg-white/20" />
          <span aria-hidden="true" className="absolute -bottom-24 -left-24 size-48 rounded-full bg-white/20" />
          <img src={gown} alt="" width="736" height="1252" className="relative aspect-[4/5] w-full max-w-sm rounded-2xl object-cover object-top shadow-2xl" />
          <p className="relative mt-8 text-3xl font-bold tracking-tight">Kente for every occasion</p>
          <p className="relative mt-2 text-lg">Premium, custom and ready-made, from Bonwire.</p>
        </div>
      </div>
    </div>
  );
}

export const FormProblem = ({ children }) => (children ? <p role="alert" className="rounded-md bg-danger-soft p-4 font-semibold">{children}</p> : null);
