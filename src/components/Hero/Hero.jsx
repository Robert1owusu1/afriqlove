import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaPause, FaPlay, FaWhatsapp } from 'react-icons/fa';
import gown from '../../assets/kente/kente2.jpg';
import rolls from '../../assets/kente/kente3.jpg';
import pattern from '../../assets/kente/kente5.jpg';
import { CUSTOM_ORDER_MESSAGE, whatsappWith } from '../../brand';
import { OutLink } from '../ui/ContactLinks';

const SLIDES = [
  { title: 'Authentic Bonwire kente', text: 'Quality kente from Bonwire, Ashanti. Premium, custom and ready-made.', image: rolls, alt: 'Three rolled kente cloths in gold, green and blue' },
  { title: 'Kente for your big day', text: 'Weddings, graduation, naming, festivals and funerals.', image: gown, alt: 'A woman in a fitted kente gown and a wine headwrap' },
  { title: 'Your colours, your cloth', text: 'Tell us your colours, how many yards and the date of your event.', image: pattern, alt: 'Kente cloth with red, green and gold diamonds' },
];
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Hero() {
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(() => !calm());

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setTimeout(() => setCurrent((index) => (index + 1) % SLIDES.length), 6000);
    return () => clearTimeout(timer);
  }, [playing, current]);

  return (
    <section aria-roledescription="carousel" aria-label="What we do" className="bg-sunk">
      <div className="container relative grid pb-16 sm:pb-0">
        {SLIDES.map((slide, index) => {
          const shown = index === current;
          const Heading = index === 0 ? 'h1' : 'h2';
          return (
            <div
              key={slide.title}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${SLIDES.length}`}
              // A slide must not leave while someone is on its button.
              onFocus={() => setPlaying(false)}
              inert={!shown}
              className={`col-start-1 row-start-1 grid items-center gap-7 transition-opacity sm:min-h-[37.5rem] duration-700 sm:grid-cols-2 sm:gap-12 ${shown ? 'opacity-100' : 'opacity-0'}`}
            >
              <div className="order-2 text-center sm:order-1 sm:text-left">
                <Heading className="text-3xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">{slide.title}</Heading>
                <p className="mx-auto mt-5 max-w-md leading-relaxed text-muted sm:mx-0">{slide.text}</p>
                <div className="mt-7 flex flex-wrap justify-center gap-3 sm:justify-start">
                  <Link to="/products" className="btn btn-primary rounded-full px-7">Shop Kente</Link>
                  <OutLink href={whatsappWith(CUSTOM_ORDER_MESSAGE)} className="btn btn-outline rounded-full px-7"><FaWhatsapp aria-hidden="true" />Order custom kente</OutLink>
                </div>
              </div>
              <img
                src={slide.image}
                alt={slide.alt}
                width="480"
                height="600"
                loading={index === 0 ? 'eager' : 'lazy'}
                fetchPriority={index === 0 ? 'high' : 'low'}
                className="order-1 mx-auto aspect-[4/5] w-full max-w-[300px] rounded-3xl border border-black/5 object-cover object-top shadow-2xl shadow-black/15 sm:order-2 sm:max-w-[420px] lg:max-w-[480px]"
              />
            </div>
          );
        })}
        <div className="absolute inset-x-0 bottom-3 flex items-center justify-center sm:bottom-4 sm:left-9 sm:right-auto">
          {SLIDES.map((slide, index) => (
            <button key={slide.title} type="button" onClick={() => { setCurrent(index); setPlaying(false); }} aria-label={`Show slide ${index + 1}: ${slide.title}`} aria-current={index === current ? 'true' : undefined} className="icon-btn">
              <span className={`h-2.5 rounded-full transition-all ${index === current ? 'w-7 bg-amber' : 'w-2.5 bg-control'}`} />
            </button>
          ))}
          <button type="button" className="icon-btn ml-2 rounded-full bg-surface shadow-sm" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Stop the slides' : 'Play the slides'}>{playing ? <FaPause size={12} /> : <FaPlay size={12} />}</button>
        </div>
      </div>
    </section>
  );
}
