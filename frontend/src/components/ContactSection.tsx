'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';

const API = (import.meta as any).env?.VITE_API_URL || '/api';

export default function ContactSection() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('sending');
    setErrorMsg('');
    try {
      const res = await fetch(`${API}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to send');
      setStatus('sent');
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
      setTimeout(() => setStatus('idle'), 4000);
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Failed to send');
    }
  };

  const contactInfo = [
    { icon: '📍', title: 'Visit Us', details: ['BA - 8/1, Jyangra Rabindrapally', 'Baguiati, Kolkata - 700059'], href: 'https://maps.app.goo.gl/W3YxaShAXrjFYLhd7' },
    { icon: '📞', title: 'Call Us', details: ['+91 93404 64981'], href: 'tel:+919340464981' },
    { icon: '💬', title: 'WhatsApp', details: ['+91 93404 64981'], href: 'https://wa.me/919340464981' },
    { icon: '✉️', title: 'Email Us', details: ['thepbenterprise.official@gmail.com'], href: 'mailto:thepbenterprise.official@gmail.com' },
    { icon: '🌐', title: 'Website', details: ['thepbenterprise.com'], href: 'https://thepbenterprise.com' },
    { icon: '🕐', title: 'Opening Hours', details: ['Mon - Sat: 11 AM - 7 PM', 'Sunday: Closed'] },
  ];

  return (
    <section id="contact" className="py-20 md:py-24 bg-[#3D312C] px-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-14">
          <motion.span className="font-cta text-xs tracking-widest text-[#C9A66B] uppercase block mb-2" initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>Get In Touch</motion.span>
          <motion.h2 className="font-display text-3xl md:text-5xl text-white" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.1 }}>Contact Information</motion.h2>
          <motion.div className="h-[1px] w-20 bg-[#C9A66B] mx-auto mt-4" initial={{ width: 0 }} whileInView={{ width: 80 }} viewport={{ once: true }} transition={{ delay: 0.2 }} />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 md:gap-6 mb-14">
          {contactInfo.map((info, index) => {
            const CardTag: any = info.href ? motion.a : motion.div;
            return (
              <CardTag
                key={info.title}
                {...(info.href ? { href: info.href, target: '_blank', rel: 'noopener noreferrer' } : {})}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.08 }}
                whileHover={info.href ? { y: -4 } : {}}
                className={`text-center p-4 md:p-6 rounded-[20px] bg-[#3D312C]/60 border border-[#E8DCCF]/20 block ${info.href ? 'cursor-pointer hover:border-[#C9A66B]/50 transition-colors duration-300' : ''}`}
              >
                <div className="text-2xl md:text-3xl mb-2 md:mb-3">{info.icon}</div>
                <h3 className="font-cta text-[10px] md:text-xs tracking-widest uppercase text-[#C9A66B] mb-2">{info.title}</h3>
                {info.details.map((d, i) => (
                  <p key={i} className="font-body text-[11px] md:text-xs text-[#E8DCCF]/70 break-words px-1 leading-snug">{d}</p>
                ))}
              </CardTag>
            );
          })}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="grid lg:grid-cols-2 gap-8 items-stretch"
        >
          <form onSubmit={submit} className="bg-white rounded-[24px] p-6 md:p-8 shadow-2xl">
            <h3 className="font-display text-2xl md:text-3xl text-[#3D312C] mb-1">Send an enquiry</h3>
            <p className="font-body text-sm text-[#3D312C]/60 mb-6">We respond within one business day.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input required data-testid="contact-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" className="col-span-1 md:col-span-2 px-4 py-3 rounded-xl border border-[#E8DCCF] focus:border-[#C9A66B] focus:ring-2 focus:ring-[#C9A66B]/20 outline-none font-body text-sm" />
              <input required type="email" data-testid="contact-email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" className="px-4 py-3 rounded-xl border border-[#E8DCCF] focus:border-[#C9A66B] focus:ring-2 focus:ring-[#C9A66B]/20 outline-none font-body text-sm" />
              <input data-testid="contact-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone (optional)" className="px-4 py-3 rounded-xl border border-[#E8DCCF] focus:border-[#C9A66B] focus:ring-2 focus:ring-[#C9A66B]/20 outline-none font-body text-sm" />
              <input data-testid="contact-subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Subject" className="col-span-1 md:col-span-2 px-4 py-3 rounded-xl border border-[#E8DCCF] focus:border-[#C9A66B] focus:ring-2 focus:ring-[#C9A66B]/20 outline-none font-body text-sm" />
              <textarea required data-testid="contact-message" rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Your message" className="col-span-1 md:col-span-2 px-4 py-3 rounded-xl border border-[#E8DCCF] focus:border-[#C9A66B] focus:ring-2 focus:ring-[#C9A66B]/20 outline-none font-body text-sm resize-none" />
            </div>
            <button
              type="submit"
              data-testid="contact-submit-btn"
              disabled={status === 'sending'}
              className="mt-5 w-full py-4 premium-luxury-btn disabled:opacity-50"
            >
              <span className="relative z-10 font-cta text-xs tracking-widest uppercase text-white">
                {status === 'sending' ? 'Sending…' : status === 'sent' ? 'Message sent ✓' : 'Send Message'}
              </span>
            </button>
            {status === 'error' && <p className="mt-3 text-red-500 text-xs font-body">{errorMsg}</p>}
            {status === 'sent' && <p className="mt-3 text-emerald-600 text-xs font-body">Thank you! We'll be in touch shortly.</p>}
          </form>

          <div className="luxury-card overflow-hidden">
            <div className="aspect-video relative">
              <iframe
                title="PB Enterprise location"
                src="https://maps.google.com/maps?q=BA-8%2F1%2C%20Jyangra%20Rabindrapally%2C%20Near%20New%20Town%20Hospital%2C%20Taltala%2C%20Baguiati%2C%20Kolkata%20700059&t=&z=15&ie=UTF8&iwloc=&output=embed"
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
            <div className="p-4 bg-white flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="font-body text-xs text-[#3D312C]/60 text-center sm:text-left">
                BA - 8/1, Jyangra Rabindrapally, Kolkata - 700059
              </p>
              <a
                href="https://maps.app.goo.gl/W3YxaShAXrjFYLhd7"
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 font-cta text-xs tracking-widest uppercase px-5 py-2.5 bg-[#D8A7B1] hover:bg-[#C9A66B] text-white rounded-full transition-all duration-300 whitespace-nowrap"
              >
                Get Directions
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
