import React from 'react';
import {
  GALLERY_CATEGORIES,
  GalleryCategory,
  GalleryCategoryId,
} from '../utils/galleryConfig';

export interface GalleryFiltersProps {
  categories?: readonly GalleryCategory[];
  activeCategory: GalleryCategoryId;
  onSelectCategory: (id: GalleryCategoryId) => void;
  viewMode?: '3d' | 'grid';
  onChangeViewMode?: (mode: '3d' | 'grid') => void;
  showViewToggle?: boolean;
}

export const GalleryFilters: React.FC<GalleryFiltersProps> = ({
  categories = GALLERY_CATEGORIES,
  activeCategory,
  onSelectCategory,
  viewMode = '3d',
  onChangeViewMode,
  showViewToggle = true,
}) => {
  return (
    <div className="mb-8 sm:mb-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#77795B]/25 pb-3">
      <nav
        aria-label="Gallery style categories"
        className="overflow-x-auto pb-1 lg:pb-0 scrollbar-none"
      >
        <div role="tablist" className="flex items-center gap-2 sm:gap-4 min-w-max">
          {categories.map((cat) => {
            const isActive = cat.id === activeCategory;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`gallery-filter-${cat.id}`}
                onClick={() => onSelectCategory(cat.id)}
                className={`relative px-3.5 py-2 text-xs sm:text-sm font-mono uppercase tracking-[0.2em] whitespace-nowrap shrink-0 transition-all duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#77795B] cursor-pointer ${
                  isActive
                    ? 'text-[#E8DDC8] font-semibold'
                    : 'text-[#E8DDC8]/55 hover:text-[#E8DDC8] hover:bg-[#77795B]/[0.08]'
                }`}
              >
                {cat.label}

                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-[13px] h-[2px] bg-[#B8893E] transition-all duration-300 ease-out origin-center ${
                    isActive
                      ? 'scale-x-100 opacity-100 shadow-[0_0_10px_rgba(184,137,62,0.55)]'
                      : 'scale-x-0 opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </nav>

      {showViewToggle && onChangeViewMode && (
        <div
          role="group"
          aria-label="Gallery presentation mode"
          className="inline-flex items-center self-start lg:self-auto gap-0.5 p-0.5 rounded-full border border-[#E8DDC8]/30 bg-[#18171E] shrink-0"
        >
          <button
            type="button"
            onClick={() => onChangeViewMode('3d')}
            aria-pressed={viewMode === '3d'}
            className={`px-4 py-1.5 rounded-full text-[11px] font-mono uppercase tracking-[0.14em] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              viewMode === '3d'
                ? 'bg-[#E8DDC8] text-[#18171E] font-medium'
                : 'text-[#E8DDC8]/75 hover:text-[#E8DDC8]'
            }`}
          >
            Gallery
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('grid')}
            aria-pressed={viewMode === 'grid'}
            className={`px-4 py-1.5 rounded-full text-[11px] font-mono uppercase tracking-[0.14em] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-[#E8DDC8] text-[#18171E] font-medium'
                : 'text-[#E8DDC8]/75 hover:text-[#E8DDC8]'
            }`}
          >
            List
          </button>
        </div>
      )}
    </div>
  );
};
