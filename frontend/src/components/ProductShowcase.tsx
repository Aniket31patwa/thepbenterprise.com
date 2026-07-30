'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from './Cart';

interface ProductVariant {
  sku: string;
  volume: string;
  price: number;
}

interface Product {
  id: string;
  name: string;
  category: string;
  basePrice: number;
  imageUrl: string;
  isKBeautyStyle: boolean;
  hairStructure?: string;
  description?: string;
  stock?: number;
  variants: ProductVariant[];
}

interface ProductShowcaseProps {
  products: Product[];
  initialCategory?: string | null;
  categoryToken?: number;
}

export default function ProductShowcase({ products, initialCategory, categoryToken }: ProductShowcaseProps) {
  const categories = [
    { value: 'All', label: 'All' },
    { value: 'Spa Rituals', label: 'Spa Rituals' },
    { value: 'Home Care', label: 'Home Care' },
    { value: 'Treatment', label: 'Treatment' },
    { value: 'Hair Protector Serum', label: 'Hair Protector' },
    { value: 'Salon Professional', label: 'Salon Professional' },
    { value: 'Best Seller', label: 'Best Seller' },
  ];
  const [activeTab, setActiveTab] = useState('All');
  const INITIAL_VISIBLE = 6;
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);

  const normalizeCategory = (value: string) => value.toLowerCase().replace(/\s+/g, ' ').trim();

  useEffect(() => {
    if (!initialCategory) return;
    const match = categories.find((category) => category.value === initialCategory || category.label === initialCategory);
    if (match) setActiveTab(match.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryToken]);

  // Reset back to the first batch of products whenever the category changes
  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE);
  }, [activeTab]);

  // One flagship item from each product line first (Bioplastia, Botox, Keratin,
  // Bond32, Mud Spa, Rice Water Spa, Brazilian Serum, Argan Serum, Blonder),
  // so the "All" tab reads as a mix — not a wall of the same shampoo/masque line.
  const flagshipOrder = ['1', '5', '16', '27', '25', '18', '23', '24', '28'];

  const categoryGroups = categories
    .filter((category) => category.value !== 'All')
    .map((category) => ({
      value: category.value,
      label: category.label,
      products: products.filter((product) => normalizeCategory(product.category) === normalizeCategory(category.value)),
    }));

  const filteredProducts = activeTab === 'All'
    ? products
    : products.filter((p) => normalizeCategory(p.category) === normalizeCategory(activeTab));

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const hasMore = filteredProducts.length > visibleCount;
  const remainingCount = filteredProducts.length - visibleCount;

  return (
    <section id="products" className="py-24 bg-[#FFF8F5] px-4 max-w-7xl mx-auto">
      <div className="text-center mb-16">
        <motion.span 
          className="font-cta text-xs tracking-widest text-[#C9A66B] uppercase block mb-2"
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          PB Enterprise x Keralooks Professionals
        </motion.span>
        <motion.h2 
          className="font-display text-3xl md:text-5xl text-[#3D312C]"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
        >
          Our Products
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
        className="flex justify-center gap-2 sm:gap-4 flex-wrap mb-10 sm:mb-12 px-2"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.2 }}
      >
        {categories.map((cat) => (
          <motion.button
            key={cat.value}
            onClick={() => setActiveTab(cat.value)}
            className={`px-4 sm:px-6 py-1.5 sm:py-2 rounded-full font-body text-[11px] sm:text-xs tracking-wider transition-all duration-300 border ${
              activeTab === cat.value 
                ? 'bg-[#3D312C] text-white border-transparent' 
                : 'border-[#E8DCCF] text-[#3D312C] hover:border-[#C9A66B]'
            }`}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            {cat.label}
          </motion.button>
        ))}
      </motion.div>

      <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8">
        <AnimatePresence mode="popLayout">
          {visibleProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </AnimatePresence>
      </motion.div>

      {hasMore && (
        <motion.div
          className="flex justify-center mt-12"
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <motion.button
            onClick={() => setVisibleCount((count) => count + 6)}
            className="px-8 py-3 rounded-full font-cta text-xs tracking-widest uppercase bg-[#3D312C] text-white hover:bg-[#C9A66B] transition-colors duration-300"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            View More Products ({remainingCount} left)
          </motion.button>
        </motion.div>
      )}

      {!hasMore && visibleCount > INITIAL_VISIBLE && filteredProducts.length > INITIAL_VISIBLE && (
        <motion.div
          className="flex justify-center mt-12"
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <motion.button
            onClick={() => setVisibleCount(INITIAL_VISIBLE)}
            className="px-8 py-3 rounded-full font-cta text-xs tracking-widest uppercase border border-[#E8DCCF] text-[#3D312C] hover:border-[#C9A66B] transition-colors duration-300"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            View Less
          </motion.button>
        </motion.div>
      )}
    </section>
  );
}

function ProductCard({ product }: { product: Product }) {
  const [selectedVariant, setSelectedVariant] = useState(
    product.variants[0] || { volume: 'Standard', price: product.basePrice, sku: 'default' }
  );
  const { addItem } = useCart();

  const price = selectedVariant?.price ?? product.basePrice;
  const imageUrl = product.imageUrl || 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&h=800&fit=crop';
  const description = product.description || product.hairStructure || 'Premium luxury beauty formula crafted for exceptional care and visible results.';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 20 }}
      whileHover={{ 
        scale: 1.02, 
        y: -5,
        boxShadow: '0 20px 40px -10px rgba(201, 166, 107, 0.2)'
      }}
      transition={{ 
        duration: 0.3,
        type: 'spring',
        stiffness: 400,
        damping: 25
      }}
      className="luxury-card bg-white p-5 sm:p-6 flex flex-col justify-between group cursor-pointer rounded-[24px]"
    >
      <div>
        <div className="relative overflow-hidden rounded-[20px] bg-[#FFF8F5] mb-4 aspect-square flex items-center justify-center p-3">
          <img 
            src={imageUrl} 
            alt={product.name} 
            className="object-contain h-full w-full rounded-[16px] transform group-hover:scale-105 transition-transform duration-300 ease-out"
          />
          <div className="absolute inset-0 rounded-[20px] bg-gradient-to-t from-black/20 to-transparent" />
          {product.isKBeautyStyle && (
            <span className="absolute top-3 left-3 bg-[#F5D7DE] text-[#3D312C] text-[10px] font-cta tracking-widest px-3 py-1 rounded-full uppercase">
              K-Beauty
            </span>
          )}
          {typeof product.stock === 'number' && (
            <span className="absolute bottom-3 right-3 rounded-full bg-white/90 px-3 py-1 text-[10px] font-body text-[#3D312C] shadow-sm">
              {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="text-[10px] uppercase tracking-[0.25em] text-[#C9A66B] font-body">{product.category}</div>
          <div className="rounded-full bg-[#E8DCCF]/50 px-2.5 py-1 text-[10px] uppercase tracking-widest text-[#3D312C]">
            Premium
          </div>
        </div>
        <h3 className="font-display text-lg text-[#3D312C] mb-2 line-clamp-2">{product.name}</h3>
        <p className="text-[12px] leading-5 text-[#3D312C]/65 mb-4 min-h-[44px] font-body">{description}</p>
      </div>

      <div>
        {product.variants.length > 0 && (
          <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
            {product.variants.map((v) => (
              <motion.button
                key={v.sku}
                onClick={() => setSelectedVariant(v)}
                className={`text-[10px] px-3 py-1 rounded-full border transition-all duration-200 font-body whitespace-nowrap ${
                  selectedVariant.volume === v.volume
                    ? 'bg-[#3D312C] text-white border-transparent'
                    : 'border-[#E8DCCF] text-[#3D312C] hover:border-[#C9A66B]'
                }`}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              >
                {v.volume}
              </motion.button>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#E8DCCF]/30">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-[#3D312C]/55">Starting at</p>
            <span className="font-display text-lg text-[#3D312C] font-semibold">₹{price}</span>
          </div>
          <div className="flex items-center gap-2">
            <motion.button
              data-testid="add-to-cart-btn"
              onClick={() => addItem({ id: product.id, name: product.name, variant: selectedVariant.volume, price, imageUrl })}
              className="px-3 py-2 bg-[#3D312C] hover:bg-[#C9A66B] text-white text-[11px] font-cta tracking-widest rounded-full uppercase transition-colors duration-200 shadow-sm"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            >
              Add
            </motion.button>
            <a
              href={`https://wa.me/919340464981?text=Inquiry%20about%20${encodeURIComponent(product.name)}%20(${selectedVariant.volume})`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <motion.span
                className="px-3 py-2 bg-[#D8A7B1] hover:bg-[#C9A66B] text-white text-[11px] font-cta tracking-widest rounded-full uppercase transition-all duration-200 shadow-sm inline-block"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              >
                WhatsApp
              </motion.span>
            </a>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
