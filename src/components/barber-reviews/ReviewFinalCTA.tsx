import React from 'react';
import { ArrowUpRight, Calendar } from 'lucide-react';
import {
  SANDY_GOOGLE_REVIEWS_URL,
  TESTIMONIALS_SECTION_COPY,
} from '../../utils/testimonialsConfig';
import { GoogleIcon } from './GoogleIcon';

export interface ReviewFinalCTAProps {
  visible: boolean;
  opacity: number;
  onBookAppointment: () => void;
}

export const ReviewFinalCTA: React.FC<ReviewFinalCTAProps> = ({
  visible,
  opacity,
  onBookAppointment,
}) => {
  const {
    headlineLine1,
    headlineLine2,
    supportingText,
    googleButtonText,
    bookButtonText,
  } = TESTIMONIALS_SECTION_COPY.experienceFinalCta;

  return (
    <div
      data-testid="review-final-cta"
      aria-hidden={!visible}
      className={`absolute inset-0 z-50 flex items-center justify-center px-4 sm:px-8 transition-transform duration-500 ${
        visible ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      style={{
        opacity,
        transform: `translate3d(0, ${(1 - opacity) * 22}px, 0)`,
      }}
    >
      {/* Subtle atmospheric obsidian radial scrim keeping the illuminated chair silhouette gently visible behind */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 60% at 50% 50%, rgba(15, 16, 18, 0.88) 0%, rgba(15, 16, 18, 0.62) 55%, rgba(15, 16, 18, 0.25) 100%)',
        }}
      />

      <div className="relative z-10 max-w-3xl w-full text-center flex flex-col items-center px-6 py-10 sm:px-14 sm:py-14 rounded-[6px] border border-[#77795B]/45 bg-[#131416]/86 shadow-[0_36px_96px_rgba(0,0,0,0.9)] ring-1 ring-inset ring-[#E8DDC8]/[0.06]">
        {/* Architectural Corner Registration Marks */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 left-3 w-3 h-3 border-t border-l border-[#989B74]/60"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 right-3 w-3 h-3 border-t border-r border-[#989B74]/60"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-3 w-3 h-3 border-b border-l border-[#989B74]/60"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 right-3 w-3 h-3 border-b border-r border-[#989B74]/60"
        />

        <div className="mb-6 inline-flex items-center gap-3">
          <span aria-hidden="true" className="h-px w-10 bg-[#77795B]/75" />
          <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.28em] text-[#989B74]">
            The Chair Awaits
          </span>
          <span aria-hidden="true" className="h-px w-10 bg-[#77795B]/75" />
        </div>

        <h3
          className="font-extrabold uppercase tracking-[-0.038em] leading-[0.94] text-[#E8DDC8] mb-5 text-balance"
          style={{ fontSize: 'clamp(2.2rem, 5.2vw, 4.35rem)' }}
        >
          <span className="block">{headlineLine1}</span>
          <span className="block text-[#989B74] mt-1">{headlineLine2}</span>
        </h3>

        <p className="max-w-md text-sm sm:text-base lg:text-lg text-[#E8DDC8]/80 leading-relaxed mb-9">
          {supportingText}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4 w-full sm:w-auto">
          <a
            href={SANDY_GOOGLE_REVIEWS_URL}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="read-google-reviews-btn"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-[5px] border border-[#77795B]/65 bg-[#1a1b1d] text-[#E8DDC8] text-xs sm:text-sm font-mono font-semibold uppercase tracking-[0.16em] whitespace-nowrap hover:border-[#989B74] hover:bg-[#222426] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DDC8]"
          >
            <GoogleIcon className="w-4 h-4 shrink-0" />
            <span>{googleButtonText}</span>
            <ArrowUpRight className="w-4 h-4 text-[#989B74]" />
          </a>

          <button
            type="button"
            onClick={onBookAppointment}
            data-testid="chair-experience-book-btn"
            className="olive-plaque-btn w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-[5px] text-[#E8DDC8] text-xs sm:text-sm font-mono font-bold uppercase tracking-[0.16em] whitespace-nowrap transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DDC8] cursor-pointer"
          >
            <Calendar className="w-4 h-4" />
            <span>{bookButtonText}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
