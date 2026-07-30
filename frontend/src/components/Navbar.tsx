'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import logoIcon from '../assets/logo-icon.png';

interface Service {
  id: string;
  name: string;
  icon: string;
}

interface NavbarProps {
  services?: Service[];
  onSelectService?: (name: string) => void;
}

export default function Navbar({ services = [], onSelectService }: NavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isServicesOpen, setIsServicesOpen] = useState(false);
  const [isMobileServicesOpen, setIsMobileServicesOpen] = useState(false);
  const servicesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close the desktop dropdown when clicking outside it
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (servicesRef.current && !servicesRef.current.contains(e.target as Node)) {
        setIsServicesOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navLinks = [
    { name: 'Products', href: '#products' },
    { name: 'Team', href: '#team' },
    { name: 'About', href: '#about' },
    { name: 'Contact', href: '#contact' },
  ];

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled ? 'glass-nav py-4' : 'bg-transparent py-6'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
        {/* Logo */}
        <motion.a
          href="#"
          className="flex items-center gap-3"
          whileHover={{ scale: 1.02 }}
        >
          <div className="w-10 h-10 rounded-full overflow-hidden ring-1 ring-[#C9A66B]/30">
            <img src={logoIcon} alt="PB Enterprise" className="w-full h-full object-cover" />
          </div>
          <span className="font-display text-xl font-semibold text-[#3D312C] tracking-wide">
            PB ENTERPRISE
          </span>
        </motion.a>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-8">
          {/* Services Dropdown */}
          <div className="relative" ref={servicesRef}>
            <button
              onClick={() => setIsServicesOpen((v) => !v)}
              className="flex items-center gap-1 font-body text-sm text-[#3D312C] hover:text-[#C9A66B] transition-colors duration-300 tracking-wide"
              aria-expanded={isServicesOpen}
            >
              Services
              <motion.svg
                className="w-3.5 h-3.5"
                animate={{ rotate: isServicesOpen ? 180 : 0 }}
                transition={{ duration: 0.2 }}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </motion.svg>
            </button>

            <AnimatePresence>
              {isServicesOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.2 }}
                  className="absolute top-full left-1/2 -translate-x-1/2 mt-4 w-[min(90vw,320px)] bg-white rounded-2xl shadow-2xl border border-[#E8DCCF]/50 p-3"
                >
                  {services.length === 0 ? (
                    <p className="py-4 text-center font-body text-sm text-[#3D312C]/50">
                      No services available.
                    </p>
                  ) : (
                    services.map((service) => (
                      <a
                        key={service.id}
                        href="#products"
                        onClick={() => { onSelectService?.(service.name); setIsServicesOpen(false); }}
                        className="flex items-center gap-3 p-3 rounded-xl hover:bg-[#FFF8F5] transition-colors duration-200"
                      >
                        <span className="w-9 h-9 flex items-center justify-center rounded-lg bg-gradient-to-br from-[#C9A66B]/15 to-[#D8A7B1]/15 text-lg shrink-0">
                          {service.icon}
                        </span>
                        <span className="font-body text-sm text-[#3D312C]">{service.name}</span>
                      </a>
                    ))
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {navLinks.map((link) => (
            <motion.a
              key={link.name}
              href={link.href}
              className="font-body text-sm text-[#3D312C] hover:text-[#C9A66B] transition-colors duration-300 tracking-wide"
              whileHover={{ y: -2 }}
            >
              {link.name}
            </motion.a>
          ))}
          <motion.a
            href="#book"
            className="font-cta text-xs tracking-widest uppercase px-6 py-3 bg-[#D8A7B1] hover:bg-[#C9A66B] text-white rounded-full transition-all duration-300 shadow-md hover:shadow-lg"
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.95 }}
          >
            Book Now
          </motion.a>
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="md:hidden p-2 text-[#3D312C]"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {isMobileMenuOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="md:hidden glass-nav mt-4 mx-6 rounded-2xl overflow-hidden"
          >
            <div className="flex flex-col p-6 gap-4">
              {/* Services accordion */}
              <div className="border-b border-[#E8DCCF]/30 pb-2">
                <button
                  onClick={() => setIsMobileServicesOpen((v) => !v)}
                  className="w-full flex items-center justify-between font-body text-base text-[#3D312C] py-2"
                  aria-expanded={isMobileServicesOpen}
                >
                  Services
                  <motion.svg
                    className="w-4 h-4"
                    animate={{ rotate: isMobileServicesOpen ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </motion.svg>
                </button>
                <AnimatePresence>
                  {isMobileServicesOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="flex flex-col gap-1 pb-2">
                        {services.map((service) => (
                          <a
                            key={service.id}
                            href="#products"
                            onClick={() => { onSelectService?.(service.name); setIsMobileMenuOpen(false); setIsMobileServicesOpen(false); }}
                            className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-[#FFF8F5]"
                          >
                            <span className="text-base">{service.icon}</span>
                            <span className="font-body text-sm text-[#3D312C]">{service.name}</span>
                          </a>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {navLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="font-body text-base text-[#3D312C] py-2 border-b border-[#E8DCCF]/30"
                >
                  {link.name}
                </a>
              ))}
              <a
                href="#book"
                onClick={() => setIsMobileMenuOpen(false)}
                className="font-cta text-xs tracking-widest uppercase px-6 py-3 bg-[#D8A7B1] text-white rounded-full text-center mt-2"
              >
                Book Now
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}
