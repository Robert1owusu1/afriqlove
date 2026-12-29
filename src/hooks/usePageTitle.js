import { useEffect } from 'react';
import { BRAND } from '../brand';

export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${BRAND.name}` : `${BRAND.name} | Authentic Bonwire kente`;
  }, [title]);
}
