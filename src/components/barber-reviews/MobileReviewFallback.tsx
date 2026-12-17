import React, { useState } from 'react';
import {
  ArrowUpRight,
  BadgeCheck,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Star,
} from 'lucide-react';
import {
  SANDY_GOOGLE_REVIEWS_URL,
  TESTIMONIALS_SECTION_COPY,
  TestimonialItem,
} from '../../utils/testimonialsConfig';
import { GoogleIcon } from './GoogleIcon';

export interface MobileReviewFallbackProps {
  testimonials: readonly TestimonialItem[];
  onBookAppointment: () => void;
}

export const MobileReviewFallback: React.FC<MobileReviewFallbackProps> = ({
  testimonials,
  onBookAppointment,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const safeList = testimonials.length > 0 ? testimonials : [];
  const current = safeList[activeIndex % Math.max(1, safeList.length)];

  const {
    eyebrow,
    headlineLine1,
    headlineLine2,
    supportingDescription,
    experienceFinalCta,
  } = TESTIMONIALS_SECTION_COPY;

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + safeList.length) % safeList.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % safeList.length);
  };

  return (
    <section
      id={TESTIMONIALS_SECTION_COPY.sectionId}
      data-testid="testimonials-fallback-section"
      aria-label="07 / Client Stories — The Barber Chair Experience"
      className="relative w-full bg-[#171819] text-[#E8DDC8] py-20 sm:py-28 px-4 sm:px-8 overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#77795B]/35 to-transparent"
      />

      <div className="relative z-10 max-w-5xl mx-auto">
        {/* Preserved Section Header */}
        <header className="mb-12 sm:mb-16">
          <div className="mb-4 inline-flex items-center gap-3">
            <span aria-hidden="true" className="h-px w-8 bg-[#77795B]" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#989B74]">
              {eyebrow}
            </span>
          </div>

          <h2
            className="font-extrabold uppercase tracking-[-0.035em] leading-[0.94] text-[#E8DDC8] mb-5 text-balance"
            style={{ fontSize: 'clamp(2.2rem, 5.5vw, 4.8rem)' }}
          >
            <span className="block">
              THE <span className="text-[#77795B]">{headlineLine1.replace('THE ', '')}</span>
            </span>
            <span className="block">{headlineLine2}</span>
          </h2>

          <p className="max-w-md text-base text-[#E8DDC8]/78 leading-relaxed">
            &ldquo;{supportingDescription}&rdquo;
          </p>
        </header>

        {/* Lightweight Accessible Review Carousel */}
        {current && (
          <div className="rounded-[6px] border border-[#77795B]/45 bg-[#151618] p-6 sm:p-10 shadow-[0_24px_60px_rgba(0,0,0,0.75)] mb-12">
            <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-[#77795B]/20">
              <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#989B74]">
                {current.serviceTag}
              </span>
              {current.isRatingVerified && current.rating > 0 ? (
                <div
                  aria-label={`${current.rating} out of 5 stars`}
                  className="flex items-center gap-0.5"
                >
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < current.rating
                          ? 'fill-[#989B74] text-[#989B74]'
                          : 'text-[#77795B]/30'
                      }`}
                    />
                  ))}
                </div>
              ) : (
                <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#E8DDC8]/45">
                  Client Story
                </span>
              )}
            </div>

            <blockquote className="text-base sm:text-xl leading-relaxed text-[#E8DDC8]/92 mb-6">
              &ldquo;{current.quote}&rdquo;
            </blockquote>

            <div className="pt-4 border-t border-[#77795B]/20 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm sm:text-base font-semibold uppercase tracking-[0.06em] text-[#E8DDC8]">
                  {current.clientName}
                </p>
                {current.clientSubtitle && (
                  <p className="text-xs text-[#E8DDC8]/55 mt-0.5">
                    {current.clientSubtitle}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3">
                {current.source === 'Google Review' ? (
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.16em] text-[#E8DDC8]/80">
                    <GoogleIcon className="w-3.5 h-3.5 shrink-0" />
                    Google Review
                  </span>
                ) : current.isVerified ? (
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.16em] text-[#989B74]">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    {current.source}
                  </span>
                ) : (
                  <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#E8DDC8]/50">
                    Studio Guest
                  </span>
                )}

                <div className="flex items-center gap-2 ml-2">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous review"
                    className="inline-flex items-center justify-center w-10 h-10 rounded-[4px] border border-[#77795B]/45 bg-[#1c1d1f] text-[#E8DDC8] hover:border-[#989B74] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-mono tabular-nums text-[#E8DDC8]/65 px-1">
                    {activeIndex + 1}/{safeList.length}
                  </span>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next review"
                    className="inline-flex items-center justify-center w-10 h-10 rounded-[4px] border border-[#77795B]/45 bg-[#1c1d1f] text-[#E8DDC8] hover:border-[#989B74] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Stage 06 Final CTA */}
        <div className="rounded-[6px] border border-[#77795B]/35 bg-[#141517] p-8 sm:p-12 text-center">
          <h3
            className="font-extrabold uppercase tracking-[-0.035em] leading-[0.96] text-[#E8DDC8] mb-4"
            style={{ fontSize: 'clamp(1.85rem, 4.5vw, 3.2rem)' }}
          >
            <span className="block">{experienceFinalCta.headlineLine1}</span>
            <span className="block text-[#989B74] mt-1">
              {experienceFinalCta.headlineLine2}
            </span>
          </h3>
          <p className="text-sm sm:text-base text-[#E8DDC8]/75 mb-7">
            {experienceFinalCta.supportingText}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <a
              href={SANDY_GOOGLE_REVIEWS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-[4px] border border-[#77795B]/60 bg-[#1c1d1f] text-[#E8DDC8] text-xs font-mono font-semibold uppercase tracking-[0.16em]"
            >
              <GoogleIcon className="w-4 h-4 shrink-0" />
              <span>{experienceFinalCta.googleButtonText}</span>
              <ArrowUpRight className="w-4 h-4 text-[#989B74]" />
            </a>
            <button
              type="button"
              onClick={onBookAppointment}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-[4px] bg-[#77795B] text-[#E8DDC8] text-xs font-mono font-bold uppercase tracking-[0.16em] cursor-pointer"
            >
              <Calendar className="w-4 h-4" />
              <span>{experienceFinalCta.bookButtonText}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
