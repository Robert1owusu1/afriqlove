import { FaInstagram, FaPhoneAlt, FaTiktok, FaWhatsapp } from 'react-icons/fa';
import { BRAND } from '../../brand';

// Every way to reach the shop, in one place.
// eslint-disable-next-line react-refresh/only-export-components
export const CONTACTS = {
  phone: { name: 'Call', detail: BRAND.phone, href: BRAND.phoneLink, icon: FaPhoneAlt },
  whatsapp: { name: 'WhatsApp', detail: BRAND.phone, href: BRAND.whatsappLink, icon: FaWhatsapp },
  instagram: { name: 'Instagram', detail: BRAND.socialHandle, href: BRAND.instagramLink, icon: FaInstagram },
  tiktok: { name: 'TikTok', detail: BRAND.socialHandle, href: BRAND.tiktokLink, icon: FaTiktok },
};

// Opens WhatsApp and the social pages in a new tab, so the shop stays open.
export const OutLink = ({ href, children, ...props }) => (
  <a href={href} {...(href.startsWith('https:') ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...props}>{children}</a>
);
