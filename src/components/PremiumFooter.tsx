import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'motion/react';
import { LOCATION_SECTION_COPY } from '../utils/contactConfig';
import { FooterNavigation } from './FooterNavigation';
import { FooterBottomBar } from './FooterBottomBar';
import { growHair } from './HairWord';
import './footer.css';

/** The name, grown in hair. The pointer is a pair of clippers, and the hair grows back. */
export const PremiumFooter = ({ onNavigate }: { onNavigate?: (id: string) => void }) => {
  const host = useRef<HTMLDivElement>(null);
  const tool = useRef<HTMLDivElement>(null);
  const [grown, setGrown] = useState(false);
  const reduced = Boolean(useReducedMotion());
  const near = useInView(host, { once: true, margin: '700px' });
  const brand = LOCATION_SECTION_COPY.oversizedBrandText;

  useEffect(() => {
    if (!near) return;
    const controller = new AbortController();
    growHair({ host: host.current!, tool: tool.current!, word: brand, reduced, onReady: () => setGrown(true) }, controller.signal)
      .catch(() => {
        // Without WebGL the plain letters stay.
      });
    return () => {
      controller.abort();
      setGrown(false);
    };
  }, [near, reduced, brand]);

  return (
    <footer className="salon-footer">
      <div ref={host} className="salon-hair" data-grown={grown || undefined}>
        <p className="salon-name">{brand}</p>
        <div ref={tool} className="salon-clippers" aria-hidden="true">
          <svg viewBox="0 0 64 190" width="64" height="190">
            <defs>
              <linearGradient id="clip-body"><stop stopColor="#0f100d" /><stop offset=".3" stopColor="#4a4b40" /><stop offset=".55" stopColor="#24251f" /><stop offset="1" stopColor="#0b0c09" /></linearGradient>
              <linearGradient id="clip-brass"><stop stopColor="#8a5c22" /><stop offset=".35" stopColor="#ffe3a3" /><stop offset="1" stopColor="#9a6a2c" /></linearGradient>
              <linearGradient id="clip-steel" x2="0" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor="#a5a59c" /></linearGradient>
            </defs>
            <path d={`M6 14${Array.from({ length: 13 }, (_, i) => `V2h2.4V11${i < 12 ? 'h1.8' : ''}`).join('')}V20H6Z`} fill="url(#clip-steel)" />
            <path d="M5 13h54l-4 17H9Z" fill="url(#clip-steel)" />
            <path d="M9 30h46l-3 9H12Z" fill="url(#clip-brass)" />
            <path d="M12 39h40c1 22-3 36-3 60 0 28 4 44 1 66-1 14-8 22-18 22s-17-8-18-22c-3-22 1-38 1-66 0-24-4-38-3-60Z" fill="url(#clip-body)" />
            <rect x="26" y="70" width="12" height="30" rx="6" fill="#0b0c09" />
            <rect x="27.5" y="72" width="9" height="13" rx="4.5" fill="url(#clip-brass)" />
            <text x="32" y="150" textAnchor="middle" fill="#e3b160" fontSize="17" fontWeight="700" fontFamily="Outfit">sb</text>
          </svg>
        </div>
      </div>
      <div className="salon-top">
        <p>Men’s Salon, Rajkot</p>
        <p>Give it a trim. It grows back.</p>
      </div>
      <FooterNavigation onNavigate={onNavigate} />
      <FooterBottomBar />
    </footer>
  );
};
