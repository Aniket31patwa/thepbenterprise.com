'use client';

import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { reviewsApi } from '../lib/api';

interface Testimonial {
  id: string;
  name: string;
  role: string;
  content: string;
  rating: number;
  image: string;
}

interface TestimonialsSectionProps {
  testimonials: Testimonial[];
}

interface TypingTextProps {
  text: string;
  isTyping: boolean;
  onComplete?: () => void;
}

function TypingText({ text, isTyping, onComplete }: TypingTextProps) {
  const [displayedText, setDisplayedText] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (!isTyping) {
      setDisplayedText(text);
      setCurrentIndex(text.length);
      return;
    }

    setDisplayedText('');
    setCurrentIndex(0);

    const timer = setInterval(() => {
      setCurrentIndex(prev => {
          if (prev >= text.length) {
            clearInterval(timer);
            if (onComplete) setTimeout(onComplete, 0);
            return prev;
          }
        return prev + 1;
      });
    }, 30);

    return () => clearInterval(timer);
  }, [text, isTyping, onComplete]);

  useEffect(() => {
    setDisplayedText(text.slice(0, currentIndex));
  }, [currentIndex, text]);

  return (
    <span className="font-display text-lg md:text-xl text-[#3D312C] italic leading-relaxed">
      {displayedText}
      {isTyping && currentIndex < text.length && (
        <motion.span
          animate={{ opacity: [1, 0] }}
          transition={{ duration: 0.5, repeat: Infinity }}
          className="inline-block w-0.5 h-5 bg-[#C9A66B] ml-1"
        />
      )}
    </span>
  );
}

export default function TestimonialsSection({ testimonials }: TestimonialsSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isTyping, setIsTyping] = useState(true);
  const [hasTyped, setHasTyped] = useState<{[key: number]: boolean}>({});

  const handleTestimonialChange = (index: number) => {
    setActiveIndex(index);
    setIsTyping(!hasTyped[index]);
  };

  const handleTypingComplete = () => {
    setHasTyped(prev => ({ ...prev, [activeIndex]: true }));
    setIsTyping(false);
  };

  useEffect(() => {
    setIsTyping(!hasTyped[activeIndex]);
  }, [activeIndex, hasTyped]);

  return (
    <section id="testimonials" className="py-24 bg-gradient-to-b from-[#F5D7DE]/20 to-[#FFF8F5] px-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <motion.span 
            className="font-cta text-xs tracking-widest text-[#C9A66B] uppercase block mb-2"
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            Client Stories
          </motion.span>
          <motion.h2 
            className="font-display text-3xl md:text-5xl text-[#3D312C]"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
          >
            What Our Clients Say
          </motion.h2>
          <motion.div 
            className="h-[1px] w-20 bg-[#E8DCCF] mx-auto mt-4"
            initial={{ width: 0 }}
            whileInView={{ width: 80 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
          />
        </div>

        {/* Featured Testimonial */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="luxury-card p-8 md:p-12 mb-12 cursor-pointer"
          onClick={() => setIsTyping(true)}
        >
          <div className="flex flex-col md:flex-row gap-8 items-center">
            <motion.div 
              className="w-24 h-24 rounded-full overflow-hidden flex-shrink-0"
              whileHover={{ scale: 1.05 }}
            >
              <img 
                src={testimonials[activeIndex].image} 
                alt={testimonials[activeIndex].name}
                className="w-full h-full object-cover"
              />
            </motion.div>
            <div className="flex-1 text-center md:text-left">
              <div className="flex justify-center md:justify-start gap-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <motion.svg 
                    key={i} 
                    className={`w-5 h-5 ${i < testimonials[activeIndex].rating ? 'text-[#C9A66B]' : 'text-[#E8DCCF]'}`}
                    fill="currentColor" 
                    viewBox="0 0 20 20"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </motion.svg>
                ))}
              </div>
              <blockquote className="mb-4 min-h-[80px]">
                <TypingText 
                  text={testimonials[activeIndex].content}
                  isTyping={isTyping}
                  onComplete={handleTypingComplete}
                />
              </blockquote>
              <div>
                <p className="font-body text-sm font-semibold text-[#3D312C]">{testimonials[activeIndex].name}</p>
                <p className="font-body text-xs text-[#3D312C]/60">{testimonials[activeIndex].role}</p>
              </div>
              
              {/* Click hint */}
              <motion.p 
                className="text-[10px] text-[#3D312C]/40 mt-3 flex items-center justify-center md:justify-start gap-2"
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
                </svg>
                Click to replay animation
              </motion.p>
            </div>
          </div>
        </motion.div>

        {/* Testimonial Navigation */}
        <div className="flex justify-center gap-3 flex-wrap">
          {testimonials.map((testimonial, index) => (
            <motion.button
              key={testimonial.id}
              onClick={() => handleTestimonialChange(index)}
              className={`w-16 h-16 rounded-full overflow-hidden border-2 transition-all duration-300 ${
                activeIndex === index 
                  ? 'border-[#C9A66B] scale-110 shadow-lg' 
                  : 'border-transparent opacity-60 hover:opacity-100'
              }`}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
            >
              <img 
                src={testimonial.image} 
                alt={testimonial.name}
                className="w-full h-full object-cover"
              />
            </motion.button>
          ))}
        </div>

        <ReviewForm />
      </div>
    </section>
  );
}

function ReviewForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (rating === 0) {
      setError('Please select a star rating.');
      return;
    }
    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (comment.trim().length < 5) {
      setError('Please write a short review.');
      return;
    }

    setStatus('submitting');
    try {
      const res = await reviewsApi.create({
        rating,
        comment: comment.trim(),
        guestName: name.trim(),
        guestEmail: email.trim() || undefined,
      });
      if (!res.success) {
        throw new Error(res.error || 'Failed to submit review');
      }
      setStatus('success');
      setName('');
      setEmail('');
      setRating(0);
      setComment('');
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
      className="max-w-xl mx-auto mt-16 luxury-card bg-white p-6 md:p-8"
    >
      {status === 'success' ? (
        <div className="text-center py-6">
          <div className="text-4xl mb-3">🌸</div>
          <h3 className="font-display text-xl text-[#3D312C] mb-2">Thank you!</h3>
          <p className="font-body text-sm text-[#3D312C]/60">
            Your review has been submitted and will appear here once approved.
          </p>
          <button
            onClick={() => setStatus('idle')}
            className="mt-4 font-cta text-xs tracking-widest uppercase text-[#C9A66B] hover:text-[#3D312C] transition-colors"
          >
            Write another review
          </button>
        </div>
      ) : (
        <>
          <h3 className="font-display text-xl md:text-2xl text-[#3D312C] text-center mb-1">
            Share Your Experience
          </h3>
          <p className="font-body text-sm text-[#3D312C]/60 text-center mb-6">
            We'd love to hear what you think.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Star rating */}
            <div className="flex justify-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="text-3xl leading-none transition-transform hover:scale-110"
                  aria-label={`${star} star${star > 1 ? 's' : ''}`}
                >
                  <span className={(hoverRating || rating) >= star ? 'text-[#C9A66B]' : 'text-[#E8DCCF]'}>
                    ★
                  </span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full px-4 py-3 rounded-xl border border-[#E8DCCF] bg-white focus:border-[#C9A66B] focus:ring-2 focus:ring-[#C9A66B]/20 outline-none transition-all duration-300 font-body text-sm"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email (optional)"
                className="w-full px-4 py-3 rounded-xl border border-[#E8DCCF] bg-white focus:border-[#C9A66B] focus:ring-2 focus:ring-[#C9A66B]/20 outline-none transition-all duration-300 font-body text-sm"
              />
            </div>

            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell us about your visit..."
              rows={4}
              className="w-full px-4 py-3 rounded-xl border border-[#E8DCCF] bg-white focus:border-[#C9A66B] focus:ring-2 focus:ring-[#C9A66B]/20 outline-none transition-all duration-300 font-body text-sm resize-none"
            />

            {error && (
              <p className="text-red-500 text-xs font-body text-center">{error}</p>
            )}

            <motion.button
              type="submit"
              disabled={status === 'submitting'}
              className="w-full py-3.5 premium-luxury-btn disabled:opacity-50 disabled:cursor-not-allowed"
              whileHover={{ scale: status === 'submitting' ? 1 : 1.02 }}
              whileTap={{ scale: status === 'submitting' ? 1 : 0.98 }}
            >
              <span className="relative z-10 font-cta text-xs tracking-widest uppercase text-white">
                {status === 'submitting' ? 'Submitting...' : 'Submit Review'}
              </span>
            </motion.button>
          </form>
        </>
      )}
    </motion.div>
  );
}
