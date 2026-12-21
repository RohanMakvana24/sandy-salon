import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, LocateFixed, Phone, Plus } from 'lucide-react';
import { useInView, useReducedMotion } from 'motion/react';
import { branches, closestBranch, pins } from '../utils/branches';
import { LOCATION_SECTION_COPY as copy } from '../utils/contactConfig';
import { makeCity } from './CityStage';
import './city-locator.css';

const formatPhone = (phone: string) => `${phone.slice(0, 5)} ${phone.slice(5)}`;

/** A model of Rajkot with a barber pole at every salon. Choose one and the camera goes there. */
export function ContactLocationSection() {
  const [index, setIndex] = useState(-1);
  const [status, setStatus] = useState('');
  const [pending, setPending] = useState(false);
  const [paths, setPaths] = useState<string[]>([]);
  const [flat, setFlat] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLButtonElement | null)[]>([]);
  const city = useRef<ReturnType<typeof makeCity> | null>(null);
  const lookup = useRef(0);
  const reduced = Boolean(useReducedMotion());
  const near = useInView(stage, { once: true, margin: '900px' });

  const choose = (next: number) => {
    lookup.current++;
    setPending(false);
    setStatus('');
    setIndex(next);
  };

  useEffect(() => {
    if (!near) return;
    const controller = new AbortController();
    try {
      city.current = makeCity({
        host: stage.current!,
        labels: labels.current.filter((label) => label !== null),
        reduced,
        onPick: choose,
        onLost: () => setFlat(true),
      });
    } catch {
      setFlat(true);
    }
    fetch('/rajkot-roads.json', { signal: controller.signal })
      .then((response) => response.json())
      .then((roads: string[]) => {
        setPaths(roads);
        city.current?.load(roads);
      })
      .catch(() => {
        // The poles, names and links work without the streets.
      });
    return () => {
      controller.abort();
      city.current?.dispose();
      city.current = null;
    };
  }, [near, reduced]);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else city.current?.select(index);
  }, [index]);

  useEffect(() => () => { lookup.current++; }, []);

  function nearest() {
    if (!navigator.geolocation) {
      setStatus('Your location is not available. Choose a salon from the list.');
      return;
    }
    const id = ++lookup.current;
    setPending(true);
    setStatus('Finding your nearest salon…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (lookup.current !== id) return;
        const result = closestBranch(coords.latitude, coords.longitude);
        choose(result.index);
        setStatus(`${branches[result.index].name} is closest, ${result.km.toFixed(1)} km away in a straight line.`);
      },
      () => {
        if (lookup.current !== id) return;
        setPending(false);
        setStatus('We could not get your location. Allow location access and try again, or choose a salon.');
      },
      { timeout: 9500, maximumAge: 60000 },
    );
  }

  return (
    <section id={copy.sectionId} className="city" aria-labelledby="city-title">
      <div ref={stage} className="city-stage" data-flat={flat || undefined}>
        {flat ? (
          <svg viewBox="-420 -400 840 800" aria-hidden>
            {paths.map((d, i) => <path key={i} d={d} strokeWidth={[0.9, 2, 4][i]} stroke={['#7c7f5c', '#b5a878', '#e3cf9b'][i]} />)}
            {pins.map(({ x, y }, i) => <circle key={i} cx={x} cy={-y} r={index === i ? 16 : 10} fill={index === i ? '#b4232a' : '#f6eedd'} />)}
          </svg>
        ) : (
          branches.map((branch, i) => (
            <button key={branch.name} ref={(el) => { labels.current[i] = el; }} type="button" tabIndex={-1} aria-hidden
              className="city-tag" data-on={index === i || undefined} onClick={() => choose(i)}>
              {branch.name}
            </button>
          ))
        )}
      </div>

      <div className="city-panel">
        <p className="city-eyebrow">{copy.eyebrow}</p>
        <h2 id="city-title">
          {copy.headlineLine1} <span>{copy.headlineLine2}</span>
        </h2>

        <ul>
          {branches.map((branch, i) => {
            const open = index === i;
            return (
              <li key={branch.name} data-open={open || undefined}>
                <h3>
                  <button type="button" aria-expanded={open} aria-controls={`salon-${i}`} onClick={() => choose(open ? -1 : i)}>
                    {branch.name} <Plus aria-hidden />
                  </button>
                </h3>
                <div id={`salon-${i}`} className="city-more" inert={!open}>
                  <div>
                    <p>{branch.address}, Rajkot</p>
                    <a className="city-go" target="_blank" rel="noopener noreferrer"
                      href={`https://www.google.com/maps/dir/?api=1&destination=${branch.lat},${branch.lng}`}>
                      Get directions <ArrowUpRight size={19} aria-hidden />
                    </a>
                    <a href={`tel:+91${branch.phone}`} aria-label={`Call ${branch.name}, ${formatPhone(branch.phone)}`}>
                      <Phone size={17} aria-hidden /> {formatPhone(branch.phone)}
                    </a>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <button type="button" className="city-near" onClick={nearest} disabled={pending}>
          <LocateFixed size={20} aria-hidden /> Find my nearest salon
        </button>
        <p role="status">{status}</p>
      </div>

      <small className="city-credit">
        <a href="https://openfreemap.org/">OpenFreeMap</a> © <a href="https://openmaptiles.org/">OpenMapTiles</a>{' '}
        <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
      </small>
    </section>
  );
}
