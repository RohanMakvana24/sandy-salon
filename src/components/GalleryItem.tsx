import React, { useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { GalleryPortfolioItem } from '../utils/galleryConfig';
import { getCutPortraitUrl } from './portfolio-3d/lookbookImages';

export interface GalleryItemProps {
  item: GalleryPortfolioItem;
  index: number;
  onOpenLightbox: (item: GalleryPortfolioItem) => void;
  onCursorMove: (x: number, y: number) => void;
  onCursorEnter: () => void;
  onCursorLeave: () => void;
}

export const GalleryItem: React.FC<GalleryItemProps> = React.memo(
  ({
    item,
    index,
    onOpenLightbox,
    onCursorMove,
    onCursorEnter,
    onCursorLeave,
  }) => {
    const cardRef = useRef<HTMLDivElement | null>(null);
    const [useFallback, setUseFallback] = useState(false);

    const imgSrc = useFallback
      ? item.imageUrl
      : getCutPortraitUrl(item.id, item.imageUrl);

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      onCursorMove(e.clientX, e.clientY);

      const card = cardRef.current;
      if (!card) return;

      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const rotateY = ((x - centerX) / centerX) * 3.5;
      const rotateX = -((y - centerY) / centerY) * 3.5;

      card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(
        2
      )}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.015, 1.015, 1.015)`;
    };

    const handlePointerLeave = () => {
      onCursorLeave();
      if (cardRef.current) {
        cardRef.current.style.transform =
          'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
      }
    };

    return (
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        aria-label={`Open fullscreen view: ${item.number} — ${item.title}`}
        data-testid={`gallery-item-${item.number}`}
        data-gallery-reveal="item"
        onClick={() => onOpenLightbox(item)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenLightbox(item);
          }
        }}
        onPointerEnter={onCursorEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`group relative overflow-hidden bg-[#191820] border-4 border-[#B8893E]/70 hover:border-[#E8DDC8] transition-all duration-300 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DDC8] cursor-pointer will-change-transform ${item.colSpanClass}`}
        style={{
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Aspect Ratio Container */}
        <div
          className={`relative w-full ${item.aspectRatioClass} overflow-hidden`}
        >
          <img
            src={imgSrc}
            alt={item.altText}
            loading={index < 2 ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => setUseFallback(true)}
            className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
          />

          {/* Subtle Warm Candlelit Scrim */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141319] via-[#141319]/30 to-transparent opacity-90 group-hover:opacity-75 transition-opacity duration-500"
          />

          {/* Top Quiet Identification Metadata (No Pills) */}
          <div className="absolute top-4 left-5 right-5 flex items-center justify-between z-10 text-[11px] font-mono uppercase tracking-[0.2em] text-[#E8DDC8]/85">
            <span className="tabular-nums">{item.number}</span>
            <span>{item.craftTag}</span>
          </div>

          {/* Bottom Editorial Content Overlay */}
          <div className="absolute bottom-0 inset-x-0 p-5 sm:p-7 z-10 flex flex-col justify-end">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#B8893E] mb-1">
              {item.categoryLabel}
            </p>

            <div className="flex items-end justify-between gap-4">
              <h3
                className="text-xl sm:text-2xl lg:text-[1.65rem] font-bold uppercase tracking-tight text-[#E8DDC8] transition-transform duration-300 group-hover:translate-x-1"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {item.title}
              </h3>

              <div
                aria-hidden="true"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#E8DDC8]/45 bg-[#141319]/75 text-[#E8DDC8] transition-all duration-300 group-hover:bg-[#E8DDC8] group-hover:text-[#141319]"
              >
                <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </div>

            <p className="mt-2 text-xs sm:text-sm text-[#E8DDC8]/75 leading-relaxed line-clamp-2">
              {item.description}
            </p>
          </div>
        </div>
      </div>
    );
  }
);

GalleryItem.displayName = 'GalleryItem';
