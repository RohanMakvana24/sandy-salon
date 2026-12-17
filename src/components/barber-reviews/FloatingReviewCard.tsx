import React from 'react';
import { Star, BadgeCheck } from 'lucide-react';
import { TestimonialItem } from '../../utils/testimonialsConfig';
import { GoogleIcon } from './GoogleIcon';

export interface FloatingReviewCardProps {
  item: TestimonialItem;
  index: number;
  cardRef: (el: HTMLDivElement | null) => void;
}

export const FloatingReviewCard: React.FC<FloatingReviewCardProps> = React.memo(
  ({ item, index, cardRef }) => {
    const showStars = Boolean(item.isRatingVerified && item.rating > 0);
    const showVerified = Boolean(item.isVerified);
    const isGoogleReview = item.source === 'Google Review';
    const formattedIndex = String(index + 1).padStart(2, '0');

    return (
      <div
        ref={cardRef}
        data-testid={`orbit-review-card-${index}`}
        role="article"
        aria-label={`Client review from ${item.clientName}`}
        className="group absolute left-1/2 top-1/2 w-[calc(100vw-2rem)] max-w-[360px] sm:max-w-[410px] lg:max-w-[435px] -translate-x-1/2 -translate-y-1/2 rounded-[5px] border border-[#77795B]/38 bg-[#141517]/94 text-[#E8DDC8] p-6 sm:p-8 shadow-[0_28px_72px_rgba(0,0,0,0.82)] ring-1 ring-inset ring-[#E8DDC8]/[0.05] will-change-transform pointer-events-auto select-text transition-[border-color,box-shadow] duration-300 data-[highlighted=true]:border-[#989B74]/90 data-[highlighted=true]:bg-[#17181b]/96 data-[highlighted=true]:shadow-[0_34px_88px_rgba(0,0,0,0.92),0_0_0_1px_rgba(152,155,116,0.34)]"
        style={{
          opacity: 0,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Top Metallic Edge Specular Highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#E8DDC8]/30 to-transparent"
        />

        {/* Architectural Corner Registration Ticks (visible when spotlighted) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 left-2 w-2.5 h-2.5 border-t border-l border-[#989B74]/0 transition-colors duration-300 group-data-[highlighted=true]:border-[#989B74]/75"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 right-2 w-2.5 h-2.5 border-b border-r border-[#989B74]/0 transition-colors duration-300 group-data-[highlighted=true]:border-[#989B74]/75"
        />

        {/* Header: Story Index, Service Context & Conditional Verified Rating */}
        <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-[#77795B]/20">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[10px] font-mono tabular-nums text-[#E8DDC8]/45 shrink-0">
              {formattedIndex}
            </span>
            <span aria-hidden="true" className="text-[#77795B]/50 text-[10px]">
              ·
            </span>
            <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.2em] text-[#989B74] truncate">
              {item.serviceTag}
            </span>
          </div>

          {showStars ? (
            <div
              aria-label={`${item.rating} out of 5 stars`}
              className="flex items-center gap-0.5 shrink-0"
            >
              {Array.from({ length: 5 }).map((_, starIdx) => (
                <Star
                  key={starIdx}
                  className={`w-3.5 h-3.5 ${
                    starIdx < item.rating
                      ? 'fill-[#989B74] text-[#989B74]'
                      : 'text-[#77795B]/30'
                  }`}
                />
              ))}
            </div>
          ) : (
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#E8DDC8]/45 shrink-0">
              Client Story
            </span>
          )}
        </div>

        {/* Editorial Quotation Accent & Review Copy */}
        <div className="mb-6">
          <span
            aria-hidden="true"
            className="block font-serif text-3xl leading-none text-[#989B74]/45 mb-2 select-none"
          >
            &ldquo;
          </span>
          <blockquote className="text-[14.5px] sm:text-[15.5px] lg:text-[16.5px] font-normal leading-[1.66] tracking-[0.005em] text-[#E8DDC8]/94">
            {item.quote}
          </blockquote>
        </div>

        {/* Attribution Footer */}
        <div className="pt-4 border-t border-[#77795B]/18 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm sm:text-[15px] font-semibold uppercase tracking-[0.08em] text-[#E8DDC8] truncate">
              {item.clientName}
            </p>
            {item.clientSubtitle && (
              <p className="text-xs text-[#E8DDC8]/55 mt-0.5 truncate">
                {item.clientSubtitle}
              </p>
            )}
          </div>

          <div className="text-right shrink-0">
            {isGoogleReview ? (
              <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.16em] text-[#E8DDC8]/80">
                <GoogleIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Google Review</span>
              </div>
            ) : showVerified ? (
              <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.16em] text-[#989B74]">
                <BadgeCheck className="w-3.5 h-3.5 text-[#989B74]" />
                <span>Verified Client</span>
              </div>
            ) : (
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#E8DDC8]/50">
                Studio Guest
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }
);

FloatingReviewCard.displayName = 'FloatingReviewCard';
