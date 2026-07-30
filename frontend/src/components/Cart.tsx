'use client';

import { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const API = ((import.meta as any).env?.VITE_API_URL as string) || '/api';

export interface CartItem {
  id: string;
  name: string;
  variant?: string;
  price: number;
  quantity: number;
  imageUrl?: string;
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  total: number;
  isOpen: boolean;
  addItem: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => void;
  updateQty: (id: string, variant: string | undefined, qty: number) => void;
  removeItem: (id: string, variant?: string) => void;
  clear: () => void;
  openCart: () => void;
  closeCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function keyOf(id: string, variant?: string) {
  return `${id}__${variant || ''}`;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('pb_cart');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try { localStorage.setItem('pb_cart', JSON.stringify(items)); } catch { /* quota */ }
  }, [items]);

  const value: CartContextValue = useMemo(() => ({
    items,
    count: items.reduce((n, i) => n + i.quantity, 0),
    total: items.reduce((n, i) => n + i.quantity * i.price, 0),
    isOpen,
    addItem: (item) => {
      setItems((prev) => {
        const k = keyOf(item.id, item.variant);
        const existing = prev.find((p) => keyOf(p.id, p.variant) === k);
        if (existing) {
          return prev.map((p) => keyOf(p.id, p.variant) === k ? { ...p, quantity: p.quantity + (item.quantity ?? 1) } : p);
        }
        return [...prev, { ...item, quantity: item.quantity ?? 1 }];
      });
      setIsOpen(true);
    },
    updateQty: (id, variant, qty) => {
      const k = keyOf(id, variant);
      setItems((prev) => prev.flatMap((p) => {
        if (keyOf(p.id, p.variant) !== k) return [p];
        if (qty <= 0) return [];
        return [{ ...p, quantity: qty }];
      }));
    },
    removeItem: (id, variant) => {
      const k = keyOf(id, variant);
      setItems((prev) => prev.filter((p) => keyOf(p.id, p.variant) !== k));
    },
    clear: () => setItems([]),
    openCart: () => setIsOpen(true),
    closeCart: () => setIsOpen(false),
  }), [items, isOpen]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}

export function FloatingCartButton() {
  const { count, openCart } = useCart();
  if (count === 0) return null;
  return (
    <motion.button
      data-testid="floating-cart-btn"
      onClick={openCart}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className="fixed bottom-4 sm:bottom-6 left-4 sm:left-6 z-40 h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-[#D8A7B1] text-white shadow-[0_10px_30px_-8px_rgba(216,167,177,0.7)] flex items-center justify-center hover:bg-[#C9A66B] transition-colors"
      aria-label="Open cart"
    >
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.5 5h15M9 21a1 1 0 100-2 1 1 0 000 2zm10 0a1 1 0 100-2 1 1 0 000 2z" />
      </svg>
      <span data-testid="cart-count" className="absolute -top-1 -right-1 bg-[#3D312C] text-white text-[11px] font-bold rounded-full min-w-[22px] h-[22px] px-1 flex items-center justify-center border-2 border-white">
        {count}
      </span>
    </motion.button>
  );
}

export function CartDrawer() {
  const { items, isOpen, closeCart, updateQty, removeItem, total, count, clear } = useCart();
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', city: '', state: '', pincode: '', notes: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('sending');
    setErrorMsg('');
    try {
      const res = await fetch(`${API}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((i) => ({ name: i.name, quantity: i.quantity, price: i.price, variant: i.variant })),
          customerName: form.name,
          customerPhone: form.phone,
          customerEmail: form.email,
          shippingAddress: form.address,
          city: form.city,
          state: form.state,
          pincode: form.pincode,
          notes: form.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Order failed');
      const url = data.data?.whatsappUrl;
      if (url) window.open(url, '_blank');
      setStatus('sent');
      clear();
      setTimeout(() => { setStatus('idle'); closeCart(); }, 2200);
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Order failed');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 bg-black/40 z-50"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 260, damping: 32 }}
            className="fixed top-0 right-0 h-full w-full sm:max-w-md z-50 bg-[#FFF8F5] shadow-2xl flex flex-col"
            data-testid="cart-drawer"
          >
            <div className="p-5 border-b border-[#E8DCCF] flex items-center justify-between">
              <div>
                <div className="font-cta text-[10px] tracking-widest text-[#C9A66B] uppercase">Your Cart</div>
                <div className="font-display text-xl text-[#3D312C]">{count} item{count === 1 ? '' : 's'}</div>
              </div>
              <button onClick={closeCart} className="w-9 h-9 rounded-full border border-[#E8DCCF] text-[#3D312C] hover:bg-white flex items-center justify-center" aria-label="Close cart" data-testid="close-cart-btn">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {items.length === 0 ? (
                <p className="text-center font-body text-sm text-[#3D312C]/60 py-8">Your cart is empty.</p>
              ) : (
                items.map((it) => (
                  <div key={`${it.id}-${it.variant}`} className="flex gap-3 bg-white rounded-2xl p-3 border border-[#E8DCCF]/60">
                    {it.imageUrl && <img src={it.imageUrl} alt={it.name} className="w-16 h-16 object-cover rounded-lg" />}
                    <div className="flex-1 min-w-0">
                      <p className="font-body text-sm text-[#3D312C] truncate">{it.name}</p>
                      {it.variant && <p className="font-body text-[11px] text-[#3D312C]/60">{it.variant}</p>}
                      <p className="font-display text-sm text-[#C9A66B] mt-1">₹{it.price} × {it.quantity} = ₹{it.price * it.quantity}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex items-center gap-1">
                        <button data-testid="qty-decrease" onClick={() => updateQty(it.id, it.variant, it.quantity - 1)} className="w-6 h-6 rounded-full border border-[#E8DCCF] text-[#3D312C] flex items-center justify-center text-sm">−</button>
                        <span className="w-6 text-center text-sm font-body">{it.quantity}</span>
                        <button data-testid="qty-increase" onClick={() => updateQty(it.id, it.variant, it.quantity + 1)} className="w-6 h-6 rounded-full border border-[#E8DCCF] text-[#3D312C] flex items-center justify-center text-sm">+</button>
                      </div>
                      <button onClick={() => removeItem(it.id, it.variant)} className="text-[10px] text-red-500 hover:underline">remove</button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {items.length > 0 && (
              <form onSubmit={submit} className="border-t border-[#E8DCCF] p-5 space-y-3 bg-white">
                <div className="flex items-center justify-between font-display text-lg text-[#3D312C]">
                  <span>Total</span>
                  <span className="text-[#C9A66B]">₹{total}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input required data-testid="cart-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" className="col-span-2 px-3 py-2 rounded-lg border border-[#E8DCCF] font-body text-sm focus:border-[#C9A66B] outline-none" />
                  <input required data-testid="cart-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone" className="px-3 py-2 rounded-lg border border-[#E8DCCF] font-body text-sm focus:border-[#C9A66B] outline-none" />
                  <input type="email" data-testid="cart-email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email (optional)" className="px-3 py-2 rounded-lg border border-[#E8DCCF] font-body text-sm focus:border-[#C9A66B] outline-none" />
                  <input required data-testid="cart-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Address" className="col-span-2 px-3 py-2 rounded-lg border border-[#E8DCCF] font-body text-sm focus:border-[#C9A66B] outline-none" />
                  <input data-testid="cart-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City" className="px-3 py-2 rounded-lg border border-[#E8DCCF] font-body text-sm focus:border-[#C9A66B] outline-none" />
                  <input data-testid="cart-pincode" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} placeholder="Pincode" className="px-3 py-2 rounded-lg border border-[#E8DCCF] font-body text-sm focus:border-[#C9A66B] outline-none" />
                </div>
                <button
                  type="submit"
                  data-testid="place-order-btn"
                  disabled={status === 'sending'}
                  className="w-full py-3.5 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] disabled:opacity-60 text-white font-cta text-xs tracking-widest uppercase transition-colors flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M20.52 3.48A11.86 11.86 0 0012.05 0C5.53 0 .23 5.3.23 11.82c0 2.08.55 4.11 1.6 5.9L0 24l6.42-1.68a11.83 11.83 0 005.63 1.43h.01c6.52 0 11.82-5.3 11.82-11.82 0-3.15-1.22-6.11-3.36-8.45zM12.06 21.7h-.01a9.85 9.85 0 01-5.02-1.37l-.36-.21-3.81 1 1.02-3.71-.23-.38a9.85 9.85 0 01-1.5-5.21c0-5.44 4.44-9.86 9.9-9.86a9.83 9.83 0 019.87 9.86c0 5.44-4.42 9.86-9.86 9.88z" /></svg>
                  {status === 'sending' ? 'Preparing…' : status === 'sent' ? 'Sent ✓' : 'Order via WhatsApp'}
                </button>
                {status === 'error' && <p className="text-red-500 text-xs">{errorMsg}</p>}
                <p className="text-[11px] text-[#3D312C]/60 text-center">No online payment — we finalise your order on WhatsApp.</p>
              </form>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
