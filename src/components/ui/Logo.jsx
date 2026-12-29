import logo from '../../assets/afriqlove-logo.webp';
import { BRAND } from '../../brand';

// Always on its own cream, in dark mode too.
export default function Logo({ className = 'h-14' }) {
  return <img src={logo} alt={BRAND.name} width="569" height="318" className={`w-auto rounded-md bg-cream ${className}`} />;
}
