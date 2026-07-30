import { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './components/auth/AuthProvider';
import LoginPage from './components/auth/LoginPage';
import AdminDashboard from './components/dashboard/AdminDashboard';
import StaffDashboard from './components/dashboard/StaffDashboard';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import DynamicHeroCanvas from './components/DynamicHeroCanvas';
import { CartProvider, CartDrawer, FloatingCartButton } from './components/Cart';
import { hydrateFromBackend } from './lib/adminSync';
import heroKeralineBtx from './assets/hero/hero-keraline-btx.jpg';
import heroKeralooksSerum from './assets/hero/hero-keralooks-serum.jpg';
import heroArganOil from './assets/hero/hero-argan-oil.jpg';
import AccordionSlider from './components/AccordionSlider';
import ProductShowcase from './components/ProductShowcase';
import BookingSection from './components/BookingSection';
import AboutSection from './components/AboutSection';
import TestimonialsSection from './components/TestimonialsSection';
import ContactSection from './components/ContactSection';
import EmployeeTree from './components/EmployeeTree';
import p01 from './assets/products/p01.jpg';
import p02 from './assets/products/p02.jpg';
import p03 from './assets/products/p03.jpg';
import p04 from './assets/products/p04.jpg';
import p05 from './assets/products/p05.jpg';
import p06 from './assets/products/p06.jpg';
import p07 from './assets/products/p07.jpg';
import p08 from './assets/products/p08.jpg';
import p09 from './assets/products/p09.jpg';
import p10 from './assets/products/p10.jpg';
import p11 from './assets/products/p11.jpg';
import p12 from './assets/products/p12.jpg';
import p13 from './assets/products/p13.jpg';
import p14 from './assets/products/p14.jpg';
import p15 from './assets/products/p15.jpg';
import p16 from './assets/products/p16.jpg';
import p17 from './assets/products/p17.jpg';
import p18 from './assets/products/p18.jpg';
import p19 from './assets/products/p19.jpg';
import p20 from './assets/products/p20.jpg';
import p21 from './assets/products/p21.jpg';
import p22 from './assets/products/p22.jpg';
import p24 from './assets/products/p24.jpg';
import p25 from './assets/products/p25.jpg';
import p26 from './assets/products/p26.jpg';
import p27 from './assets/products/p27.jpg';
import p28 from './assets/products/p28.jpg';
import p29 from './assets/products/p29.jpg';

const HERO_STORAGE_KEY = 'pb_enterprise_hero_assets';
const PRODUCTS_STORAGE_KEY = 'pb_enterprise_products';
const EMPLOYEES_STORAGE_KEY = 'pb_enterprise_employees';
const JOURNEY_STORAGE_KEY = 'pb_enterprise_journey_assets';
const CONTENT_UPDATED_EVENT = 'pb-enterprise-content-updated';

type Department = 'Sales' | 'Marketing' | 'HR' | 'Accounts' | 'Management' | 'Support';

type TeamMember = {
  id: string;
  name: string;
  designation: string;
  department: Department;
  profileImage: string;
  email: string;
  phone: string;
  whatsapp: string;
  joinDate: string;
  employeeId: string;
  managerId?: string | null;
  branchOrder: number;
  active: boolean;
};

function readSavedArray<T>(key: string, fallback: T[]): T[] {
  if (typeof window === 'undefined') return fallback;

  try {
    const saved = window.localStorage.getItem(key);
    if (!saved) return fallback;
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function normalizeTeamMembers(value: unknown): TeamMember[] {
  if (!Array.isArray(value)) return employeeTree;
  const isValid = value.every((item) => {
    return (
      item && typeof item === 'object' &&
      'id' in item &&
      typeof (item as any).id === 'string' &&
      'profileImage' in item &&
      typeof (item as any).profileImage === 'string' &&
      'department' in item &&
      typeof (item as any).department === 'string'
    );
  });
  return isValid ? (value as TeamMember[]) : employeeTree;
}

// Sample data for the application
const defaultHeroAssets = [
  { type: 'image' as const, url: heroKeralineBtx },
  { type: 'image' as const, url: heroKeralooksSerum },
  { type: 'image' as const, url: heroArganOil },
];

const accordionItems = [
  {
    id: '1',
    title: 'Spa Rituals',
    imageUrl: '/images/services/spa-rituals-poster.jpg',
    videoUrl: '/videos/services/spa-rituals.mp4',
    ctaLink: '#about'
  },
  {
    id: '2',
    title: 'Homecare',
    imageUrl: '/images/services/homecare-poster.jpg',
    videoUrl: '/videos/services/homecare.mp4',
    ctaLink: '#about'
  },
  {
    id: '3',
    title: 'Treatment',
    imageUrl: '/images/services/treatment-poster.jpg',
    videoUrl: '/videos/services/treatment.mp4',
    ctaLink: '#about'
  },
  {
    id: '4',
    title: 'Hair Protector (Serum)',
    imageUrl: '/images/services/hair-protector-poster.jpg',
    videoUrl: '/videos/services/hair-protector.mp4',
    ctaLink: '#about'
  },
  {
    id: '5',
    title: 'Salon Professionals',
    imageUrl: '/images/services/salon-professionals-poster.jpg',
    videoUrl: '/videos/services/salon-professionals.mp4',
    ctaLink: '#about'
  },
  {
    id: '6',
    title: 'New Arrivals',
    imageUrl: 'https://images.unsplash.com/photo-1519014816548-bf5fe059e98b?w=600&h=800&fit=crop',
    ctaLink: '#about'
  },
  {
    id: '7',
    title: 'Best Seller',
    imageUrl: 'https://images.unsplash.com/photo-1515377905703-c4788e51af15?w=600&h=800&fit=crop',
    ctaLink: '#about'
  },
];

const services = [
  { id: '1', name: 'Spa Rituals', icon: '🛁' },
  { id: '2', name: 'Home Care', icon: '🏡' },
  { id: '3', name: 'Treatment', icon: '💪' },
  { id: '4', name: 'Hair Protector Serum', icon: '🧴' },
  { id: '5', name: 'Salon Professional', icon: '💅' },
  { id: '6', name: 'Best Seller', icon: '⭐' },
];


const defaultProducts = [
  {
    id: '1',
    name: 'Bioplastia Hair Protein Treatment',
    category: 'Best Seller',
    basePrice: 22500,
    imageUrl: p01,
    isKBeautyStyle: false,
    hairStructure: 'Nano Fusion Technology, 0% Epichlorohydrin & Formaldehyde',
    variants: [
      { sku: 'KL-01', volume: '1000ml', price: 22500 },
    ]
  },
  {
    id: '2',
    name: 'Bioplastia Sulfate Free Shampoo',
    category: 'Salon Professional',
    basePrice: 2450,
    imageUrl: p02,
    isKBeautyStyle: false,
    hairStructure: 'Advanced Bio Particles for deep repair, straight & smooth hair',
    variants: [
      { sku: 'KL-02', volume: '1000ml', price: 2450 },
    ]
  },
  {
    id: '3',
    name: 'Bioplastia Deep Nourishing Hair Masque',
    category: 'Salon Professional',
    basePrice: 2550,
    imageUrl: p03,
    isKBeautyStyle: false,
    hairStructure: 'Nano Fusion Technology, infuses life into every strand',
    variants: [
      { sku: 'KL-03', volume: '1000ml', price: 2550 },
    ]
  },
  {
    id: '4',
    name: 'Clarifying Shampoo Pre-Treatment',
    category: 'Salon Professional',
    basePrice: 2100,
    imageUrl: p04,
    isKBeautyStyle: false,
    hairStructure: 'Deep cleansing, oil-free scalp pre-treatment bliss',
    variants: [
      { sku: 'KL-04', volume: '1000ml', price: 2100 },
    ]
  },
  {
    id: '5',
    name: 'Botox Hair Treatment',
    category: 'Best Seller',
    basePrice: 15000,
    imageUrl: p05,
    isKBeautyStyle: false,
    hairStructure: 'Hair smoothing, shielding, brightness & elasticity repair',
    variants: [
      { sku: 'KL-05', volume: '1000ml', price: 15000 },
    ]
  },
  {
    id: '6',
    name: 'Botox Moisturising Shampoo',
    category: 'Home Care',
    basePrice: 750,
    imageUrl: p06,
    isKBeautyStyle: false,
    hairStructure: 'Enriched with collagen, protein, pure argan & keratin',
    variants: [
      { sku: 'KL-06', volume: '250ml', price: 750 },
    ]
  },
  {
    id: '7',
    name: 'Botox Moisturising Hair Mask',
    category: 'Home Care',
    basePrice: 780,
    imageUrl: p07,
    isKBeautyStyle: false,
    hairStructure: 'High performance moisturising triple treatment',
    variants: [
      { sku: 'KL-07', volume: '250ml', price: 780 },
    ]
  },
  {
    id: '8',
    name: 'Botox Moisturising Shampoo',
    category: 'Salon Professional',
    basePrice: 2100,
    imageUrl: p08,
    isKBeautyStyle: false,
    hairStructure: 'Enriched with collagen, protein, pure argan & keratin',
    variants: [
      { sku: 'KL-08', volume: '1000ml', price: 2100 },
    ]
  },
  {
    id: '9',
    name: 'Botox Moisturising Hair Mask',
    category: 'Salon Professional',
    basePrice: 2150,
    imageUrl: p09,
    isKBeautyStyle: false,
    hairStructure: 'High performance moisturising triple treatment',
    variants: [
      { sku: 'KL-09', volume: '1000ml', price: 2150 },
    ]
  },
  {
    id: '10',
    name: 'Bioplex Deep Nourishing Hair Masque',
    category: 'Home Care',
    basePrice: 1150,
    imageUrl: p10,
    isKBeautyStyle: false,
    hairStructure: 'Biomimetic repair complex with smart proteins & bioactive lipids',
    variants: [
      { sku: 'KL-10', volume: '300ml', price: 1150 },
    ]
  },
  {
    id: '11',
    name: 'Bioplastix Sulfate Free Shampoo',
    category: 'Home Care',
    basePrice: 1050,
    imageUrl: p11,
    isKBeautyStyle: false,
    hairStructure: 'Infused with smart nano plastia & bio active oils',
    variants: [
      { sku: 'KL-11', volume: '300ml', price: 1050 },
    ]
  },
  {
    id: '12',
    name: 'Keratin B-Complex Smoothening Shampoo',
    category: 'Home Care',
    basePrice: 900,
    imageUrl: p12,
    isKBeautyStyle: false,
    hairStructure: 'Infused with biotin, collagen, niacin & argan oil',
    variants: [
      { sku: 'KL-12', volume: '250ml', price: 900 },
    ]
  },
  {
    id: '13',
    name: 'Keratin B-Complex Smoothening Hair Mask',
    category: 'Home Care',
    basePrice: 900,
    imageUrl: p13,
    isKBeautyStyle: false,
    hairStructure: 'Deep nourishment & repair for thin & dry hair',
    variants: [
      { sku: 'KL-13', volume: '250ml', price: 900 },
    ]
  },
  {
    id: '14',
    name: 'Keratin B-Complex Smoothening Shampoo',
    category: 'Salon Professional',
    basePrice: 2250,
    imageUrl: p14,
    isKBeautyStyle: false,
    hairStructure: 'Infused with biotin, collagen, niacin & argan oil',
    variants: [
      { sku: 'KL-14', volume: '1000ml', price: 2250 },
    ]
  },
  {
    id: '15',
    name: 'Keratin B-Complex Smoothening Hair Mask',
    category: 'Salon Professional',
    basePrice: 2250,
    imageUrl: p15,
    isKBeautyStyle: false,
    hairStructure: 'Deep nourishment & repair for thin & dry hair',
    variants: [
      { sku: 'KL-15', volume: '1000ml', price: 2250 },
    ]
  },
  {
    id: '16',
    name: 'Cocoa Keratin Thermal Reconstruction',
    category: 'Best Seller',
    basePrice: 12500,
    imageUrl: p16,
    isKBeautyStyle: false,
    hairStructure: 'Brazilian keratin fiber strengthening with cocoa & D-panthanol',
    variants: [
      { sku: 'KL-16', volume: '1000ml', price: 12500 },
    ]
  },
  {
    id: '17',
    name: 'Keratin Clarifying Shampoo',
    category: 'Salon Professional',
    basePrice: 2500,
    imageUrl: p17,
    isKBeautyStyle: false,
    hairStructure: 'Deep cleansing oil-free scalp pre-treatment',
    variants: [
      { sku: 'KL-17', volume: '1000ml', price: 2500 },
    ]
  },
  {
    id: '18',
    name: 'Rice Water Hair Mask / Spa',
    category: 'Spa Rituals',
    basePrice: 1050,
    imageUrl: p18,
    isKBeautyStyle: false,
    hairStructure: 'Strengthens, repairs, softens & boosts hair growth',
    variants: [
      { sku: 'KL-18', volume: '800ml', price: 1050 },
    ]
  },
  {
    id: '19',
    name: 'Argan & Marula Oil Hair Mask',
    category: 'Spa Rituals',
    basePrice: 1100,
    imageUrl: p19,
    isKBeautyStyle: false,
    hairStructure: 'Deep conditioning, detangling, damage & color protection',
    variants: [
      { sku: 'KL-19', volume: '800ml', price: 1100 },
    ]
  },
  {
    id: '20',
    name: 'Moroccan Argan Oil Hair Mask',
    category: 'Spa Rituals',
    basePrice: 950,
    imageUrl: p20,
    isKBeautyStyle: false,
    hairStructure: 'Smooth & straight, protein and keratin, pH 4.95',
    variants: [
      { sku: 'KL-20', volume: '1000ml', price: 950 },
    ]
  },
  {
    id: '21',
    name: 'Biotin & Collagen Hair Mask / Spa',
    category: 'Spa Rituals',
    basePrice: 1050,
    imageUrl: p21,
    isKBeautyStyle: false,
    hairStructure: 'Hydrating, nourishing & shine restoration',
    variants: [
      { sku: 'KL-21', volume: '800ml', price: 1050 },
    ]
  },
  {
    id: '22',
    name: 'Hair Straightening Therapy Duo',
    category: 'Treatment',
    basePrice: 1800,
    imageUrl: p22,
    isKBeautyStyle: false,
    hairStructure: 'Shine, smooth, protein, collagen, hydrolysed keratin - 2 step system',
    variants: [
      { sku: 'KL-22', volume: '500ml x2', price: 1800 },
    ]
  },
  {
    id: '23',
    name: 'Brazilian Keratin Hair Serum',
    category: 'Hair Protector Serum',
    basePrice: 550,
    imageUrl: p24,
    isKBeautyStyle: false,
    hairStructure: 'Anti-frizz, anti-breakage, anti-dryness, sulfate & paraben free',
    variants: [
      { sku: 'KL-24', volume: '100ml', price: 550 },
    ]
  },
  {
    id: '24',
    name: 'Argan Oil Hair Serum',
    category: 'Hair Protector Serum',
    basePrice: 750,
    imageUrl: p25,
    isKBeautyStyle: false,
    hairStructure: 'Nano-repair complex, protein loss protection, frizz-free finish',
    variants: [
      { sku: 'KL-25', volume: '50ml', price: 750 },
    ]
  },
  {
    id: '25',
    name: 'Mud Spa Scalp & Hair Mask',
    category: 'Spa Rituals',
    basePrice: 1850,
    imageUrl: p26,
    isKBeautyStyle: false,
    hairStructure: 'Enriched with Dead Sea minerals, scalp anti-aging & hydrating',
    variants: [
      { sku: 'KL-26', volume: '500ml', price: 1850 },
    ]
  },
  {
    id: '26',
    name: 'Dead Sea Mineral Mud Shampoo',
    category: 'Spa Rituals',
    basePrice: 1800,
    imageUrl: p27,
    isKBeautyStyle: false,
    hairStructure: 'Scalp & hair protein mud shampoo, formulated in Israel',
    variants: [
      { sku: 'KL-27', volume: '500ml', price: 1800 },
    ]
  },
  {
    id: '27',
    name: 'Bond 32 Elements Precision Shots',
    category: 'Treatment',
    basePrice: 999,
    imageUrl: p28,
    isKBeautyStyle: false,
    hairStructure: 'Lab engineered hair bond repair & scalp detox system',
    variants: [
      { sku: 'KL-28', volume: '500ml', price: 999 },
    ]
  },
  {
    id: '28',
    name: 'Hair Blond Lightening Powder',
    category: 'Treatment',
    basePrice: 1200,
    imageUrl: p29,
    isKBeautyStyle: false,
    hairStructure: 'Californian light, up to level 9, dust free, with blue booster',
    variants: [
      { sku: 'KL-29', volume: '400gm', price: 1200 },
    ]
  },
];

const enrichedDefaultProducts = defaultProducts.map((product, index) => ({
  ...product,
  description: product.description || `${product.name} is a premium salon-ready treatment designed to nourish, repair, and protect hair with professional-grade care.`,
  stock: typeof product.stock === 'number' ? product.stock : 18 + (index % 6) * 3,
  variants: (product.variants || []).map((variant) => ({
    ...variant,
    price: Number(variant.price) || product.basePrice,
  })),
}));

function readSavedProducts(key: string, fallback: typeof enrichedDefaultProducts): typeof enrichedDefaultProducts {
  if (typeof window === 'undefined') return fallback;

  try {
    const saved = window.localStorage.getItem(key);

    if (!saved) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }

    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }

    const normalized = parsed.map((item: any) => ({
      ...item,
      id: item.id || item.name || `product-${Date.now()}-${Math.random()}`,
      name: item.name || 'Untitled Product',
      category: item.category || 'Salon Professional',
      basePrice: Number(item.basePrice ?? item.price ?? 0),
      imageUrl: item.imageUrl || '',
      isKBeautyStyle: Boolean(item.isKBeautyStyle),
      hairStructure: item.hairStructure || item.description || '',
      description: item.description || item.hairStructure || '',
      stock: typeof item.stock === 'number' ? item.stock : 24,
      variants: Array.isArray(item.variants) && item.variants.length
        ? item.variants.map((variant: any) => ({
            sku: variant.sku || `${item.id || item.name}-variant`,
            volume: variant.volume || 'Standard',
            price: Number(variant.price ?? item.basePrice ?? 0),
          }))
        : [{ sku: item.id || item.name || 'SKU', volume: 'Standard', price: Number(item.basePrice ?? item.price ?? 0) }],
    }));

    const merged = fallback.map((item) => {
      const match = normalized.find((savedItem: any) => savedItem.id === item.id || savedItem.name === item.name);
      if (!match) return item;

      return {
        ...item,
        ...match,
        id: item.id,
        name: match.name || item.name,
        category: match.category || item.category,
        basePrice: Number(match.basePrice ?? match.price ?? item.basePrice),
        imageUrl: match.imageUrl || item.imageUrl,
        isKBeautyStyle: match.isKBeautyStyle ?? item.isKBeautyStyle,
        hairStructure: match.hairStructure || item.hairStructure,
        description: match.description || match.hairStructure || item.description || item.hairStructure,
        stock: typeof match.stock === 'number' ? match.stock : item.stock,
        variants: Array.isArray(match.variants) && match.variants.length
          ? match.variants.map((variant: any) => ({
              sku: variant.sku || `${item.id}-variant`,
              volume: variant.volume || 'Standard',
              price: Number(variant.price ?? item.basePrice ?? 0),
            }))
          : item.variants,
      };
    });

    const customProducts = normalized.filter((item: any) => !fallback.some((fallbackItem) => fallbackItem.id === item.id || fallbackItem.name === item.name));
    return [...merged, ...customProducts];
  } catch {
    return fallback;
  }
}

const testimonials = [
  {
    id: '1',
    name: 'Priya Sharma',
    role: 'Regular Client',
    content: 'PB Enterprise has transformed my beauty routine. The K-Beauty products are perfectly suited for Indian skin, and the staff is incredibly professional.',
    rating: 5,
    image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop'
  },
  {
    id: '2',
    name: 'Anjali Reddy',
    role: 'Bridal Client',
    content: 'My bridal makeup was absolutely stunning! The team understood exactly what I wanted and delivered beyond my expectations. Highly recommended!',
    rating: 5,
    image: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop'
  },
  {
    id: '3',
    name: 'Meera Patel',
    role: 'Spa Enthusiast',
    content: 'The spa treatments here are pure luxury. Every visit feels like a mini vacation. The ambiance and service quality is unmatched in Bangalore.',
    rating: 5,
    image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop'
  },
  {
    id: '4',
    name: 'Kavya Nair',
    role: 'Hair Care Client',
    content: 'Finally found a salon that understands thick Indian hair! The hair treatments have made my hair so much healthier and shinier.',
    rating: 5,
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop'
  },
];

// Employee Tree Data Structure - 15 total members
const employeeTree: TeamMember[] = [
  {
    id: 'ceo',
    name: 'Praveen Bansal',
    designation: 'Founder & Managing Partner',
    department: 'Management',
    profileImage: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=300&h=300&fit=crop',
    email: 'praveen@pbenterprises.com',
    phone: '+91 98765 43210',
    whatsapp: '+91 98765 43210',
    joinDate: 'Jan 2018',
    employeeId: 'PB-001',
    managerId: null,
    branchOrder: 0,
    active: true,
  },
  {
    id: 'manager-sales',
    name: 'Anita Desai',
    designation: 'Sales Director',
    department: 'Sales',
    profileImage: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&h=300&fit=crop',
    email: 'anita.desai@pbenterprises.com',
    phone: '+91 98201 33445',
    whatsapp: '+91 98201 33445',
    joinDate: 'Mar 2019',
    employeeId: 'PB-010',
    managerId: 'ceo',
    branchOrder: 0,
    active: true,
  },
  {
    id: 'manager-accounts',
    name: 'Vikram Singh',
    designation: 'Accounts Director',
    department: 'Accounts',
    profileImage: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&h=300&fit=crop',
    email: 'vikram.singh@pbenterprises.com',
    phone: '+91 98112 55678',
    whatsapp: '+91 98112 55678',
    joinDate: 'May 2019',
    employeeId: 'PB-011',
    managerId: 'ceo',
    branchOrder: 1,
    active: true,
  },
  {
    id: 'lead-retail',
    name: 'Sneha Iyer',
    designation: 'Retail Sales Lead',
    department: 'Sales',
    profileImage: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&h=300&fit=crop',
    email: 'sneha.iyer@pbenterprises.com',
    phone: '+91 99002 33411',
    whatsapp: '+91 99002 33411',
    joinDate: 'Jul 2020',
    employeeId: 'PB-021',
    managerId: 'manager-sales',
    branchOrder: 0,
    active: true,
  },
  {
    id: 'lead-partners',
    name: 'Neha Kapoor',
    designation: 'Partner Sales Lead',
    department: 'Support',
    profileImage: 'https://images.unsplash.com/photo-1548142813-c348350df52b?w=300&h=300&fit=crop',
    email: 'neha.kapoor@pbenterprises.com',
    phone: '+91 99555 11223',
    whatsapp: '+91 99555 11223',
    joinDate: 'Sep 2020',
    employeeId: 'PB-022',
    managerId: 'manager-sales',
    branchOrder: 1,
    active: true,
  },
  {
    id: 'lead-marketing',
    name: 'Rohan Gupta',
    designation: 'Marketing Lead',
    department: 'Marketing',
    profileImage: 'https://images.unsplash.com/photo-1506794778202-cad84c23a5b7?w=300&h=300&fit=crop',
    email: 'rohan.gupta@pbenterprises.com',
    phone: '+91 98980 22110',
    whatsapp: '+91 98980 22110',
    joinDate: 'Nov 2020',
    employeeId: 'PB-023',
    managerId: 'manager-accounts',
    branchOrder: 2,
    active: true,
  },
  {
    id: 'senior-client',
    name: 'Priya Sharma',
    designation: 'Senior Client Manager',
    department: 'Sales',
    profileImage: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&h=300&fit=crop',
    email: 'priya.sharma@pbenterprises.com',
    phone: '+91 98711 22334',
    whatsapp: '+91 98711 22334',
    joinDate: 'Jan 2021',
    employeeId: 'PB-031',
    managerId: 'lead-retail',
    branchOrder: 0,
    active: true,
  },
  {
    id: 'senior-outreach',
    name: 'Rahul Mehta',
    designation: 'Outreach Specialist',
    department: 'Sales',
    profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=300&fit=crop',
    email: 'rahul.mehta@pbenterprises.com',
    phone: '+91 99412 55678',
    whatsapp: '+91 99412 55678',
    joinDate: 'Feb 2021',
    employeeId: 'PB-032',
    managerId: 'lead-retail',
    branchOrder: 1,
    active: true,
  },
  {
    id: 'senior-onboard',
    name: 'Meera Nair',
    designation: 'Client Onboarding Lead',
    department: 'Accounts',
    profileImage: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=300&h=300&fit=crop',
    email: 'meera.nair@pbenterprises.com',
    phone: '+91 98622 77881',
    whatsapp: '+91 98622 77881',
    joinDate: 'Apr 2021',
    employeeId: 'PB-033',
    managerId: 'lead-partners',
    branchOrder: 2,
    active: true,
  },
  {
    id: 'senior-digital',
    name: 'Isha Verma',
    designation: 'Digital Campaign Lead',
    department: 'Marketing',
    profileImage: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=300&h=300&fit=crop',
    email: 'isha.verma@pbenterprises.com',
    phone: '+91 99233 44556',
    whatsapp: '+91 99233 44556',
    joinDate: 'Jun 2021',
    employeeId: 'PB-034',
    managerId: 'lead-marketing',
    branchOrder: 3,
    active: true,
  },
  {
    id: 'specialist-sales1',
    name: 'Kavya Patel',
    designation: 'Sales Specialist',
    department: 'Sales',
    profileImage: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&h=300&fit=crop',
    email: 'kavya.patel@pbenterprises.com',
    phone: '+91 99044 55887',
    whatsapp: '+91 99044 55887',
    joinDate: 'Aug 2021',
    employeeId: 'PB-041',
    managerId: 'senior-client',
    branchOrder: 0,
    active: true,
  },
  {
    id: 'specialist-sales2',
    name: 'Arjun Kapoor',
    designation: 'Sales Specialist',
    department: 'Sales',
    profileImage: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&h=300&fit=crop',
    email: 'arjun.kapoor@pbenterprises.com',
    phone: '+91 99155 66778',
    whatsapp: '+91 99155 66778',
    joinDate: 'Sep 2021',
    employeeId: 'PB-042',
    managerId: 'senior-client',
    branchOrder: 1,
    active: true,
  },
  {
    id: 'specialist-sales3',
    name: 'Kavya Singh',
    designation: 'Sales Specialist',
    department: 'Sales',
    profileImage: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&h=300&fit=crop',
    email: 'kavya.singh@pbenterprises.com',
    phone: '+91 99366 77899',
    whatsapp: '+91 99366 77899',
    joinDate: 'Oct 2021',
    employeeId: 'PB-043',
    managerId: 'senior-outreach',
    branchOrder: 2,
    active: true,
  },
  {
    id: 'specialist-account1',
    name: 'Rohan Kulkarni',
    designation: 'Account Specialist',
    department: 'Accounts',
    profileImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&h=300&fit=crop',
    email: 'rohan.kulkarni@pbenterprises.com',
    phone: '+91 99477 88990',
    whatsapp: '+91 99477 88990',
    joinDate: 'Nov 2021',
    employeeId: 'PB-044',
    managerId: 'senior-onboard',
    branchOrder: 3,
    active: true,
  },
  {
    id: 'specialist-marketing',
    name: 'Mira Patel',
    designation: 'Marketing Specialist',
    department: 'Marketing',
    profileImage: 'https://images.unsplash.com/photo-1548142813-c348350df52b?w=300&h=300&fit=crop',
    email: 'mira.patel@pbenterprises.com',
    phone: '+91 99688 99112',
    whatsapp: '+91 99688 99112',
    joinDate: 'Dec 2021',
    employeeId: 'PB-045',
    managerId: 'senior-digital',
    branchOrder: 4,
    active: true,
  },
];

type ApiStatus = { status: 'live' | 'demo' | 'error'; message: string };

function readApiStatus(): ApiStatus | null {
  if (typeof window === 'undefined') return null;

  try {
    const saved = window.localStorage.getItem('pb_api_status');
    if (!saved) return null;
    const parsed = JSON.parse(saved);
    return parsed && typeof parsed === 'object' ? parsed as ApiStatus : null;
  } catch {
    return null;
  }
}

// Main App Component with Dashboard Integration
function AppContent() {
  const { user, isLoading } = useAuth();
  const [showDashboard, setShowDashboard] = useState(false);
  const [selectedProductCategory, setSelectedProductCategory] = useState<{ category: string; ts: number } | null>(null);
  const [sliderCategory, setSliderCategory] = useState<string | undefined>(undefined);
  const [apiStatus, setApiStatus] = useState<ApiStatus | null>(() => readApiStatus());
  const [siteHeroAssets, setSiteHeroAssets] = useState(() => readSavedArray(HERO_STORAGE_KEY, defaultHeroAssets));

  // Navbar → Slider: expand the matching panel and gently scroll to the
  // slider. The user then taps "Discover Experience" on that panel to
  // continue on to products (slider → products, handled below).
  const handleSelectService = useCallback((name: string) => {
    setSliderCategory(name);
    // give React a tick so the slider mounts state before scroll animation
    window.setTimeout(() => {
      document.getElementById('services')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  }, []);

  const handleSlideSelect = useCallback((category: string) => {
    setSelectedProductCategory({ category, ts: Date.now() });
    const productsSection = document.getElementById('products');
    if (productsSection) {
      productsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);
  const [siteProducts, setSiteProducts] = useState(() => readSavedProducts(PRODUCTS_STORAGE_KEY, enrichedDefaultProducts));
  const [siteEmployees, setSiteEmployees] = useState<TeamMember[]>(() => normalizeTeamMembers(readSavedArray(EMPLOYEES_STORAGE_KEY, employeeTree)));
  const [siteJourneyImages, setSiteJourneyImages] = useState<string[]>(() => readSavedArray(JOURNEY_STORAGE_KEY, []));

  useEffect(() => {
    const refreshContent = () => {
      setSiteHeroAssets(readSavedArray(HERO_STORAGE_KEY, defaultHeroAssets));
      setSiteProducts(readSavedProducts(PRODUCTS_STORAGE_KEY, enrichedDefaultProducts));
      setSiteEmployees(normalizeTeamMembers(readSavedArray(EMPLOYEES_STORAGE_KEY, employeeTree)));
      setSiteJourneyImages(readSavedArray(JOURNEY_STORAGE_KEY, []));
    };

    const refreshApiStatus = () => {
      setApiStatus(readApiStatus());
    };

    // Ping backend on mount — clears any stale "demo" banner from previous visits
    // as soon as the live API responds. Also pull admin-managed CMS blocks
    // (hero, products, employees, journey) so edits persist across devices.
    // Finally, wire up Google Analytics 4 if a measurement ID is set.
    (async () => {
      try {
        const base = (import.meta as any).env?.VITE_API_URL || '/api';
        const res = await fetch(`${base}/settings`);
        if (res.ok) {
          const payload = { status: 'live', message: '' };
          window.localStorage.setItem('pb_api_status', JSON.stringify(payload));
          window.dispatchEvent(new Event('pb-api-status-changed'));
          const data = await res.json();
          const gaId = data?.data?.settings?.ga4Id;
          if (gaId && !document.getElementById('ga4-script')) {
            const s1 = document.createElement('script');
            s1.id = 'ga4-script';
            s1.async = true;
            s1.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
            document.head.appendChild(s1);
            const s2 = document.createElement('script');
            s2.text =
              "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}" +
              `gtag('js', new Date());gtag('config','${gaId}',{anonymize_ip:true});`;
            document.head.appendChild(s2);
          }
        }
        await hydrateFromBackend();
      } catch {
        /* silently ignore */
      }
    })();

    window.addEventListener(CONTENT_UPDATED_EVENT, refreshContent);
    window.addEventListener('storage', refreshContent);
    window.addEventListener('storage', refreshApiStatus);
    window.addEventListener('pb-api-status-changed', refreshApiStatus);
    return () => {
      window.removeEventListener(CONTENT_UPDATED_EVENT, refreshContent);
      window.removeEventListener('storage', refreshContent);
      window.removeEventListener('storage', refreshApiStatus);
      window.removeEventListener('pb-api-status-changed', refreshApiStatus);
    };
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FFF8F5] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#C9A66B] to-[#D8A7B1] flex items-center justify-center mx-auto mb-4 animate-pulse">
            <span className="text-white font-display font-bold text-2xl">PB</span>
          </div>
          <p className="font-body text-sm text-[#3D312C]/60">Loading...</p>
        </div>
      </div>
    );
  }

  // Show Dashboard if user is logged in
  if (user) {
    if (user.role === 'ADMIN' || user.role === 'MANAGER') {
      return <AdminDashboard />;
    } else if (user.role === 'STYLIST' || user.role === 'RECEPTIONIST') {
      return <StaffDashboard />;
    }
  }

  // Show Login Page when accessing /dashboard route
  if (showDashboard) {
    return (
      <LoginPage
        onLoginSuccess={() => setShowDashboard(false)}
        onBack={() => setShowDashboard(false)}
      />
    );
  }

  // Show Main Website
  return (
    <div className="bg-[#FFF8F5] min-h-screen overflow-x-hidden">
      {(apiStatus?.status === 'demo' || apiStatus?.status === 'error') && (
        <div className={`border-b px-4 py-3 text-center text-sm ${apiStatus.status === 'error' ? 'border-red-200 bg-red-50 text-red-800' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
          <strong>Deployment notice:</strong> {apiStatus.message || 'The live database/API is currently unavailable. Connect the hosted backend and database to enable live bookings, inventory, and admin updates.'}
        </div>
      )}
      <Navbar services={services} onSelectService={handleSelectService} />
      <DynamicHeroCanvas assets={siteHeroAssets} />
      <AccordionSlider items={accordionItems} activeCategory={sliderCategory} onSelectSlide={handleSlideSelect} />
      <AboutSection journeyImages={siteJourneyImages} />
      <ProductShowcase products={siteProducts} initialCategory={selectedProductCategory?.category} categoryToken={selectedProductCategory?.ts} />
      <EmployeeTree employees={siteEmployees} />
      <TestimonialsSection testimonials={testimonials} />
      <BookingSection />
      <ContactSection />
      <Footer />
      <FloatingCartButton />
      
      {/* Dashboard Login Button in Footer */}
      <div className="fixed bottom-20 sm:bottom-24 right-4 sm:right-6 z-40">
        <a
          href="#"
          onClick={(e) => { e.preventDefault(); setShowDashboard(true); }}
          className="px-6 py-3 bg-[#3D312C] text-white text-xs font-cta uppercase tracking-widest rounded-full shadow-lg hover:bg-[#C9A66B] transition-all duration-300 flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          Staff Login
        </a>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <AppContent />
        <CartDrawer />
      </CartProvider>
    </AuthProvider>
  );
}
