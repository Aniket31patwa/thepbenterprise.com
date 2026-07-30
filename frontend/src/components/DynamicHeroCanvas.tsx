'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Asset {
  type: 'image' | 'video';
  url: string;
}

interface DynamicHeroCanvasProps {
  assets: Asset[];
}

interface StatData {
  value: number;
  suffix: string;
  label: string;
  isDecimal?: boolean;
  icon: string;
}

interface CounterStatProps {
  stat: StatData;
  delay: number;
  isMobile?: boolean;
  orientation?: 'vertical' | 'horizontal';
}

function CounterStat({ stat, delay, isMobile, orientation = 'vertical' }: CounterStatProps) {
  const [count, setCount] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasStarted) {
          setHasStarted(true);
        }
      },
      { threshold: 0.3 }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, [hasStarted]);

  useEffect(() => {
    if (!hasStarted) return;

    const timeoutId = setTimeout(() => {
      const duration = 600;
      const steps = 25;
      const increment = stat.value / steps;
      let current = 0;
      let step = 0;

      const timer = setInterval(() => {
        step++;
        current += increment;
        if (step >= steps) {
          current = stat.value;
          clearInterval(timer);
        }
        setCount(current);
      }, duration / steps);

      return () => clearInterval(timer);
    }, delay * 300);

    return () => clearTimeout(timeoutId);
  }, [hasStarted, stat.value, delay]);

  const displayValue = stat.isDecimal 
    ? count.toFixed(1) 
    : Math.floor(count).toLocaleString();

  if (isMobile) {
    return (
      <div ref={ref} className="flex flex-col items-center justify-center py-2 px-1 border-r border-[#C9A66B]/15 last:border-0">
        <motion.div 
          className="text-sm text-[#C9A66B] mb-0.5"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: delay * 0.5, duration: 0.3 }}
        >
          {stat.icon}
        </motion.div>
        <motion.div 
          className="text-sm md:text-base font-bold font-display text-white tabular-nums leading-tight"
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: delay * 0.3, duration: 0.4 }}
        >
          {displayValue}<span className="text-[#C9A66B] text-[10px]">{stat.suffix}</span>
        </motion.div>
        <div className="text-[6px] md:text-[7px] uppercase tracking-wide font-body text-[#E8DCCF]/50 text-center mt-0.5 leading-none max-w-[60px]">
          {stat.label}
        </div>
      </div>
    );
  }

  return (
    <div ref={ref} className={`group flex items-center gap-3 py-2.5 px-4 hover:bg-[#C9A66B]/5 transition-all duration-300 ${
      orientation === 'horizontal' ? 'border-r border-[#C9A66B]/10 last:border-0' : 'border-b border-[#C9A66B]/10 last:border-0'
    }`}>
      <motion.div 
        className="text-base md:text-lg text-[#C9A66B] group-hover:scale-110 transition-transform duration-300"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: delay * 0.5, duration: 0.3 }}
      >
        {stat.icon}
      </motion.div>
      <div className="min-w-0">
        <motion.div 
          className="text-lg sm:text-xl md:text-2xl font-bold font-display text-white tabular-nums leading-none"
          initial={{ x: -10, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: delay * 0.3, duration: 0.4 }}
        >
          {displayValue}<span className="text-[#C9A66B] text-sm md:text-base">{stat.suffix}</span>
        </motion.div>
        <div className="text-[7px] sm:text-[8px] md:text-[9px] uppercase tracking-wider font-body text-[#E8DCCF]/50 truncate">
          {stat.label}
        </div>
      </div>
    </div>
  );
}

export default function DynamicHeroCanvas({ assets }: DynamicHeroCanvasProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (assets.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % assets.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [assets]);

  const activeAsset = assets[currentIndex];

  const stats: StatData[] = [
    { value: 2500, suffix: '+', label: 'Happy Clients', icon: '👥' },
    { value: 20, suffix: '+', label: 'Services', icon: '✨' },
    { value: 20, suffix: '+', label: 'Experts', icon: '💎' },
    { value: 4.9, suffix: '', label: 'Rating', isDecimal: true, icon: '⭐' }
  ];

  return (
    <section className="relative h-screen min-h-[760px] sm:min-h-[800px] md:min-h-[900px] w-full overflow-hidden bg-[#3D312C]">
      {/* Premium Gradient Overlays */}
      <div className="absolute inset-0 z-10 bg-gradient-to-b from-[#3D312C]/60 via-[#3D312C]/20 to-[#FFF8F5]/90" />
      <div className="absolute inset-0 z-10 bg-gradient-to-r from-[#3D312C]/30 via-transparent to-[#3D312C]/30" />
      {/* Bottom scrim — the text block now sits at the bottom of the hero, so this
          keeps it legible over the campaign posters regardless of what's behind it */}
      <div className="absolute inset-x-0 bottom-0 z-10 h-[72%] sm:h-[68%] bg-gradient-to-t from-[#221810]/95 via-[#221810]/70 to-transparent" />

      {/* Background Media */}
      <div className="absolute inset-0 z-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
            className="relative h-full w-full"
          >
            {activeAsset.type === 'video' ? (
              <video
                src={activeAsset.url}
                autoPlay
                muted
                loop
                playsInline
                className="h-full w-full object-cover"
              />
            ) : (
              <>
                <div
                  className="absolute inset-0 scale-110 bg-cover bg-center blur-2xl brightness-[0.55] saturate-125"
                  style={{ backgroundImage: `url(${activeAsset.url})` }}
                  aria-hidden="true"
                />
                <img
                  src={activeAsset.url}
                  alt="Luxury Ambient Matrix"
                  className="relative h-full w-full object-contain"
                />
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Content - Premium Layout */}
      <div className="absolute inset-0 z-20 flex flex-col justify-end px-4 sm:px-6 lg:px-24 max-w-7xl mx-auto pb-28 sm:pb-24 md:pb-20 lg:pb-24">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
          className="max-w-xl mx-auto text-center lg:text-left lg:mx-0 lg:max-w-2xl"
        >
          <motion.h1 
            className="font-display text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-light tracking-[0.16em] sm:tracking-[0.20em] leading-[1.0] mb-3 sm:mb-4 text-white drop-shadow-lg"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
          >
            PB ENTERPRISE
          </motion.h1>
          
          <motion.div 
            className="h-0.5 w-16 sm:w-24 bg-gradient-to-r from-[#C9A66B] via-[#D8A7B1] to-[#C9A66B] mb-4 sm:mb-5 mx-auto lg:mx-0 gold-glow"
            initial={{ width: 0 }}
            animate={{ width: 64 }}
            transition={{ delay: 0.4, duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
          />
          
          <motion.p 
            className="font-display italic text-sm sm:text-base md:text-lg lg:text-xl text-[#E8DCCF] mb-3 sm:mb-4 drop-shadow"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
          >
            Luxury Beauty & Professional Care
          </motion.p>
          
          <motion.p 
            className="font-body text-xs sm:text-sm md:text-base text-[#FFF8F5]/90 max-w-lg mx-auto lg:mx-0 mb-6 sm:mb-7 leading-relaxed drop-shadow"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
          >
            Experience premium beauty services, expert salon treatments, and curated K-Beauty 
            products adapted for Indian profiles.
          </motion.p>

          {/* Premium CTA Buttons */}
          <motion.div 
            className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center lg:justify-start font-cta text-xs tracking-[0.24em]"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
          >
            <a href="#book" className="w-full sm:w-auto">
              <motion.button 
                className="w-full px-6 sm:px-8 py-3.5 sm:py-4 bg-gradient-to-r from-[#C9A66B] to-[#D8A7B1] hover:from-[#D8A7B1] hover:to-[#C9A66B] text-white rounded-full transition-all duration-200 uppercase shadow-lg shadow-[#C9A66B]/30 font-semibold"
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              >
                Book Appointment
              </motion.button>
            </a>
            <a href="#products" className="w-full sm:w-auto">
              <motion.button 
                className="w-full px-6 sm:px-8 py-3.5 sm:py-4 border border-[#C9A66B]/60 hover:border-[#C9A66B] hover:bg-[#C9A66B]/10 text-white rounded-full backdrop-blur-sm transition-all duration-200 uppercase font-semibold"
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              >
                View Products
              </motion.button>
            </a>
          </motion.div>

          {/* Stats Row - Desktop - now sits in normal flow below the text/CTAs instead of
              floating absolutely, so it can never overlap the hero copy on tall content. */}
          <motion.div
            className="hidden lg:flex mt-8 bg-[#3D2318]/85 rounded-xl border border-[#C9A66B]/30 shadow-xl shadow-[#3D312C]/40 w-fit backdrop-blur-sm"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
          >
            {stats.map((stat, idx) => (
              <CounterStat
                key={idx}
                stat={stat}
                delay={1.4 + (idx * 0.2)}
                orientation="horizontal"
              />
            ))}
          </motion.div>
        </motion.div>
      </div>

      {/* Tablet Stats Panel - Medium Screens - Left Bottom */}
      <motion.div 
        className="hidden md:block lg:hidden absolute z-20 bg-[#3D2318]/85 backdrop-blur-sm
          rounded-lg border border-[#C9A66B]/20
          bottom-6 left-6 right-6
          shadow-lg shadow-[#3D312C]/30"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.8, duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
      >
        {/* Stats List - Compact for Tablet */}
        <div className="flex flex-col">
          {stats.map((stat, idx) => (
            <CounterStat 
              key={idx} 
              stat={stat} 
              delay={1.4 + (idx * 0.2)}
            />
          ))}
        </div>
      </motion.div>

      {/* Mobile Stats Bar - Bottom Fixed (Ultra Compact) */}
      <motion.div 
        className="md:hidden absolute z-20 bottom-0 left-0 right-0 bg-[#3D2318]/90 border-t border-[#C9A66B]/20 backdrop-blur-sm"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8, duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
      >
        <div className="grid grid-cols-4 gap-0">
          {stats.map((stat, idx) => (
            <CounterStat 
              key={idx} 
              stat={stat} 
              delay={1.4 + (idx * 0.15)}
              isMobile
            />
          ))}
        </div>
      </motion.div>

      {/* Scroll Indicator - Centered */}
      <motion.div 
        className="absolute bottom-6 sm:bottom-8 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1, duration: 0.4 }}
      >
        <span className="text-[8px] md:text-[10px] uppercase tracking-widest text-[#E8DCCF]/60">Scroll</span>
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
          className="w-[1px] h-6 md:h-12 bg-gradient-to-b from-[#C9A66B] to-transparent"
        />
      </motion.div>
    </section>
  );
}
