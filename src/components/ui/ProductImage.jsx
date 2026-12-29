import { useState } from 'react';
import noPhoto from '../../assets/kente/no-photo.webp';

// A product photo, or the shop's own drawing when the photo is missing or broken.
export default function ProductImage({ src, alt, className = '', eager = false }) {
  const [failed, setFailed] = useState(null);
  const missing = !src || failed === src;
  return (
    <img
      src={missing ? noPhoto : src}
      alt={missing && alt ? `${alt} (no photo yet)` : alt}
      onError={() => setFailed(src)}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      className={`bg-sunk object-cover ${className}`}
    />
  );
}
