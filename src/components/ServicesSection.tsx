import React, { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Clock3 } from 'lucide-react';
import {
  DEFAULT_GROOMING_SERVICES,
  GroomingServiceItem,
  Service3DObjectType,
  SERVICES_SECTION_COPY,
  SERVICE_ESTIMATES,
} from '../utils/servicesKinematics';
import { ServicesShowcaseScene } from './ServicesShowcaseScene';
import { ToolkitScene } from './ToolkitScene';
import './services.css';

// Engraved tool silhouettes share a 32-unit grid.
const toolPaths: Record<Service3DObjectType, string> = {
  scissors: 'M12 23a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm8 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0ZM11 20 26 4Q25 10 19 15M21 20 6 4Q7 10 13 15',
  razor: 'M5 26 23 8l3 3L8 29ZM22 9l-5-5L4 17l4 4M7 16l10-10M22 13l5-5',
  bottle: 'M12 9h8v4q4 2 4 6v9H8v-9q0-4 4-6ZM16 9V4m-5 0h11l3 2M8 19h16M8 25h16',
  dryer: 'M4 10 22 5a7 7 0 0 1 0 14L4 15ZM9 9v7m12 3-2 9h5l2-10M22 9a3 3 0 1 0 .01 0',
  skincare: 'M5 14h22v5H5ZM7 19v6q0 3 3 3h12q3 0 3-3v-6M9 14q-1-5 5-6t6-5q6 6 3 11M14 23h4',
  colorbowl: 'M3 17h26q-2 10-13 10T3 17ZM12 27v2h8v-2M12 17l-2-3 6-6 6 6-3 3m0-6 8-8M14 14l2-2',
};

export interface ServicesSectionProps {
  services?: readonly GroomingServiceItem[];
  glbModelOverrides?: Partial<Record<Service3DObjectType, string>>;
  onBookService: (service: GroomingServiceItem) => void;
}

export function ServicesSection({
  services = DEFAULT_GROOMING_SERVICES,
  glbModelOverrides,
  onBookService,
}: ServicesSectionProps) {
  const [index, setIndex] = useState(0);
  const [mobile, setMobile] = useState(false);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  React.useEffect(() => {
    const media = window.matchMedia('(max-width: 800px)');
    const refresh = () => setMobile(media.matches);
    refresh();
    media.addEventListener('change', refresh);
    return () => media.removeEventListener('change', refresh);
  }, []);

  if (!services.length) return null;
  const current = index % services.length;
  const active = services[current];
  const estimate = SERVICE_ESTIMATES[active.objectType];
  const words = active.title.split(' ');
  const step = (n: number) => setIndex((current + n + services.length) % services.length);

  return (
    <section id="services" data-testid="services-section" className="station" aria-label="Our services">
      <div className="station-stage">
        <div className="station-copy">
          <p className="station-label" data-testid="services-eyebrow">
            {SERVICES_SECTION_COPY.eyebrow}
          </p>
          <div key={active.id} className="station-reveal" aria-live="polite">
            <h2 data-testid="services-headline">
              {words.slice(0, -1).join(' ')} <span>{words.at(-1)}.</span>
            </h2>
            <p className="station-summary">{active.description}</p>
            <div className="station-price">
              <Clock3 size={20} aria-hidden="true" />
              {estimate.minutes} min
              <b>₹{estimate.price.toLocaleString('en-IN')}</b>
              <small>Estimated</small>
            </div>
            <button
              type="button"
              className="olive-plaque-btn station-book"
              onClick={() => onBookService(active)}
            >
              Book {estimate.label} <ArrowUpRight size={19} />
            </button>
          </div>
          <div className="station-nav">
            <button type="button" aria-label="Previous service" onClick={() => step(-1)}>
              <ArrowLeft size={18} />
            </button>
            <span>
              {active.number} / {String(services.length).padStart(2, '0')}
            </span>
            <button type="button" aria-label="Next service" onClick={() => step(1)}>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
        {glbModelOverrides ? (
          <div className="station-view">
            <ServicesShowcaseScene
              activeService={active}
              activeIndex={current}
              pointerX={0}
              pointerY={0}
              scrollProgress={0.5}
              isMobile={mobile}
              glbModelOverrides={glbModelOverrides}
            />
          </div>
        ) : (
          <ToolkitScene
            active={active.objectType}
            onSelect={(type) => {
              const next = services.findIndex((service) => service.objectType === type);
              if (next >= 0) setIndex(next);
            }}
          />
        )}
      </div>
      <div
        className="station-shelf"
        role="group"
        aria-label="Select a service"
        onTouchStart={(e) => {
          swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchEnd={(e) => {
          if (!swipe.current) return;
          const dx = e.changedTouches[0].clientX - swipe.current.x;
          const dy = e.changedTouches[0].clientY - swipe.current.y;
          swipe.current = null;
          if (Math.abs(dx) > Math.max(44, Math.abs(dy))) step(dx < 0 ? 1 : -1);
        }}
      >
        {services.map((service, i) => (
          <button
            key={service.id}
            type="button"
            aria-pressed={i === current}
            onClick={() => setIndex(i)}
          >
            <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor"
              strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
              <path d={toolPaths[service.objectType]} />
            </svg>
            <span>{SERVICE_ESTIMATES[service.objectType].label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
