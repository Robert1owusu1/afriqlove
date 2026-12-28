import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function ScrollToTop() {
  const { pathname } = useLocation();
  // The braces matter: newer browsers return a promise from scrollTo, which React would try to run later.
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}
