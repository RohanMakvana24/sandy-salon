import React from 'react';
import { ArrowUp, Instagram } from 'lucide-react';
import { SALON_LOCATION_CONFIG } from '../utils/contactConfig';
import { scrollToTarget } from '../utils/smoothScroll';

export const FooterBottomBar = () => {
  const { instagramUrl, whatsapp } = SALON_LOCATION_CONFIG;
  return (
    <div className="salon-credit">
      <small>© {new Date().getFullYear()} Sandy Men’s Salon</small>
      <div className="flex gap-3">
        {instagramUrl && <a href={instagramUrl} aria-label="Instagram" target="_blank" rel="noopener noreferrer"><Instagram /></a>}
        {whatsapp && <a href={'https://wa.me/' + whatsapp.replace(/\D/g, '')} aria-label="WhatsApp" target="_blank" rel="noopener noreferrer">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 17a9.5 9.5 0 1 1 3 3l-5 1.5Z" stroke="currentColor" strokeWidth="1.8" />
            <path d="M8 7q1-1 2 0l1 2q.3.7-1 2 1 2 3.5 3l1.3-1.5 2.7 1.3q1 2-2 3C12 17.5 5 10.5 8 7" fill="currentColor" />
          </svg>
        </a>}
      </div>
      <button type="button" onClick={() => scrollToTarget(0, { offset: 0, duration: 1.2 })}>Back to top <ArrowUp size={18} /></button>
    </div>
  );
};
