// The shop's own details. Change them here and nowhere else in the website.
// The emails have one copy of their own: backend/config/brand.js
export const BRAND = Object.freeze({
  name: 'Afriqlove Kente Palace',
  phone: '0592197442',
  phoneLink: 'tel:+233592197442',
  whatsappLink: 'https://wa.me/233592197442',
  instagramLink: 'https://www.instagram.com/afriqlovekente.palace',
  tiktokLink: 'https://www.tiktok.com/@afriqlovekente.palace',
  socialHandle: '@afriqlovekente.palace',
  location: 'Bonwire, Ashanti, Ghana',
  sells: 'Quality, authentic Bonwire kente. Premium, custom and ready-made, for all occasions.',
  currency: 'GH₵',
});

// A WhatsApp link with the message already written. The customer still presses send.
export const whatsappWith = (message) => `${BRAND.whatsappLink}?text=${encodeURIComponent(message)}`;

// To a customer's own Ghana number, for the shop admin.
export const whatsappTo = (phone, message) => `https://wa.me/${String(phone).replace(/\D/g, '').replace(/^0/, '233')}?text=${encodeURIComponent(message)}`;

export const CUSTOM_ORDER_MESSAGE = `Hello ${BRAND.name}, I would like to order custom kente.

Colours:
Yards:
Event date:`;
