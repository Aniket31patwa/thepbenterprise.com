'use client';

import { motion } from 'framer-motion';
import logoIcon from '../assets/logo-icon.png';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    services: [
      { name: 'Spa Rituals', href: '#book' },
      { name: 'Home Care', href: '#book' },
      { name: 'Treatment', href: '#book' },
      { name: 'Hair Protector', href: '#book' },
      { name: 'New Arrivals', href: '#book' },
      { name: 'Best Seller', href: '#book' },
    ],
    company: [
      { name: 'About Us', href: '#about' },
      { name: 'Organizational Tree', href: '#team' },
    ],
    support: [
      { name: 'Contact', href: '#contact' },
      { name: 'Review', href: '#testimonials' },
      { name: 'Privacy Policy', href: '#contact' },
      { name: 'Terms of Service', href: '#contact' },
    ],
  };

  return (
    <footer className="bg-[#3D312C] text-[#E8DCCF] pt-20 pb-10">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 mb-16">
          {/* Brand Column */}
          <div className="lg:col-span-2">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-full overflow-hidden ring-1 ring-[#C9A66B]/40">
                  <img src={logoIcon} alt="PB Enterprise" className="w-full h-full object-cover" />
                </div>
                <span className="font-display text-2xl font-semibold text-white tracking-wide">
                  PB ENTERPRISE
                </span>
              </div>
              <p className="font-body text-sm text-[#E8DCCF]/70 leading-relaxed mb-6 max-w-sm">
                Experience premium beauty services, expert salon treatments, and curated K-Beauty 
                inspired products custom-tailored for Indian structural profiles.
              </p>
              <div className="flex gap-4">
                {['instagram', 'facebook', 'twitter', 'youtube'].map((social) => (
                  <motion.a
                    key={social}
                    href="#"
                    className="w-10 h-10 rounded-full border border-[#E8DCCF]/30 flex items-center justify-center hover:bg-[#C9A66B] hover:border-[#C9A66B] transition-all duration-300"
                    whileHover={{ scale: 1.1 }}
                  >
                    <span className="sr-only">{social}</span>
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="4" />
                    </svg>
                  </motion.a>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Services Links */}
          <div>
            <motion.h4
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="font-cta text-xs tracking-widest uppercase text-[#C9A66B] mb-6"
            >
              Services
            </motion.h4>
            <ul className="space-y-3">
              {footerLinks.services.map((link) => (
                <motion.li
                  key={link.name}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4 }}
                >
                  <a href={link.href} className="font-body text-sm text-[#E8DCCF]/70 hover:text-[#C9A66B] transition-colors duration-300">
                    {link.name}
                  </a>
                </motion.li>
              ))}
            </ul>
          </div>

          {/* Company Links */}
          <div>
            <motion.h4
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="font-cta text-xs tracking-widest uppercase text-[#C9A66B] mb-6"
            >
              Company
            </motion.h4>
            <ul className="space-y-3">
              {footerLinks.company.map((link) => (
                <motion.li
                  key={link.name}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4 }}
                >
                  <a href={link.href} className="font-body text-sm text-[#E8DCCF]/70 hover:text-[#C9A66B] transition-colors duration-300">
                    {link.name}
                  </a>
                </motion.li>
              ))}
            </ul>
          </div>

          {/* Support Links */}
          <div>
            <motion.h4
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="font-cta text-xs tracking-widest uppercase text-[#C9A66B] mb-6"
            >
              Support
            </motion.h4>
            <ul className="space-y-3">
              {footerLinks.support.map((link) => (
                <motion.li
                  key={link.name}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4 }}
                >
                  <a href={link.href} className="font-body text-sm text-[#E8DCCF]/70 hover:text-[#C9A66B] transition-colors duration-300">
                    {link.name}
                  </a>
                </motion.li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="pt-8 border-t border-[#E8DCCF]/20 flex flex-col md:flex-row justify-between items-center gap-4"
        >
          <p className="font-body text-xs text-[#E8DCCF]/50">
            © {currentYear} PB ENTERPRISE. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <span className="font-body text-xs text-[#E8DCCF]/50">Crafted with luxury in mind</span>
          </div>
        </motion.div>
      </div>
    </footer>
  );
}
