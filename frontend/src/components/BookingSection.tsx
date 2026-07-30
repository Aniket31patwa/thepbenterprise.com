'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';

interface BookingFormData {
  name: string;
  email: string;
  phone: string;
  service: string;
  date: string;
  time: string;
  message: string;
}

export default function BookingSection() {
  const [formData, setFormData] = useState<BookingFormData>({
    name: '',
    email: '',
    phone: '',
    service: '',
    date: '',
    time: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setIsSubmitting(false);
    setIsSubmitted(true);
    
    // Reset after 3 seconds
    setTimeout(() => {
      setIsSubmitted(false);
      setFormData({
        name: '',
        email: '',
        phone: '',
        service: '',
        date: '',
        time: '',
        message: '',
      });
    }, 3000);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  return (
    <section id="book" className="py-24 bg-gradient-to-b from-[#FFF8F5] to-[#F5D7DE]/20 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-16">
          <motion.span 
            className="font-cta text-xs tracking-widest text-[#C9A66B] uppercase block mb-2"
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            Reserve Your Experience
          </motion.span>
          <motion.h2 
            className="font-display text-3xl md:text-5xl text-[#3D312C]"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
          >
            Book an Appointment
          </motion.h2>
          <motion.div 
            className="h-[1px] w-20 bg-[#E8DCCF] mx-auto mt-4"
            initial={{ width: 0 }}
            whileInView={{ width: 80 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
          />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
          className="luxury-card p-8 md:p-12"
        >
          {isSubmitted ? (
            <motion.div 
              className="text-center py-12"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <div className="w-20 h-20 rounded-full bg-[#C9A66B]/20 flex items-center justify-center mx-auto mb-6">
                <svg className="w-10 h-10 text-[#C9A66B]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="font-display text-2xl text-[#3D312C] mb-2">Booking Received!</h3>
              <p className="font-body text-[#3D312C]/70">We'll confirm your appointment shortly via WhatsApp.</p>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block font-body text-xs uppercase tracking-wider text-[#3D312C]/70 mb-2">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 rounded-xl border border-[#E8DCCF] bg-white focus:border-[#C9A66B] focus:ring-2 focus:ring-[#C9A66B]/20 outline-none transition-all duration-300 font-body"
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label className="block font-body text-xs uppercase tracking-wider text-[#3D312C]/70 mb-2">
                    Email *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 rounded-xl border border-[#E8DCCF] bg-white focus:border-[#C9A66B] focus:ring-2 focus:ring-[#C9A66B]/20 outline-none transition-all duration-300 font-body"
                    placeholder="your@email.com"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block font-body text-xs uppercase tracking-wider text-[#3D312C]/70 mb-2">
                    Phone *
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 rounded-xl border border-[#E8DCCF] bg-white focus:border-[#C9A66B] focus:ring-2 focus:ring-[#C9A66B]/20 outline-none transition-all duration-300 font-body"
                    placeholder="+91 XXXXX XXXXX"
                  />
                </div>
                <div>
                  <label className="block font-body text-xs uppercase tracking-wider text-[#3D312C]/70 mb-2">
                    Service *
                  </label>
                  <select
                    name="service"
                    value={formData.service}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 rounded-xl border border-[#E8DCCF] bg-white focus:border-[#C9A66B] focus:ring-2 focus:ring-[#C9A66B]/20 outline-none transition-all duration-300 font-body"
                  >
                    <option value="">Select a service</option>
                    <option value="hair">Hair Care & Styling</option>
                    <option value="skin">Skin Care & Facials</option>
                    <option value="spa">Spa & Massage</option>
                    <option value="bridal">Bridal Services</option>
                    <option value="makeup">Makeup</option>
                    <option value="nails">Nail Art</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block font-body text-xs uppercase tracking-wider text-[#3D312C]/70 mb-2">
                    Preferred Date *
                  </label>
                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 rounded-xl border border-[#E8DCCF] bg-white focus:border-[#C9A66B] focus:ring-2 focus:ring-[#C9A66B]/20 outline-none transition-all duration-300 font-body"
                  />
                </div>
                <div>
                  <label className="block font-body text-xs uppercase tracking-wider text-[#3D312C]/70 mb-2">
                    Preferred Time *
                  </label>
                  <select
                    name="time"
                    value={formData.time}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 rounded-xl border border-[#E8DCCF] bg-white focus:border-[#C9A66B] focus:ring-2 focus:ring-[#C9A66B]/20 outline-none transition-all duration-300 font-body"
                  >
                    <option value="">Select a time</option>
                    <option value="morning">Morning (9AM - 12PM)</option>
                    <option value="afternoon">Afternoon (12PM - 4PM)</option>
                    <option value="evening">Evening (4PM - 8PM)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-body text-xs uppercase tracking-wider text-[#3D312C]/70 mb-2">
                  Special Requests
                </label>
                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl border border-[#E8DCCF] bg-white focus:border-[#C9A66B] focus:ring-2 focus:ring-[#C9A66B]/20 outline-none transition-all duration-300 font-body resize-none"
                  placeholder="Any special requirements or preferences..."
                />
              </div>

              <motion.button
                type="submit"
                disabled={isSubmitting}
                className="premium-luxury-btn w-full py-4 disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden group"
                whileHover={{ scale: isSubmitting ? 1 : 1.02 }}
                whileTap={{ scale: isSubmitting ? 1 : 0.98 }}
              >
                <span className="absolute inset-0 bg-gradient-to-r from-[#C9A66B] via-[#D8A7B1] to-[#C9A66B] bg-[length:200%_100%] animate-shimmer" />
                <span className="relative z-10 font-cta text-xs tracking-widest uppercase text-white flex items-center justify-center gap-3">
                  {isSubmitting ? (
                    <>
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Processing...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Confirm Booking
                    </>
                  )}
                </span>
              </motion.button>
            </form>
          )}
        </motion.div>
      </div>
    </section>
  );
}
