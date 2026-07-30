'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface AccordionItem {
  id: string;
  title: string;
  imageUrl: string;
  videoUrl?: string;
  ctaLink: string;
}

interface AccordionSliderProps {
  items: AccordionItem[];
  activeCategory?: string;
  onSelectSlide?: (category: string) => void;
}

const itemCategoryMap: Record<string, string> = {
  'Spa Rituals': 'Spa Rituals',
  Homecare: 'Home Care',
  Treatment: 'Treatment',
  'Hair Protector (Serum)': 'Hair Protector Serum',
  'Salon Professionals': 'Salon Professional',
  'New Arrivals': 'All',
  'Best Seller': 'Best Seller',
};

// A gentler, longer spring — feels like heavy silk sliding open rather than
// a snappy accordion. Lower stiffness + higher mass = graceful glide.
const SILK_TRANSITION = { type: 'spring', stiffness: 180, damping: 28, mass: 0.9, restDelta: 0.0005 } as const;
// Content reveal uses an in-out ease that mirrors the spring's shape without
// overshoot, so the title and CTA arrive in sync with the panel opening.
const CONTENT_EASE = [0.22, 1, 0.36, 1] as const;
const AUTOPLAY_MS = 5200;
const RESUME_AFTER_INTERACTION_MS = 8000;

function SlideMedia({
  item,
  isExpanded,
  scale,
}: {
  item: AccordionItem;
  isExpanded: boolean;
  scale: number;
}) {
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!isExpanded) {
      setVideoReady(false);
      setVideoFailed(false);
    }
  }, [isExpanded]);

  useEffect(() => {
    if (!isExpanded || !item.videoUrl) return;
    const videoEl = videoRef.current;
    if (!videoEl) return;
    videoEl.play().catch(() => { /* ignored — poster stays as fallback */ });
  }, [isExpanded, item.videoUrl]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#1A1512]">
      <motion.img
        key="image"
        src={item.imageUrl}
        alt={item.title}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-contain"
        initial={{ scale: 1 }}
        animate={{ scale, opacity: isExpanded && videoReady && !videoFailed ? 0 : 1 }}
        transition={{ duration: 0.7, ease: CONTENT_EASE }}
        style={{ willChange: 'transform, opacity' }}
      />

      <AnimatePresence>
        {item.videoUrl && isExpanded && !videoFailed && (
          <motion.video
            key={`video-${item.id}`}
            ref={videoRef}
            src={item.videoUrl}
            poster={item.imageUrl}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            onCanPlay={() => setVideoReady(true)}
            onError={() => setVideoFailed(true)}
            className="absolute inset-0 h-full w-full object-contain"
            initial={{ scale: 1, opacity: 0 }}
            animate={{ scale, opacity: videoReady ? 1 : 0 }}
            exit={{ opacity: 0, transition: { duration: 0.35 } }}
            transition={{ duration: 0.7, ease: CONTENT_EASE }}
            style={{ willChange: 'transform, opacity' }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// Reusable animated content overlay — title + CTA + subtle progress bar.
function SlideCaption({
  item,
  isExpanded,
  size,
  onExplore,
  showProgress,
  autoplayKey,
}: {
  item: AccordionItem;
  isExpanded: boolean;
  size: 'sm' | 'md' | 'lg';
  onExplore: () => void;
  showProgress: boolean;
  autoplayKey: number;
}) {
  const titleClass =
    size === 'lg'
      ? 'font-display text-xl lg:text-2xl mb-2 tracking-wide leading-tight'
      : size === 'md'
      ? 'font-display text-base lg:text-lg mb-1.5 tracking-wide leading-tight'
      : 'font-display text-sm md:text-base mb-1 tracking-wide line-clamp-2 leading-tight';

  const ctaClass =
    size === 'lg'
      ? 'inline-block font-cta text-xs tracking-widest text-[#C9A66B] uppercase border-b border-[#C9A66B] pb-1 hover:text-white hover:border-white transition-colors duration-200'
      : size === 'md'
      ? 'inline-block font-cta text-[10px] tracking-widest text-[#C9A66B] uppercase border-b border-[#C9A66B] pb-0.5'
      : 'inline-block font-cta text-[9px] tracking-widest text-[#C9A66B] uppercase border-b border-[#C9A66B] pb-0.5';

  return (
    <>
      <motion.div
        animate={{
          y: isExpanded ? 0 : size === 'sm' ? 15 : 20,
          opacity: isExpanded ? 1 : size === 'sm' ? 0 : 0.75,
        }}
        transition={{ duration: 0.5, ease: CONTENT_EASE, delay: isExpanded ? 0.08 : 0 }}
      >
        <h3 className={titleClass}>{item.title}</h3>
      </motion.div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, y: 8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: 6, height: 0, transition: { duration: 0.25 } }}
            transition={{ duration: 0.45, ease: CONTENT_EASE, delay: 0.18 }}
            className="overflow-hidden"
          >
            <a
              href="#products"
              onClick={(event) => {
                event.preventDefault();
                onExplore();
              }}
            >
              <span className={ctaClass}>
                {size === 'lg' ? 'Discover Experience →' : 'Explore →'}
              </span>
            </a>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Auto-play progress bar — resets and refills each time the slide
          becomes active, giving a subtle "up next" hint without any noise. */}
      {isExpanded && showProgress && (
        <motion.div
          key={autoplayKey}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: AUTOPLAY_MS / 1000, ease: 'linear' }}
          className="mt-3 h-[2px] w-full origin-left rounded-full bg-[#C9A66B]/70"
        />
      )}
    </>
  );
}

export default function AccordionSlider({ items, activeCategory, onSelectSlide }: AccordionSliderProps) {
  const [expandedIndex, setExpandedIndex] = useState<number>(0);
  const [autoplayKey, setAutoplayKey] = useState<number>(0);
  const [autoplayPaused, setAutoplayPaused] = useState<boolean>(false);
  const sliderRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const rafId = useRef<number | null>(null);
  const resumeTimer = useRef<number | null>(null);
  const lastExternalCategory = useRef<string | undefined>(undefined);

  const getCategoryForItem = useCallback((item: AccordionItem) => {
    return itemCategoryMap[item.title] ?? item.title;
  }, []);

  // When a Service from the navbar sets `activeCategory`, find the matching
  // slide and expand it (services → sliders link). We also pause auto-play
  // so the visitor gets to see the panel that answered their click.
  useEffect(() => {
    if (!activeCategory) return;
    if (lastExternalCategory.current === activeCategory) return;
    lastExternalCategory.current = activeCategory;
    const idx = items.findIndex((it) => getCategoryForItem(it) === activeCategory || it.title === activeCategory);
    if (idx >= 0) {
      setExpandedIndex(idx);
      setAutoplayKey((k) => k + 1);
      setAutoplayPaused(true);
      if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
      resumeTimer.current = window.setTimeout(() => setAutoplayPaused(false), RESUME_AFTER_INTERACTION_MS);
    }
  }, [activeCategory, items, getCategoryForItem]);

  const activateSlide = useCallback((index: number) => {
    setExpandedIndex((prev) => (prev === index ? prev : index));
    setAutoplayKey((k) => k + 1);
  }, []);

  const selectSlide = useCallback((index: number) => {
    activateSlide(index);
    onSelectSlide?.(getCategoryForItem(items[index]));
  }, [activateSlide, getCategoryForItem, items, onSelectSlide]);

  // Pause auto-cycle briefly whenever the user takes control, then resume.
  const pauseAutoplay = useCallback(() => {
    setAutoplayPaused(true);
    if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => setAutoplayPaused(false), RESUME_AFTER_INTERACTION_MS);
  }, []);

  // Auto-advance the active card. Skips silently on reduced-motion users.
  useEffect(() => {
    if (autoplayPaused || items.length <= 1) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setTimeout(() => {
      setExpandedIndex((prev) => (prev + 1) % items.length);
      setAutoplayKey((k) => k + 1);
    }, AUTOPLAY_MS);
    return () => window.clearTimeout(t);
  }, [expandedIndex, autoplayPaused, items.length, autoplayKey]);

  // Mobile: keep the horizontally-scrolled card centered on-screen in sync
  // with the accordion state so a swipe drives both together.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!window.matchMedia('(max-width: 767px)').matches) return;
    const container = sliderRef.current;
    const el = itemRefs.current[expandedIndex];
    if (!container || !el) return;
    const target = el.offsetLeft - (container.clientWidth - el.offsetWidth) / 2;
    container.scrollTo({ left: target, behavior: 'smooth' });
  }, [expandedIndex]);

  const handleScroll = useCallback(() => {
    if (rafId.current !== null) return;
    rafId.current = requestAnimationFrame(() => {
      rafId.current = null;
      const container = sliderRef.current;
      if (!container) return;
      const containerCenter = container.scrollLeft + container.clientWidth / 2;

      let closestIndex = 0;
      let closestDistance = Infinity;
      itemRefs.current.forEach((el, index) => {
        if (!el) return;
        const cardCenter = el.offsetLeft + el.offsetWidth / 2;
        const distance = Math.abs(cardCenter - containerCenter);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }
      });

      setExpandedIndex((prev) => {
        if (prev === closestIndex) return prev;
        setAutoplayKey((k) => k + 1);
        return closestIndex;
      });
    });
  }, []);

  useEffect(() => {
    return () => {
      if (rafId.current !== null) cancelAnimationFrame(rafId.current);
      if (resumeTimer.current !== null) window.clearTimeout(resumeTimer.current);
    };
  }, []);

  return (
    <section
      id="services"
      className="w-full py-6 md:py-10 px-4 overflow-hidden scroll-mt-24"
      onMouseEnter={() => setAutoplayPaused(true)}
      onMouseLeave={() => setAutoplayPaused(false)}
      onTouchStart={pauseAutoplay}
    >
      {/* Mobile (<md): horizontal scrolling accordion with native swipe */}
      <div
        ref={sliderRef}
        onScroll={handleScroll}
        className="flex md:hidden gap-2 h-[380px] w-full overflow-x-auto snap-x snap-mandatory scrollbar-hide -mx-4 px-4 scroll-smooth"
        style={{ WebkitOverflowScrolling: 'touch', scrollPaddingLeft: 16, scrollPaddingRight: 16 }}
      >
        {items.map((item, index) => {
          const isExpanded = index === expandedIndex;
          return (
            <motion.div
              key={item.id}
              ref={(el) => { itemRefs.current[index] = el; }}
              layout
              onClick={() => { selectSlide(index); pauseAutoplay(); }}
              className={`relative flex-shrink-0 rounded-2xl cursor-pointer overflow-hidden snap-center transition-shadow duration-500 ${
                isExpanded ? 'shadow-[0_16px_40px_-8px_rgba(61,49,44,0.4)]' : 'shadow-sm'
              }`}
              style={{
                width: isExpanded ? 220 : 78,
                willChange: 'width, transform',
              }}
              transition={SILK_TRANSITION}
            >
              <div className="absolute inset-0 h-full w-full overflow-hidden">
                <SlideMedia item={item} isExpanded={isExpanded} scale={isExpanded ? 1.06 : 1} />
              </div>
              <motion.div
                animate={{ opacity: isExpanded ? 1 : 0.55 }}
                transition={{ duration: 0.5, ease: CONTENT_EASE }}
                className="absolute inset-0 bg-gradient-to-t from-[#3D312C]/90 via-[#3D312C]/20 to-transparent"
              />
              <motion.div
                animate={{ opacity: isExpanded ? 1 : 0 }}
                transition={{ duration: 0.5, ease: CONTENT_EASE }}
                className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-[#C9A66B]/70 shadow-[inset_0_0_0_1px_rgba(201,166,107,0.35)]"
              />

              <div className="absolute bottom-0 left-0 right-0 p-3 flex flex-col justify-end text-white">
                <SlideCaption
                  item={item}
                  isExpanded={isExpanded}
                  size="sm"
                  autoplayKey={autoplayKey}
                  showProgress={!autoplayPaused}
                  onExplore={() => {
                    onSelectSlide?.(getCategoryForItem(item));
                    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Progress dots — quiet position indicator for the mobile swipe */}
      <div className="flex md:hidden justify-center gap-1.5 mt-4">
        {items.map((item, index) => (
          <button
            key={item.id}
            aria-label={`Show ${item.title}`}
            onClick={() => { selectSlide(index); pauseAutoplay(); }}
            className={`h-1.5 rounded-full transition-all duration-500 ease-out ${
              index === expandedIndex ? 'w-6 bg-[#C9A66B]' : 'w-1.5 bg-[#E8DCCF]'
            }`}
          />
        ))}
      </div>

      {/* Desktop (lg+): hover-based accordion */}
      <div className="hidden lg:flex gap-2 h-[560px] w-full">
        {items.map((item, index) => {
          const isExpanded = index === expandedIndex;
          return (
            <motion.div
              key={item.id}
              onMouseEnter={() => activateSlide(index)}
              onClick={() => { selectSlide(index); pauseAutoplay(); }}
              className={`relative overflow-hidden rounded-2xl cursor-pointer flex-1 ${
                isExpanded
                  ? 'flex-[4] grayscale-0 contrast-100 brightness-100 shadow-[0_28px_70px_-15px_rgba(61,49,44,0.45)]'
                  : 'flex-1 grayscale contrast-75 brightness-75 hover:grayscale-0 hover:contrast-100 hover:brightness-90'
              }`}
              style={{ willChange: 'flex-grow, filter' }}
              layout
              transition={SILK_TRANSITION}
            >
              <div className="absolute inset-0 h-full w-full overflow-hidden">
                <SlideMedia item={item} isExpanded={isExpanded} scale={isExpanded ? 1.07 : 1} />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#3D312C]/90 via-[#3D312C]/20 to-transparent" />
              <motion.div
                animate={{ opacity: isExpanded ? 1 : 0 }}
                transition={{ duration: 0.6, ease: CONTENT_EASE }}
                className="pointer-events-none absolute inset-0 rounded-2xl shadow-[inset_0_0_0_1px_rgba(201,166,107,0.45)]"
              />

              <div className="absolute bottom-0 left-0 right-0 p-6 flex flex-col justify-end text-white">
                <SlideCaption
                  item={item}
                  isExpanded={isExpanded}
                  size="lg"
                  autoplayKey={autoplayKey}
                  showProgress={!autoplayPaused}
                  onExplore={() => {
                    selectSlide(index);
                    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Tablet: horizontal accordion (same flex-grow trick as desktop) */}
      <div className="hidden md:flex lg:hidden gap-2 h-[480px] w-full">
        {items.map((item, index) => {
          const isExpanded = index === expandedIndex;
          return (
            <motion.div
              key={item.id}
              onMouseEnter={() => activateSlide(index)}
              onClick={() => { selectSlide(index); pauseAutoplay(); }}
              className={`relative overflow-hidden rounded-xl cursor-pointer flex-1 ${
                isExpanded
                  ? 'flex-[4] grayscale-0 contrast-100 brightness-100 shadow-[0_20px_50px_-12px_rgba(61,49,44,0.42)]'
                  : 'flex-1 grayscale contrast-75 brightness-75 hover:grayscale-0 hover:contrast-100 hover:brightness-90'
              }`}
              style={{ willChange: 'flex-grow, filter' }}
              layout
              transition={SILK_TRANSITION}
            >
              <div className="absolute inset-0 h-full w-full overflow-hidden">
                <SlideMedia item={item} isExpanded={isExpanded} scale={isExpanded ? 1.06 : 1} />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#3D312C]/90 via-[#3D312C]/20 to-transparent" />
              <motion.div
                animate={{ opacity: isExpanded ? 1 : 0 }}
                transition={{ duration: 0.55, ease: CONTENT_EASE }}
                className="pointer-events-none absolute inset-0 rounded-xl shadow-[inset_0_0_0_1px_rgba(201,166,107,0.45)]"
              />

              <div className="absolute bottom-0 left-0 right-0 p-4 flex flex-col justify-end text-white">
                <SlideCaption
                  item={item}
                  isExpanded={isExpanded}
                  size="md"
                  autoplayKey={autoplayKey}
                  showProgress={!autoplayPaused}
                  onExplore={() => {
                    selectSlide(index);
                    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                />
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
