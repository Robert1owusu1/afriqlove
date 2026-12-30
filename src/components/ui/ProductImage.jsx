import { useState } from 'react';

// Plain, so nobody mistakes it for a picture of the cloth.
const NO_PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect fill="#f4eee1" width="400" height="500"/><text x="200" y="255" font-family="sans-serif" font-size="22" fill="#6f5630" text-anchor="middle">Photo coming soon</text></svg>')}`;

// A product photo, or a plain note when the photo is missing or broken.
export default function ProductImage({ src, alt, className = '', eager = false }) {
  const [failed, setFailed] = useState(null);
  const missing = !src || failed === src;
  return (
    <img
      src={missing ? NO_PHOTO : src}
      alt={missing && alt ? `${alt} (no photo yet)` : alt}
      onError={() => setFailed(src)}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      className={`bg-sunk object-cover ${className}`}
    />
  );
}
