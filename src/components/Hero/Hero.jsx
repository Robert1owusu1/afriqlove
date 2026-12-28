import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaPause, FaPlay, FaWhatsapp } from 'react-icons/fa';
import bigDay from '../../assets/kente/hero-big-day.webp';
import bonwire from '../../assets/kente/hero-bonwire-kente.webp';
import colours from '../../assets/kente/hero-your-colours.webp';
import { CUSTOM_ORDER_MESSAGE, whatsappWith } from '../../brand';
import { OutLink } from '../ui/ContactLinks';

const SLIDES = [
  { title: 'Authentic Bonwire kente', text: 'Quality kente from Bonwire, Ashanti. Premium, custom and ready-made.', button: 'Shop kente', image: bonwire, alt: 'Drawing of five folded kente cloths in a pile' },
  { title: 'Your colours, your cloth', text: 'Tell us your colours, how many yards and the date of your event.', button: 'Order custom kente', custom: true, image: colours, alt: 'Drawing of a kente cloth hanging above six spools of thread' },
  { title: 'Kente for your big day', text: 'Weddings, graduation, naming, festivals and funerals.', button: 'Shop kente', image: bigDay, alt: 'Drawing of two matching kente cloths hanging side by side' },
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
    <section aria-roledescription="carousel" aria-label="What we do" className="relative overflow-hidden bg-sunk">
      {/* The diamond behind the picture, as on the first version of the site. */}
      <div aria-hidden="true" className="absolute -right-[13rem] -top-[17rem] size-[34rem] rotate-45 rounded-3xl bg-gold/55 sm:-right-24 sm:-top-1/3 sm:size-[43rem] dark:bg-gold/25" />
      <div className="container relative grid">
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
              className={`col-start-1 row-start-1 grid items-center transition-opacity duration-700 sm:grid-cols-2 ${shown ? 'opacity-100' : 'opacity-0'}`}
            >
              <div className="order-2 pb-20 text-center sm:order-1 sm:py-24 sm:text-left">
                <Heading className="text-5xl lg:text-7xl">{slide.title}</Heading>
                <p className="mx-auto mt-4 max-w-md text-lg sm:mx-0">{slide.text}</p>
                {slide.custom
                  ? <OutLink href={whatsappWith(CUSTOM_ORDER_MESSAGE)} className="btn btn-primary mt-6 px-7 text-lg"><FaWhatsapp aria-hidden="true" />{slide.button}</OutLink>
                  : <Link to="/products" className="btn btn-primary mt-6 px-7 text-lg">{slide.button}</Link>}
              </div>
              <img
                src={slide.image}
                alt={slide.alt}
                width="760"
                height="760"
                loading={index === 0 ? 'eager' : 'lazy'}
                fetchPriority={index === 0 ? 'high' : 'low'}
                className="order-1 mx-auto size-64 object-contain py-4 sm:order-2 sm:size-full sm:max-h-[31rem]"
              />
            </div>
          );
        })}
        <div className="absolute inset-x-0 bottom-3 flex items-center justify-center sm:left-6 sm:right-auto">
          {SLIDES.map((slide, index) => (
            <button key={slide.title} type="button" onClick={() => { setCurrent(index); setPlaying(false); }} aria-label={`Show slide ${index + 1}: ${slide.title}`} aria-current={index === current ? 'true' : undefined} className="icon-btn">
              <span className={`h-3 rounded-full border-2 border-ink ${index === current ? 'w-7 bg-ink' : 'w-3'}`} />
            </button>
          ))}
          <button type="button" className="icon-btn" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Stop the slides' : 'Play the slides'}>{playing ? <FaPause size={13} /> : <FaPlay size={13} />}</button>
        </div>
      </div>
    </section>
  );
}
