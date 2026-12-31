import { useRef, useState } from 'react';
import { FaChevronLeft, FaChevronRight, FaSearchPlus } from 'react-icons/fa';
import Dialog from '../../components/ui/Dialog';
import ProductImage from '../../components/ui/ProductImage';

const arrow = 'absolute top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-cream text-coal shadow-md hover:bg-white sm:flex';

// Swipe on phones, arrows and small photos on computers. Pressing the photo makes it bigger.
export default function Gallery({ photos, title }) {
  const strip = useRef(null);
  const [current, setCurrent] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const many = photos.length > 1;
  const name = (index) => (many ? `${title}, photo ${index + 1} of ${photos.length}` : title);
  const show = (index) => {
    const next = (index + photos.length) % photos.length;
    strip.current?.scrollTo({ left: next * strip.current.clientWidth });
    setCurrent(next);
  };
  return (
    <div className="min-w-0 self-start">
      <div className="relative overflow-hidden rounded-xl">
        <div ref={strip} onScroll={({ currentTarget: { scrollLeft, clientWidth } }) => setCurrent(Math.round(scrollLeft / clientWidth))} className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {photos.map((photo, index) => (
            <button key={photo} type="button" tabIndex={index === current ? 0 : -1} onClick={() => { setCurrent(index); setZoomed(true); }} className="w-full shrink-0 snap-center focus-visible:-outline-offset-4" aria-label={`Make ${name(index)} bigger`}>
              <ProductImage src={photo} alt={name(index)} eager={index === 0} className="aspect-[4/5] w-full" />
            </button>
          ))}
        </div>
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 flex size-11 items-center justify-center rounded-full bg-cream text-coal shadow-sm"><FaSearchPlus /></span>
        {many && (
          <>
            <button type="button" onClick={() => show(current - 1)} className={`${arrow} left-3`} aria-label="Photo before"><FaChevronLeft aria-hidden="true" /></button>
            <button type="button" onClick={() => show(current + 1)} className={`${arrow} right-3`} aria-label="Next photo"><FaChevronRight aria-hidden="true" /></button>
            <span className="absolute bottom-3 left-3 rounded-full bg-gray-900/80 px-3 py-1 text-sm font-semibold text-white">{current + 1} / {photos.length}</span>
          </>
        )}
      </div>
      {many && (
        <ul className="mt-3 grid grid-cols-5 gap-2">
          {photos.map((photo, index) => (
            <li key={photo}>
              <button type="button" onClick={() => show(index)} aria-label={`Show photo ${index + 1}`} aria-current={index === current ? 'true' : undefined} className={`block w-full overflow-hidden rounded-lg border-2 ${index === current ? 'border-amber' : 'border-transparent opacity-75 hover:opacity-100'}`}><ProductImage src={photo} alt="" className="aspect-square w-full" /></button>
            </li>
          ))}
        </ul>
      )}
      {zoomed && (
        <Dialog title={title} onClose={() => setZoomed(false)} wide>
          <div className="-m-4 max-h-[78dvh] overflow-auto" tabIndex={0} role="group" aria-label="Photo. Scroll to see all of it.">
            <ProductImage src={photos[current]} alt={name(current)} eager className="w-[170%] max-w-none sm:w-[135%]" />
          </div>
        </Dialog>
      )}
    </div>
  );
}
