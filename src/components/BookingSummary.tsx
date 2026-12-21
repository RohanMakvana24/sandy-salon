import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { BOOKING_SECTION_COPY, BookingState, SALON_CONFIG, estimateBooking } from '../utils/bookingConfig';
import { SERVICE_ESTIMATES } from '../utils/servicesKinematics';

export interface BookingSummaryProps {
  booking: BookingState;
  ready: boolean;
}

const FEED_SPEED = 230; // px of paper per second
const TEAR_AT = 90; // px of pull before the paper gives way
const rupees = (value: number) => '₹' + value.toLocaleString('en-IN');
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Decorative bars, stable for the same booking. */
function bars(seed: string) {
  let hash = 7;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  let x = 0;
  let path = '';
  while (x < 196) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    const width = 1 + ((hash >>> 24) % 3);
    path += `M${x} 0h${width}v40h-${width}z`;
    x += width + 1 + ((hash >>> 16) % 3);
  }
  return path;
}

/**
 * A ticket printer that prints the booking as it is made. The paper is anchored
 * at the slot: new lines push it up, removed lines wind it back in.
 */
export const BookingSummary: React.FC<BookingSummaryProps> = ({ booking, ready }) => {
  const { selectedServices, selectedDate, selectedTimeSlot, fullName, mobile, step } = booking;
  const estimate = estimateBooking(selectedServices);
  const date = selectedDate && new Date(selectedDate + 'T00:00:00')
    .toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  const root = useRef<HTMLElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const printed = useRef<HTMLDivElement>(null);
  const height = useRef(0);
  const started = useRef(false);
  const pull = useRef<{ y: number; x: number } | null>(null);
  const [printing, setPrinting] = useState(false);

  /** Feeds the paper from wherever it is now to fully printed. */
  const run = useCallback((from: number) => {
    const el = paper.current!;
    gsap.killTweensOf(el);
    if (reducedMotion() || Math.abs(from) < 1) {
      gsap.set(el, { y: 0, x: 0, rotation: 0 });
      setPrinting(false);
      return;
    }
    const duration = gsap.utils.clamp(0.3, 2.4, Math.abs(from) / FEED_SPEED);
    setPrinting(true);
    gsap.fromTo(el, { y: from, x: 0, rotation: 0 }, {
      y: 0,
      duration,
      // Thermal printers advance in small steps rather than gliding.
      ease: `steps(${Math.max(4, Math.round(Math.abs(from) / 5))})`,
      onComplete: () => setPrinting(false),
    });
  }, []);

  // Runs before paint whenever the printed lines change the ticket's height.
  useLayoutEffect(() => {
    const next = printed.current!.offsetHeight;
    const change = next - height.current;
    height.current = next;
    root.current!.style.setProperty('--ticket', `${next}px`);
    if (!started.current) gsap.set(paper.current, { y: next + 20 });
    else if (change) run(Number(gsap.getProperty(paper.current, 'y')) + change);
  });

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || started.current) return;
      started.current = true;
      observer.disconnect();
      run(height.current + 20);
    }, { threshold: 0.2 });
    observer.observe(feed.current!.parentElement!.querySelector('.pos-printer')!);
    // Late fonts and breakpoints change line heights without a render.
    const resize = new ResizeObserver(() => {
      height.current = printed.current!.offsetHeight;
      root.current!.style.setProperty('--ticket', `${height.current}px`);
    });
    resize.observe(printed.current!);
    const el = paper.current;
    return () => { observer.disconnect(); resize.disconnect(); gsap.killTweensOf(el); };
  }, [run]);

  /** Drops a torn copy, then prints the same ticket again. The booking is untouched. */
  const tear = useCallback((sideways = 40) => {
    const el = paper.current!;
    const offset = Number(gsap.getProperty(el, 'y'));
    if (!reducedMotion()) {
      const copy = el.cloneNode(true) as HTMLElement;
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelectorAll('[data-testid]').forEach(node => node.removeAttribute('data-testid'));
      copy.classList.add('pos-torn');
      feed.current!.append(copy);
      gsap.timeline({ onComplete: () => copy.remove() })
        .to(copy, { y: offset - 90, x: sideways * 0.4, rotation: sideways / 12, duration: 0.24, ease: 'power2.out' })
        .to(copy, { y: offset - 240, x: sideways * 2.4, rotation: sideways / 3.5, autoAlpha: 0, duration: 0.55, ease: 'power1.in' });
    }
    run(height.current + 20);
  }, [run]);

  const release = () => {
    if (!pull.current) return;
    pull.current = null;
    gsap.to(paper.current, { y: 0, x: 0, rotation: 0, duration: 0.5, ease: 'back.out(2.5)' });
  };

  return (
    <aside ref={root} className="pos-station" data-printing={printing || undefined}
      aria-label="Live appointment request summary" data-testid="booking-summary">
      <div className="pos-back" aria-hidden />
      <div ref={feed} className="pos-feed">
        <div
          ref={paper}
          className="pos-paper"
          onPointerDown={(event) => {
            // Touch keeps scrolling the page; the button tears there.
            if (event.pointerType === 'touch' || event.button || printing) return;
            gsap.killTweensOf(paper.current);
            event.currentTarget.setPointerCapture(event.pointerId);
            pull.current = { x: event.clientX, y: event.clientY };
          }}
          onPointerMove={(event) => {
            if (!pull.current) return;
            const up = pull.current.y - event.clientY;
            const side = event.clientX - pull.current.x;
            if (up > TEAR_AT) {
              pull.current = null;
              tear(gsap.utils.clamp(-90, 90, side || 40));
              return;
            }
            gsap.set(paper.current, { y: -Math.max(0, up) * 0.35, rotation: gsap.utils.clamp(-3, 3, side / 40) });
          }}
          onPointerUp={release}
          onPointerCancel={release}
        >
          <div ref={printed} className="pos-print">
            <div className="pos-brand">{SALON_CONFIG.salonName}</div>
            <p>Kalawad Road, Rajkot</p>
            <h3>Your Appointment</h3>
            <dl>
              <div className="pos-lines">
                <dt className="sr-only">Services</dt>
                <dd data-testid="summary-service">
                  {selectedServices.length
                    ? selectedServices.map(service => (
                      <div key={service.id}>
                        <span>{service.title}</span>
                        <span>{rupees(SERVICE_ESTIMATES[service.objectType].price)}</span>
                      </div>
                    ))
                    : <div>No service yet</div>}
                </dd>
              </div>
              {step > 1 && estimate && (
                <>
                  <div className="pos-total"><dt>Est. total</dt><dd>{rupees(estimate.price)}</dd></div>
                  <div><dt>Duration</dt><dd>{estimate.minutes} min</dd></div>
                </>
              )}
              {date && <div><dt>Date</dt><dd data-testid="summary-date">{date}</dd></div>}
              {selectedTimeSlot && <div><dt>Time</dt><dd data-testid="summary-time">{selectedTimeSlot}</dd></div>}
              {step === 3 && fullName.trim() && <div><dt>Client</dt><dd data-testid="summary-client">{fullName}</dd></div>}
              {step === 3 && mobile.trim() && <div><dt>Mobile</dt><dd data-testid="summary-mobile">{mobile}</dd></div>}
            </dl>
            {ready && (
              <div className="pos-ready">
                <svg aria-hidden viewBox="0 0 200 40" preserveAspectRatio="none">
                  <path fill="currentColor" d={bars(selectedDate + selectedTimeSlot + fullName)} />
                </svg>
                <strong>Ready to send</strong>
                <p>{BOOKING_SECTION_COPY.disclaimer}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="pos-printer">
        <div className="pos-lip" aria-hidden />
        <div className="pos-face">
          <div className="pos-lcd" role="status">
            <span>
              {estimate
                ? `${selectedServices.length} service${selectedServices.length > 1 ? 's' : ''} · ${estimate.minutes} min`
                : 'Select a service'}
            </span>
            <b>{rupees(estimate?.price ?? 0)}</b>
          </div>
          <div className="pos-controls">
            <span className="pos-badge" aria-hidden>sb</span>
            <button type="button" onClick={() => tear()} disabled={printing}>Tear off</button>
            <i className="pos-led" aria-hidden />
          </div>
        </div>
      </div>
    </aside>
  );
};
