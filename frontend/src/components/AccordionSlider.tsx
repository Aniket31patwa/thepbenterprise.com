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

const SILK_TRANSITION = { type: 'spring', stiffness: 260, damping: 32, mass: 0.55, restDelta: 0.0005 } as const;

function SlideMedia({
  item,
  isExpanded,
  scale,
}: {
  item: AccordionItem;
  isExpanded: boolean;
  scale: number;
}) {
  // Only the active/expanded slide ever mounts a <video>. Every other slide
  // stays a plain <img>, so we never have more than one video decoding at
  // once — that's what keeps the slider smooth on mobile.
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!isExpanded) {
      setVideoReady(false);
      setVideoFailed(false);
    }
  }, [isExpanded]);

  // Some browsers (notably iOS Safari) won't reliably start playback just
  // because `autoPlay` is set on mount — they need an explicit .play() call
  // once the element exists. This nudges it along and swallows the
  // rejection that happens if the browser still blocks it silently.
  useEffect(() => {
    if (!isExpanded || !item.videoUrl) return;
    const videoEl = videoRef.current;
    if (!videoEl) return;
    videoEl.play().catch(() => {
      // Autoplay was blocked (rare when muted, but possible) — the poster
      // just stays visible, which is a safe fallback rather than a broken UI.
    });
  }, [isExpanded, item.videoUrl]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#1A1512]">
      {/* Poster always stays mounted underneath — the video crossfades in on
          top once it can actually play, so there's never a flash of black
          or a hard cut when a slide becomes active. */}
      <motion.img
        key="image"
        src={item.imageUrl}
        alt={item.title}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-contain"
        initial={{ scale: 1 }}
        animate={{ scale, opacity: isExpanded && videoReady && !videoFailed ? 0 : 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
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
            // Fetch the actual video data (not just metadata) as soon as this
            // slide expands — this is what makes playback start noticeably
            // faster instead of sitting on the poster for a beat.
            preload="auto"
            onCanPlay={() => setVideoReady(true)}
            onError={() => setVideoFailed(true)}
            className="absolute inset-0 h-full w-full object-contain"
            initial={{ scale: 1, opacity: 0 }}
            animate={{ scale, opacity: videoReady ? 1 : 0 }}
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            style={{ willChange: 'transform, opacity' }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AccordionSlider({ items, onSelectSlide }: AccordionSliderProps) {
  const [expandedIndex, setExpandedIndex] = useState<number>(0);
  const sliderRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const rafId = useRef<number | null>(null);

  const getCategoryForItem = useCallback((item: AccordionItem) => {
    return itemCategoryMap[item.title] ?? item.title;
  }, []);

  const activateSlide = useCallback((index: number) => {
    setExpandedIndex(index);
  }, []);

  const selectSlide = useCallback((index: number) => {
    setExpandedIndex(index);
    onSelectSlide?.(getCategoryForItem(items[index]));
  }, [getCategoryForItem, items, onSelectSlide]);

  // Let the browser own touch/momentum scrolling entirely (it's smoother
  // than anything a manual touchmove handler can reproduce). We just read
  // scroll position on animation frames and update whichever card sits
  // nearest the viewport center, so the accordion follows the swipe live.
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

      setExpandedIndex((prev) => (prev === closestIndex ? prev : closestIndex));
    });
  }, []);

  useEffect(() => {
    return () => {
      if (rafId.current !== null) cancelAnimationFrame(rafId.current);
    };
  }, []);

  return (
    <section className="w-full py-6 md:py-10 px-4 overflow-hidden">
      {/* Mobile (<md): Horizontal scrolling accordion with native swipe. */}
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
              onClick={() => selectSlide(index)}
              className={`relative flex-shrink-0 rounded-2xl cursor-pointer overflow-hidden snap-center transition-shadow duration-300 ${
                isExpanded ? 'shadow-[0_12px_36px_-8px_rgba(61,49,44,0.35)]' : 'shadow-sm'
              }`}
              style={{
                width: isExpanded ? 200 : 80,
                willChange: 'width, transform',
              }}
              transition={SILK_TRANSITION}
            >
              <div className="absolute inset-0 h-full w-full overflow-hidden">
                <SlideMedia item={item} isExpanded={isExpanded} scale={isExpanded ? 1.05 : 1} />
              </div>
              <div
                className={`absolute inset-0 bg-gradient-to-t from-[#3D312C]/90 via-[#3D312C]/20 to-transparent transition-opacity duration-300 ${
                  isExpanded ? 'opacity-100' : 'opacity-60'
                }`}
              />
              {/* Gold ring for the active card — the premium "in focus" cue */}
              <div
                className={`pointer-events-none absolute inset-0 rounded-2xl ring-1 transition-all duration-300 ${
                  isExpanded ? 'ring-[#C9A66B]/70 shadow-[inset_0_0_0_1px_rgba(201,166,107,0.35)]' : 'ring-white/0'
                }`}
              />

              <div className="absolute bottom-0 left-0 right-0 p-3 flex flex-col justify-end text-white">
                <motion.div
                  animate={{
                    y: isExpanded ? 0 : 15,
                    opacity: isExpanded ? 1 : 0,
                  }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                >
                  <h3 className="font-display text-sm md:text-base mb-1 tracking-wide line-clamp-2 leading-tight">
                    {item.title}
                  </h3>
                </motion.div>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <a
                        href="#products"
                        onClick={(event) => {
                          event.preventDefault();
                          onSelectSlide?.(getCategoryForItem(item));
                          document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                      >
                        <span className="inline-block font-cta text-[9px] tracking-widest text-[#C9A66B] uppercase border-b border-[#C9A66B] pb-0.5">
                          Explore →
                        </span>
                      </a>
                    </motion.div>
                  )}
                </AnimatePresence>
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
            onClick={() => {
              selectSlide(index);
              const el = itemRefs.current[index];
              if (el && sliderRef.current) {
                sliderRef.current.scrollTo({
                  left: el.offsetLeft - (sliderRef.current.clientWidth - el.offsetWidth) / 2,
                  behavior: 'smooth',
                });
              }
            }}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              index === expandedIndex ? 'w-5 bg-[#C9A66B]' : 'w-1.5 bg-[#E8DCCF]'
            }`}
          />
        ))}
      </div>

      {/* Desktop (lg+): Hover-based accordion */}
      <div className="hidden lg:flex gap-2 h-[560px] w-full">
          {items.map((item, index) => {
            const isExpanded = index === expandedIndex;
            return (
              <motion.div
                key={item.id}
                onMouseEnter={() => activateSlide(index)}
                onClick={() => selectSlide(index)}
                className={`relative overflow-hidden rounded-2xl cursor-pointer flex-1 ${
                  isExpanded
                    ? 'flex-[4] grayscale-0 contrast-100 brightness-100 shadow-[0_24px_60px_-15px_rgba(61,49,44,0.4)]'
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
                <div
                  className={`pointer-events-none absolute inset-0 rounded-2xl transition-all duration-500 ${
                    isExpanded ? 'shadow-[inset_0_0_0_1px_rgba(201,166,107,0.45)]' : ''
                  }`}
                />

                <div className="absolute bottom-0 left-0 right-0 p-6 flex flex-col justify-end text-white">
                  <motion.div
                    initial={false}
                    animate={{
                      y: isExpanded ? 0 : 20,
                      opacity: isExpanded ? 1 : 0.8,
                    }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <h3 className="font-display text-xl lg:text-2xl mb-2 tracking-wide leading-tight">
                      {item.title}
                    </h3>
                  </motion.div>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <a
                          href="#products"
                          onClick={(event) => {
                            event.preventDefault();
                            selectSlide(index);
                            document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }}
                        >
                          <span className="inline-block font-cta text-xs tracking-widest text-[#C9A66B] uppercase border-b border-[#C9A66B] pb-1 hover:text-white hover:border-white transition-colors duration-200">
                            Discover Experience →
                          </span>
                        </a>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            );
          })}
        </div>

      {/* Tablet: Vertical accordion */}
      <div className="hidden md:flex lg:hidden gap-2 h-[480px] w-full">
        {items.map((item, index) => {
          const isExpanded = index === expandedIndex;
          return (
            <motion.div
              key={item.id}
              onMouseEnter={() => activateSlide(index)}
              onClick={() => selectSlide(index)}
              className={`relative overflow-hidden rounded-xl cursor-pointer flex-1 ${
                isExpanded
                  ? 'flex-[4] grayscale-0 contrast-100 brightness-100 shadow-[0_18px_46px_-12px_rgba(61,49,44,0.38)]'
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
              <div
                className={`pointer-events-none absolute inset-0 rounded-xl transition-all duration-500 ${
                  isExpanded ? 'shadow-[inset_0_0_0_1px_rgba(201,166,107,0.45)]' : ''
                }`}
              />

              <div className="absolute bottom-0 left-0 right-0 p-4 flex flex-col justify-end text-white">
                <motion.div
                  initial={false}
                  animate={{
                    y: isExpanded ? 0 : 15,
                    opacity: isExpanded ? 1 : 0.8,
                  }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                >
                  <h3 className="font-display text-base lg:text-lg mb-1.5 tracking-wide leading-tight">
                    {item.title}
                  </h3>
                </motion.div>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <a
                        href="#products"
                        onClick={(event) => {
                          event.preventDefault();
                          selectSlide(index);
                          document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                      >
                        <span className="inline-block font-cta text-[10px] tracking-widest text-[#C9A66B] uppercase border-b border-[#C9A66B] pb-0.5">
                          Explore →
                        </span>
                      </a>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
