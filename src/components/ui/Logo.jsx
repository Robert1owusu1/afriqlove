import logo from '../../assets/afriqlove-logo.webp';
import { BRAND } from '../../brand';

// The lettering is dark, so in dark places it sits on white.
export default function Logo({ className = 'h-14' }) {
  return <img src={logo} alt={BRAND.name} width="569" height="318" className={`w-auto rounded-md dark:bg-white dark:p-1 ${className}`} />;
}
