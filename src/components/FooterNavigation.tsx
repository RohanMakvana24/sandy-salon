import React from 'react';
import { ArrowUpRight, Calendar, MapPin, Phone } from 'lucide-react';
import {
  SALON_LOCATION_CONFIG,
  LOCATION_SECTION_COPY,
  FOOTER_NAV_LINKS,
  FooterNavLink,
} from '../utils/contactConfig';
import { IlluminatedFooterSignage } from './IlluminatedFooterSignage';

interface FooterNavigationProps {
  onNavigate?: (id: string) => void;
}

export const FooterNavigation: React.FC<FooterNavigationProps> = ({
  onNavigate,
}) => {
  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    item: FooterNavLink
  ) => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate(item.id);
      return;
    }
    if (typeof document !== 'undefined') {
      const target = document.getElementById(item.id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        window.history.replaceState(null, '', item.href);
      }
    }
  };

  const handleBookClick = () => {
    if (onNavigate) {
      onNavigate('booking');
      return;
    }
    if (typeof document !== 'undefined') {
      const target = document.getElementById('booking');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        window.history.replaceState(null, '', '#booking');
      }
    }
  };

  const whatsappDigits = SALON_LOCATION_CONFIG.whatsapp.replace(/\D/g, '');
  const phoneDigits = SALON_LOCATION_CONFIG.phone.replace(/[^\d+]/g, '');

  return (
    <div
      data-footer-reveal="nav-grid"
      className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#77795B]/25"
    >
      {/* Left Architectural Identity & Atelier Statement (lg:col-span-5) */}
      <div className="lg:col-span-5 pb-10 lg:pb-14 lg:pr-12 flex flex-col justify-between gap-8 lg:border-r border-[#77795B]/20">
        <div className="space-y-6">
          <IlluminatedFooterSignage
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          />

          <div className="space-y-3 pt-1">
            <p
              className="text-base sm:text-lg font-semibold tracking-[0.14em] text-[#E8DDC8] uppercase"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {LOCATION_SECTION_COPY.footerBrandTagline}
            </p>
            <p className="text-sm text-[#E8DDC8]/65 leading-relaxed max-w-md">
              {LOCATION_SECTION_COPY.footerBrandSub} A modern sanctuary dedicated
              to the discipline of precision barbering and bespoke gentleman&apos;s
              grooming in Rajkot.
            </p>
          </div>
        </div>

        {/* Atelier Address & Direct Reservation Action */}
        <div className="space-y-5 pt-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tracking-[0.18em] text-[#969972] uppercase">
            <span>{SALON_LOCATION_CONFIG.city}</span>
            <span aria-hidden="true">·</span>
            <span>{SALON_LOCATION_CONFIG.state}</span>
            <span aria-hidden="true">·</span>
            <span>{SALON_LOCATION_CONFIG.country}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{SALON_LOCATION_CONFIG.pincode}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleBookClick}
              className="olive-plaque-btn group inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-medium tracking-wide text-[#E8DDC8] whitespace-nowrap shrink-0 transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DDC8]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <Calendar className="w-4 h-4 text-[#E8DDC8] shrink-0" />
              <span>Reserve a Chair</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#E8DDC8]/80 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </button>

            <a
              href={SALON_LOCATION_CONFIG.googleMapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#77795B]/35 hover:border-[#E8DDC8]/55 bg-[#171819]/70 hover:bg-[#1e2022] text-xs sm:text-sm text-[#E8DDC8]/85 hover:text-[#E8DDC8] whitespace-nowrap shrink-0 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DDC8]"
            >
              <MapPin className="w-3.5 h-3.5 text-[#969972] shrink-0" />
              <span>Directions</span>
            </a>
          </div>
        </div>
      </div>

      {/* Right Split Architectural Directory (lg:col-span-7) */}
      <div className="lg:col-span-7 pt-10 lg:pt-0 lg:pl-12 pb-10 lg:pb-14 border-t lg:border-t-0 border-[#77795B]/20 flex flex-col justify-between gap-10">
        {/* Top Row: Two-Column Numbered Index Navigation */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#77795B]/20 pb-2.5">
            <h4 className="text-xs tracking-[0.22em] text-[#969972] uppercase font-medium">
              Atelier Directory
            </h4>
            <span className="text-xs text-[#E8DDC8]/45 tabular-nums">
              01 — 08
            </span>
          </div>

          <nav
            aria-label="Footer Section Navigation"
            className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1"
          >
            {FOOTER_NAV_LINKS.map((item, idx) => (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => handleNavClick(e, item)}
                className="group flex items-center justify-between py-2.5 border-b border-[#77795B]/15 hover:border-[#E8DDC8]/35 text-sm text-[#E8DDC8]/75 hover:text-[#E8DDC8] transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#E8DDC8]"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="text-[11px] font-mono tabular-nums text-[#969972]/80 group-hover:text-[#E8DDC8] transition-colors">
                    0{idx + 1}
                  </span>
                  <span
                    className="font-medium tracking-tight truncate group-hover:translate-x-1 transition-transform duration-200"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {item.label}
                  </span>
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#77795B]/60 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-[#E8DDC8] transition-all duration-200 shrink-0" />
              </a>
            ))}
          </nav>
        </div>

        {/* Bottom Row: Studio Hours & Direct Concierge Split */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-2">
          {/* Studio Hours */}
          <div className="space-y-3">
            <h4 className="text-xs tracking-[0.22em] text-[#969972] uppercase font-medium">
              Studio Hours
            </h4>
            <div className="space-y-2.5">
              {SALON_LOCATION_CONFIG.hoursBreakdown.map((slot) => (
                <div
                  key={slot.days}
                  className="flex items-baseline justify-between gap-4 text-xs sm:text-sm border-b border-[#77795B]/12 pb-2"
                >
                  <span className="text-[#E8DDC8]/60">{slot.days}</span>
                  <span className="font-mono text-[#E8DDC8] tabular-nums whitespace-nowrap">
                    {slot.hours}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#E8DDC8]/45 leading-relaxed">
              Kalawad Road, {SALON_LOCATION_CONFIG.landmark}
            </p>
          </div>

          {/* Direct Concierge */}
          <div className="space-y-3">
            <h4 className="text-xs tracking-[0.22em] text-[#969972] uppercase font-medium">
              Direct Concierge
            </h4>
            <div className="space-y-2.5 text-xs sm:text-sm">
              {SALON_LOCATION_CONFIG.phone && (
                <a
                  href={`tel:${phoneDigits}`}
                  className="group flex items-center justify-between gap-3 py-1.5 border-b border-[#77795B]/12 text-[#E8DDC8]/80 hover:text-[#E8DDC8] transition-colors"
                  aria-label={`Call salon at ${SALON_LOCATION_CONFIG.displayPhone}`}
                >
                  <span className="inline-flex items-center gap-2 text-[#E8DDC8]/55">
                    <Phone className="w-3.5 h-3.5 text-[#969972]" />
                    <span>Telephone</span>
                  </span>
                  <span className="font-mono tabular-nums group-hover:underline">
                    {SALON_LOCATION_CONFIG.displayPhone}
                  </span>
                </a>
              )}

              {SALON_LOCATION_CONFIG.whatsapp && (
                <a
                  href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                    "Hello Sandy Men's Salon, I would like to inquire about appointments."
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-3 py-1.5 border-b border-[#77795B]/12 text-[#E8DDC8]/80 hover:text-[#E8DDC8] transition-colors"
                  aria-label="Direct WhatsApp message (opens in new tab)"
                >
                  <span className="text-[#E8DDC8]/55">WhatsApp Concierge</span>
                  <span className="inline-flex items-center gap-1 text-[#969972] group-hover:text-[#E8DDC8] transition-colors">
                    <span>Message</span>
                    <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </span>
                </a>
              )}

              {SALON_LOCATION_CONFIG.instagramUrl &&
                SALON_LOCATION_CONFIG.instagramHandle && (
                  <a
                    href={SALON_LOCATION_CONFIG.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between gap-3 py-1.5 text-[#E8DDC8]/80 hover:text-[#E8DDC8] transition-colors"
                    aria-label={`Follow Sandy Men's Salon on Instagram at ${SALON_LOCATION_CONFIG.instagramHandle} (opens in new tab)`}
                  >
                    <span className="text-[#E8DDC8]/55">Instagram</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[#969972] group-hover:text-[#E8DDC8] transition-colors">
                      <span>{SALON_LOCATION_CONFIG.instagramHandle}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </span>
                  </a>
                )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
