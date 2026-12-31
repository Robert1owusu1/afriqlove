import { Suspense, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { countStep } from '../visits';
import Footer from './Footer/Footer';
import BottomNav from './Navbar/BottomNav';
import Navbar from './Navbar/Navbar';
import { Loading } from './ui/States';

// The menu, footer and phone bar around every shop page. The space below keeps the phone bar off the footer.
export default function Layout() {
  useEffect(() => { countStep('visit'); }, []);
  return (
    <div className="flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
      <a href="#content" className="btn btn-gold absolute left-3 top-3 z-50 -translate-y-20 focus:translate-y-0">Skip to the page</a>
      <Navbar />
      <main id="content" tabIndex={-1} className="flex-1 outline-none">
        <Suspense fallback={<Loading />}><Outlet /></Suspense>
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
}
