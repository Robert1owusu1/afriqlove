import { BRAND } from '../../brand';

// The Africa mark beside the shop's name, as text so it stays sharp in light and dark.
export default function BrandName({ className = 'text-xl sm:text-2xl lg:text-3xl' }) {
  return (
    <span className={`flex items-center gap-2 font-bold leading-tight tracking-tight ${className}`}>
      <img src="/apple-touch-icon.png" alt="" width="180" height="180" className="size-10 shrink-0 rounded" />
      <span>{BRAND.name}</span>
    </span>
  );
}
