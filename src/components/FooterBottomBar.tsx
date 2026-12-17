import React from 'react';
import { ArrowUp } from 'lucide-react';
import { SALON_LOCATION_CONFIG } from '../utils/contactConfig';
import { scrollToTarget } from '../utils/smoothScroll';

export const FooterBottomBar: React.FC = () => {
  const currentYear = new Date().getFullYear();

  const handleScrollTop = () => {
    scrollToTarget(0, { offset: 0, duration: 1.2 });
  };

  return (
    <div
      data-footer-reveal="bottom-bar"
      className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#E8DDC8]/55"
    >
      {/* Quiet Editorial Copyright & Location Colophon */}
      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2.5 gap-y-1 text-center sm:text-left tracking-wide">
        <span className="tabular-nums text-[#E8DDC8]/75">
          &copy; {currentYear} {SALON_LOCATION_CONFIG.salonName}
        </span>
        <span aria-hidden="true" className="text-[#77795B]">
          ·
        </span>
        <span>All Rights Reserved</span>
        <span aria-hidden="true" className="hidden sm:inline text-[#77795B]">
          ·
        </span>
        <span className="hidden sm:inline">
          {SALON_LOCATION_CONFIG.city}, {SALON_LOCATION_CONFIG.state}
        </span>
      </div>

      {/* Architectural Back to Top Action */}
      <button
        type="button"
        onClick={handleScrollTop}
        aria-label="Back to top of page"
        className="group inline-flex items-center gap-2.5 px-4 py-2 border border-[#77795B]/35 hover:border-[#E8DDC8]/60 bg-[#151618] hover:bg-[#77795B]/20 text-[#E8DDC8]/80 hover:text-[#E8DDC8] whitespace-nowrap shrink-0 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DDC8]"
      >
        <span className="text-[11px] tracking-[0.2em] uppercase font-medium">
          Back to Top
        </span>
        <span className="inline-flex items-center justify-center w-5 h-5 border border-[#77795B]/35 group-hover:border-[#E8DDC8]/45 transition-colors">
          <ArrowUp className="w-3 h-3 text-[#969972] group-hover:text-[#E8DDC8] group-hover:-translate-y-0.5 transition-transform duration-200" />
        </span>
      </button>
    </div>
  );
};
