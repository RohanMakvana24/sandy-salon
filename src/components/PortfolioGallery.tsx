import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  DEFAULT_PORTFOLIO_ITEMS,
  GALLERY_SECTION_COPY,
  GalleryCategoryId,
  GalleryPortfolioItem,
} from '../utils/galleryConfig';
import { GalleryHeading } from './GalleryHeading';
import { GalleryFilters } from './GalleryFilters';
import { GalleryGrid } from './GalleryGrid';
import { MagneticGalleryCursor } from './MagneticGalleryCursor';
import { GalleryLightbox } from './GalleryLightbox';
import {
  FocusedPillState,
  PortfolioGallery3DStage,
} from './portfolio-3d/PortfolioGallery3DStage';

export interface PortfolioGalleryProps {
  portfolioItems?: readonly GalleryPortfolioItem[];
}

export const PortfolioGallery: React.FC<PortfolioGalleryProps> = ({
  portfolioItems = DEFAULT_PORTFOLIO_ITEMS,
}) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeCategory, setActiveCategory] = useState<GalleryCategoryId>('all');
  const [viewMode, setViewMode] = useState<'3d' | 'grid'>('3d');
  const [webglAvailable, setWebglAvailable] = useState<boolean>(true);
  const [selectedLightboxItem, setSelectedLightboxItem] =
    useState<GalleryPortfolioItem | null>(null);

  // 3D Haunted-Hall corridor state
  const [activeCorridorItem, setActiveCorridorItem] =
    useState<GalleryPortfolioItem>(
      portfolioItems[0] ?? DEFAULT_PORTFOLIO_ITEMS[0]
    );
  const [isFocusedFrame, setIsFocusedFrame] = useState<boolean>(false);
  const [focusedItem, setFocusedItem] = useState<GalleryPortfolioItem | null>(
    null
  );
  const [pillState, setPillState] = useState<FocusedPillState>({
    visible: false,
    x: 0,
    y: 0,
  });

  // Imperative corridor step/filter triggers
  const [stepCommand, setStepCommand] = useState<{ nonce: number; dir: -1 | 1 }>(
    { nonce: 0, dir: 1 }
  );
  const [focusCategoryCommand, setFocusCategoryCommand] = useState<{
    nonce: number;
    category: GalleryCategoryId;
  }>({ nonce: 0, category: 'all' });
  const [stepBackNonce, setStepBackNonce] = useState<number>(0);

  // Magnetic cursor state for List view
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [cursorVisible, setCursorVisible] = useState<boolean>(false);
  const cursorTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isCursorDirtyRef = useRef(false);

  const handleCursorMove = useCallback((x: number, y: number) => {
    cursorTargetRef.current = { x, y };
    if (!isCursorDirtyRef.current) {
      isCursorDirtyRef.current = true;
      requestAnimationFrame(() => {
        isCursorDirtyRef.current = false;
        setCursorPos(cursorTargetRef.current);
      });
    }
  }, []);

  const handleCursorEnter = useCallback(() => setCursorVisible(true), []);
  const handleCursorLeave = useCallback(() => setCursorVisible(false), []);

  // Filtered items for List view & Lightbox navigation
  const filteredItems = useMemo(() => {
    if (activeCategory === 'all') return portfolioItems;
    return portfolioItems.filter((item) => item.category === activeCategory);
  }, [portfolioItems, activeCategory]);

  // Esc key steps back from focused 3D portrait when Lightbox is closed
  useEffect(() => {
    if (!isFocusedFrame || selectedLightboxItem) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStepBackNonce((n) => n + 1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isFocusedFrame, selectedLightboxItem]);

  const handleSelectCategory = useCallback(
    (id: GalleryCategoryId) => {
      setActiveCategory(id);
      if (viewMode === '3d' && webglAvailable) {
        setFocusCategoryCommand((prev) => ({
          nonce: prev.nonce + 1,
          category: id,
        }));
      }
    },
    [viewMode, webglAvailable]
  );

  const handleStep = useCallback((dir: -1 | 1) => {
    setStepCommand((prev) => ({ nonce: prev.nonce + 1, dir }));
  }, []);

  const handleOpenLightbox = useCallback((item: GalleryPortfolioItem) => {
    setSelectedLightboxItem(item);
    setCursorVisible(false);
    setPillState({ visible: false, x: 0, y: 0 });
  }, []);

  const handleCloseLightbox = useCallback(() => {
    setSelectedLightboxItem(null);
  }, []);

  const lightboxSourceItems =
    viewMode === '3d' && webglAvailable ? portfolioItems : filteredItems;

  const handleNextLightbox = useCallback(() => {
    if (!selectedLightboxItem || lightboxSourceItems.length === 0) return;
    const currentIndex = lightboxSourceItems.findIndex(
      (i) => i.id === selectedLightboxItem.id
    );
    const nextIndex = (currentIndex + 1) % lightboxSourceItems.length;
    setSelectedLightboxItem(lightboxSourceItems[nextIndex]);
  }, [selectedLightboxItem, lightboxSourceItems]);

  const handlePrevLightbox = useCallback(() => {
    if (!selectedLightboxItem || lightboxSourceItems.length === 0) return;
    const currentIndex = lightboxSourceItems.findIndex(
      (i) => i.id === selectedLightboxItem.id
    );
    const prevIndex =
      (currentIndex - 1 + lightboxSourceItems.length) %
      lightboxSourceItems.length;
    setSelectedLightboxItem(lightboxSourceItems[prevIndex]);
  }, [selectedLightboxItem, lightboxSourceItems]);

  const showing3DStage = viewMode === '3d' && webglAvailable;
  const displayCut = focusedItem ?? activeCorridorItem;

  return (
    <section
      id={GALLERY_SECTION_COPY.sectionId}
      data-testid="portfolio-gallery-section"
      aria-label="06 / Our Work — The Art of Transformation Portfolio Gallery"
      className="relative w-full bg-[#171819] text-[#E8DDC8] overflow-hidden py-24 sm:py-32 lg:py-36"
    >
      {/* Top Hairline Transition */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#77795B]/35 to-transparent"
      />

      {/* Ambient Atmospheric Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 82% 30%, rgba(184, 137, 62, 0.08) 0%, rgba(119, 121, 91, 0.08) 42%, transparent 72%)',
        }}
      />

      {/* Desktop Magnetic Gallery Cursor (used in List Grid view) */}
      {!showing3DStage && (
        <MagneticGalleryCursor
          visible={cursorVisible}
          x={cursorPos.x}
          y={cursorPos.y}
          text="VIEW"
        />
      )}

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-14">
        {/* Section Header: 06 / OUR WORK */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        >
          <GalleryHeading />
        </motion.div>

        {/* Category Filter Tabs & GALLERY / LIST Switcher */}
        <GalleryFilters
          activeCategory={activeCategory}
          onSelectCategory={handleSelectCategory}
          viewMode={viewMode}
          onChangeViewMode={(mode) => {
            setViewMode(mode);
            if (mode === 'grid') {
              setPillState({ visible: false, x: 0, y: 0 });
            }
          }}
          showViewToggle={webglAvailable}
        />

        {showing3DStage ? (
          /* First-Person 3D Curved Gallery Corridor (Haunted Hall Inspired) */
          <div
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                e.preventDefault();
                handleStep(-1);
              } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                e.preventDefault();
                handleStep(1);
              }
            }}
            aria-label="Interactive 3D curved grooming gallery corridor. Drag or use arrow keys to walk."
            className="relative w-full h-[540px] sm:h-[640px] lg:h-[720px] bg-[#1B1921] border border-[#77795B]/30 overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DDC8]"
          >
            {/* Three.js Curved Corridor WebGL Canvas */}
            <PortfolioGallery3DStage
              items={portfolioItems}
              activeCategory={activeCategory}
              prefersReducedMotion={prefersReducedMotion}
              stepCommand={stepCommand}
              focusCategoryCommand={focusCategoryCommand}
              stepBackNonce={stepBackNonce}
              onActiveItemChange={(item) => setActiveCorridorItem(item)}
              onFocusStateChange={(focused, item) => {
                setIsFocusedFrame(focused);
                setFocusedItem(item);
              }}
              onPillChange={setPillState}
              onInspectItem={handleOpenLightbox}
              onWebglFallback={() => setWebglAvailable(false)}
            />

            {/* Left Circular Step Arrows (Stacked on Desktop, Bottom-Left on Mobile) */}
            <div className="absolute left-4 bottom-4 sm:left-7 sm:top-1/2 sm:-translate-y-1/2 sm:bottom-auto z-20 flex flex-row sm:flex-col gap-2.5">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Previous frame along curved corridor"
                className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border border-[#E8DDC8]/80 bg-[#1B1921]/55 text-[#E8DDC8] hover:bg-[#E8DDC8] hover:text-[#1B1921] inline-flex items-center justify-center transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DDC8] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label="Next frame along curved corridor"
                className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border border-[#E8DDC8]/80 bg-[#1B1921]/55 text-[#E8DDC8] hover:bg-[#E8DDC8] hover:text-[#1B1921] inline-flex items-center justify-center transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8DDC8] cursor-pointer"
              >
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>

            {/* Bottom-Left Editorial Caption Block */}
            <div className="pointer-events-none absolute left-4 right-4 bottom-20 sm:left-7 sm:right-auto sm:bottom-7 z-20 max-w-3xl">
              <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#E8DDC8]/80 mb-1.5">
                {isFocusedFrame
                  ? `FOCUSED LOOK · ${displayCut.number}`
                  : `YOU ARE WALKING PAST · ${displayCut.number}`}
              </p>

              <div className="flex flex-col sm:flex-row sm:items-end gap-2 sm:gap-6">
                <h3
                  className="text-3xl sm:text-5xl lg:text-6xl font-bold uppercase tracking-[-0.02em] leading-[0.9] text-[#F2ECE2]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {displayCut.title}
                </h3>

                <div className="pointer-events-auto pb-0.5">
                  {isFocusedFrame ? (
                    <button
                      type="button"
                      onClick={() => handleOpenLightbox(displayCut)}
                      className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#F2ECE2] border-b border-[#F2ECE2] pb-0.5 hover:text-[#F3B562] hover:border-[#F3B562] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Open the look &rarr;
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#F2ECE2] border-b border-[#F2ECE2] pb-0.5 hover:text-[#F3B562] hover:border-[#F3B562] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Enter the collection &rarr;
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom-Right Mono Hint & GALLERY / LIST Quick Toggle */}
            <div className="absolute right-4 bottom-4 sm:right-7 sm:bottom-7 z-20 flex flex-col items-end gap-3 text-right">
              <div className="hidden sm:block pointer-events-none text-[10px] font-mono uppercase tracking-[0.14em] leading-[1.65] text-[#F2ECE2]/75">
                {isFocusedFrame ? (
                  <>
                    <div>Click the frame to open it</div>
                    <div>Esc or click away to step back</div>
                  </>
                ) : (
                  <>
                    <div>Drag or use arrows to walk round</div>
                    <div>Click a frame to look closer</div>
                  </>
                )}
              </div>

              {isFocusedFrame && (
                <button
                  type="button"
                  onClick={() => setStepBackNonce((n) => n + 1)}
                  className="px-3.5 py-1.5 rounded-full border border-[#E8DDC8]/45 bg-[#1B1921]/85 text-[10px] font-mono uppercase tracking-[0.16em] text-[#E8DDC8] hover:bg-[#E8DDC8] hover:text-[#1B1921] transition-colors cursor-pointer"
                >
                  Step Back
                </button>
              )}
            </div>

            {/* Floating "OPEN THE LOOK" Cursor Pill When Hovering Focused Frame */}
            {pillState.visible && focusedItem && (
              <button
                type="button"
                onClick={() => handleOpenLightbox(focusedItem)}
                style={{
                  left: `${pillState.x}px`,
                  top: `${pillState.y}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                className="fixed z-30 pointer-events-auto px-4 py-2 rounded-full bg-[#F2ECE2] text-[#1F1D24] text-[10px] font-mono font-medium uppercase tracking-[0.14em] shadow-[0_12px_30px_rgba(0,0,0,0.6)] transition-opacity duration-150 whitespace-nowrap cursor-pointer"
              >
                Open the look
              </button>
            )}
          </div>
        ) : (
          /* List / Editorial Archive Grid View */
          <GalleryGrid
            items={filteredItems}
            onOpenLightbox={handleOpenLightbox}
            onCursorMove={handleCursorMove}
            onCursorEnter={handleCursorEnter}
            onCursorLeave={handleCursorLeave}
          />
        )}
      </div>

      {/* Fullscreen Cinematic Lightbox Modal */}
      <GalleryLightbox
        item={selectedLightboxItem}
        items={lightboxSourceItems}
        isOpen={Boolean(selectedLightboxItem)}
        onClose={handleCloseLightbox}
        onNext={handleNextLightbox}
        onPrev={handlePrevLightbox}
      />

      {/* Bottom Hairline Divider */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#77795B]/35 to-transparent"
      />
    </section>
  );
};
