'use client';

import { motion } from 'framer-motion';
import journey1 from '../assets/journey/journey-1.jpg';
import journey2 from '../assets/journey/journey-2.jpg';
import journey3 from '../assets/journey/journey-3.jpg';
import journey4 from '../assets/journey/journey-4.jpg';
import journey5 from '../assets/journey/journey-5.jpg';

interface AboutSectionProps {
  journeyImages?: string[];
}

export default function AboutSection({ journeyImages = [] }: AboutSectionProps) {
  const features = [
    {
      icon: '✨',
      title: 'Best Service',
      description: 'Curated K-Beauty formulations adapted for Indian skin and hair types'
    },
    {
      icon: '👩‍⚕️',
      title: 'Educate About Product Ingredient',
      description: 'Certified specialists with years of experience in luxury beauty care'
    },
    {
      icon: '🌿',
      title: 'Best Quality Products',
      description: 'Natural, chemical-free products that nurture your beauty'
    },
    {
      icon: '💎',
      title: 'Build Trust',
      description: 'Premium ambiance designed for ultimate relaxation and pampering'
    }
  ];

  const galleryImages = journeyImages.length > 0 ? journeyImages : [journey1, journey2, journey3, journey4, journey5];

  return (
    <section id="about" className="py-24 bg-[#FFF8F5] px-4">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Content */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <span className="font-cta text-xs tracking-widest text-[#C9A66B] uppercase block mb-2">
              Our Story
            </span>
            <h2 className="font-display text-3xl md:text-5xl text-[#3D312C] mb-6">
              Our Journey
            </h2>
            <p className="font-body text-[#3D312C]/70 leading-relaxed mb-6">
              After building 16 years of professional experience in the beauty and glamour industry, 
              our founder transformed a vision into reality by launching PB Enterprise on 10th May 2024 
              in partnership with Keralooks Professionals. Driven by a passion for quality and customer empowerment, 
              the brand was established with a commitment to delivering premium hair care solutions.
            </p>
            <p className="font-body text-[#3D312C]/70 leading-relaxed mb-8">
              Today, PB Enterprise continues to grow through customer trust, positive reviews, and a 
              strong focus on product excellence. Our mission is to educate customers about the 
              ingredients used in our products while providing exceptional service, transparency, 
              and uncompromising quality.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {features.map((feature, index) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="flex gap-4"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#F5D7DE] flex items-center justify-center flex-shrink-0 text-xl">
                    {feature.icon}
                  </div>
                  <div>
                    <h4 className="font-display text-base text-[#3D312C] mb-1">{feature.title}</h4>
                    <p className="font-body text-xs text-[#3D312C]/60">{feature.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Image Grid */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="relative"
          >
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-3">
                <motion.div 
                  className="rounded-[24px] overflow-hidden aspect-[3/4] luxury-card"
                  whileHover={{ scale: 1.02 }}
                >
                  <img 
                    src={galleryImages[0]} 
                    alt="PB Enterprise journey image 1" 
                    className="w-full h-full object-cover"
                  />
                </motion.div>
                <motion.div 
                  className="rounded-[24px] overflow-hidden aspect-[4/3] luxury-card"
                  whileHover={{ scale: 1.02 }}
                >
                  <img 
                    src={galleryImages[3] || galleryImages[0]} 
                    alt="PB Enterprise journey image 4" 
                    className="w-full h-full object-cover"
                  />
                </motion.div>
              </div>
              <div className="space-y-3 pt-8">
                <motion.div 
                  className="rounded-[24px] overflow-hidden aspect-[4/3] luxury-card"
                  whileHover={{ scale: 1.02 }}
                >
                  <img 
                    src={galleryImages[1] || galleryImages[0]} 
                    alt="PB Enterprise journey image 2" 
                    className="w-full h-full object-cover"
                  />
                </motion.div>
                <motion.div 
                  className="rounded-[24px] overflow-hidden aspect-[4/3] luxury-card"
                  whileHover={{ scale: 1.02 }}
                >
                  <img 
                    src={galleryImages[2] || galleryImages[0]} 
                    alt="PB Enterprise journey image 3" 
                    className="w-full h-full object-cover"
                  />
                </motion.div>
              </div>
              <div className="pt-16">
                <motion.div 
                  className="rounded-[24px] overflow-hidden aspect-[3/4] luxury-card"
                  whileHover={{ scale: 1.02 }}
                >
                  <img 
                    src={galleryImages[4] || galleryImages[0]} 
                    alt="PB Enterprise journey image 5" 
                    className="w-full h-full object-cover"
                  />
                </motion.div>
              </div>
            </div>

            {/* Decorative Element */}
            <motion.div 
              className="absolute -bottom-6 -left-6 w-32 h-32 bg-[#C9A66B]/10 rounded-full blur-2xl"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 3, repeat: Infinity }}
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
