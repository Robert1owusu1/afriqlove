export const REGIONS = [
  'Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central', 'Eastern', 'Greater Accra', 'North East',
  'Northern', 'Oti', 'Savannah', 'Upper East', 'Upper West', 'Volta', 'Western', 'Western North',
];

// The server accepts 0 or +233 and nine digits. People also type dashes and spaces.
export const cleanPhone = (text) => String(text).replace(/[\s()-]/g, '').replace(/^(00)?233(?=\d{9}$)/, '+233');
export const isGhanaPhone = (text) => /^(\+233|0)\d{9}$/.test(cleanPhone(text));
export const isEmail = (text) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(text).trim());
