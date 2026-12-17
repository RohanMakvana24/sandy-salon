import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { GalleryPortfolioItem } from '../utils/galleryConfig';
import { setSmoothScrollLocked } from '../utils/smoothScroll';
import { getCutPortraitUrl } from './portfolio-3d/lookbookImages';

export interface GalleryLightboxProps {
  item: GalleryPortfolioItem | null;
  items: readonly GalleryPortfolioItem[];
  isOpen: boolean;
  onClose: () => void;
  onNext: () => void;
  onPrev: () => void;
}

export const GalleryLightbox: React.FC<GalleryLightboxProps> = ({
  item,
  items,
  isOpen,
  onClose,
  onNext,
  onPrev,
}) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    setSmoothScrollLocked(true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    dialogRef.current?.focus();

    return () => {
      document.body.style.overflow = prevOverflow;
      setSmoothScrollLocked(false);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, onNext, onPrev]);

  if (!isOpen || !item) return null;

  const currentIndex = items.findIndex((i) => i.id === item.id);
  const counterText = `${String(currentIndex + 1).padStart(2, '0')} / ${String(
    items.length
  ).padStart(2, '0')}`;

  const imgSrc =
    failedId === item.id
      ? item.imageUrl
      : getCutPortraitUrl(item.id, item.imageUrl);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const diff = e.changedTouches[0].clientX - touchStartXRef.current;
    if (diff > 50) {
      onPrev();
    } else if (diff < -50) {
      onNext();
    }
    touchStartXRef.current = null;
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Fullscreen preview: ${item.title}`}
      tabIndex={-1}
      data-testid="gallery-lightbox"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18161E]/96 backdrop-blur-xl p-4 sm:p-8 outline-none"
    >
      {/* Top Controls Bar */}
      <div className="absolute top-4 sm:top-8 inset-x-4 sm:inset-x-8 flex items-center justify-between z-20">
        <div className="flex items-center gap-3 text-xs font-mono uppercase tracking-[0.22em]">
          <span className="text-[#B8893E]">{item.categoryLabel}</span>
          <span aria-hidden="true" className="text-[#E8DDC8]/40">
            ·
          </span>
          <span
            data-testid="lightbox-counter"
            className="text-[#E8DDC8] tabular-nums"
          >
            {counterText}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close fullscreen preview"
          data-testid="lightbox-close"
          className="p-2.5 rounded-full border border-[#E8DDC8]/35 bg-[#18161E]/85 text-[#E8DDC8] hover:border-[#E8DDC8] hover:bg-[#E8DDC8] hover:text-[#18161E] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DDC8] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Framed Portrait Container */}
      <div className="relative max-w-4xl max-h-[82vh] w-full flex flex-col items-center justify-center">
        <div className="p-2 sm:p-3 bg-[#B8893E] shadow-[0_28px_72px_rgba(0,0,0,0.85)]">
          <img
            src={imgSrc}
            alt={item.altText}
            onError={() => setFailedId(item.id)}
            className="max-h-[62vh] w-auto max-w-full object-contain block"
          />
        </div>

        {/* Editorial Caption Bar */}
        <div className="mt-5 w-full text-center max-w-2xl px-4">
          <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#B8893E] mb-1">
            {item.craftTag}
          </p>
          <h3
            data-testid="lightbox-title"
            className="text-xl sm:text-2xl font-bold uppercase tracking-[0.04em] text-[#E8DDC8]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {item.number} — {item.title}
          </h3>
          <p className="mt-1.5 text-xs sm:text-sm text-[#E8DDC8]/75 leading-relaxed">
            {item.description}
          </p>
        </div>
      </div>

      {/* Previous Button */}
      <button
        type="button"
        onClick={onPrev}
        aria-label="Previous portfolio item"
        data-testid="lightbox-prev"
        className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 p-3 sm:p-3.5 rounded-full border border-[#E8DDC8]/35 bg-[#18161E]/80 text-[#E8DDC8] hover:border-[#E8DDC8] hover:bg-[#E8DDC8] hover:text-[#18161E] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DDC8] cursor-pointer"
      >
        <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
      </button>

      {/* Next Button */}
      <button
        type="button"
        onClick={onNext}
        aria-label="Next portfolio item"
        data-testid="lightbox-next"
        className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 p-3 sm:p-3.5 rounded-full border border-[#E8DDC8]/35 bg-[#18161E]/80 text-[#E8DDC8] hover:border-[#E8DDC8] hover:bg-[#E8DDC8] hover:text-[#18161E] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DDC8] cursor-pointer"
      >
        <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
      </button>
    </div>
  );
};
