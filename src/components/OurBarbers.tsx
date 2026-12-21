import '@fontsource/cormorant-garamond/latin-600-italic.css';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useInView, useReducedMotion } from 'motion/react';
import { scrollToTarget } from '../utils/smoothScroll';
import { hangBadges } from './barberBadges';
import './our-barbers.css';

interface Barber {
  src: string;
  alt: string;
  /** Printed on the badge. Without a name it says "Barber". */
  name?: string;
  role?: string;
}

// Illustrative portraits, ready to replace with salon team photos and names.
const barbers: Barber[] = [
  'Smiling barber in a brown leather apron',
  'Barber with a salt-and-pepper beard in a black apron',
  'Barber holding shears in a dark green shirt',
  'Barber with a curled moustache in a white shirt',
  'Barber with round glasses and wavy hair',
  'Smiling silver-haired barber in an olive apron',
].map((alt, index) => ({ src: `/assets/barbers/profile-${index}.webp`, alt }));

/** The team's badges, hanging on their lanyards. */
export function OurBarbers() {
  const host = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'wait' | 'hung' | 'flat'>('wait');
  const reduced = Boolean(useReducedMotion());
  const near = useInView(host, { once: true, margin: '900px' });

  useEffect(() => {
    if (!near) return;
    const controller = new AbortController();
    hangBadges({
      host: host.current!,
      people: barbers,
      reduced,
      onReady: () => setMode('hung'),
      onLost: () => setMode('flat'),
    }, controller.signal).catch(() => {
      if (!controller.signal.aborted) setMode('flat');
    });
    return () => controller.abort();
  }, [near, reduced]);

  return (
    <section id="barbers" aria-labelledby="barbers-title" className="crew" data-mode={mode}>
      <div ref={host} className="crew-stage" />
      <ul className="crew-list">
        {barbers.map(({ src, alt, name }) => (
          <li key={src}><img src={src} alt={name ? `${name}. ${alt}` : alt} loading="lazy" decoding="async" /></li>
        ))}
      </ul>
      <div className="crew-foot">
        <h2 id="barbers-title">Our Barbers</h2>
        <div>
          <p>Behind every cut.</p>
          <a href="#booking" onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey) return;
            event.preventDefault();
            scrollToTarget('#booking');
          }}>
            Book a chair <ArrowUpRight size={20} aria-hidden />
          </a>
        </div>
      </div>
    </section>
  );
}
