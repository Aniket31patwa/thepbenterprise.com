'use client';

import { useState, useEffect, DragEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../auth/AuthProvider';
import { dashboardApi, appointmentsApi, productsApi } from '../../lib/api';
import { adminSync } from '../../lib/adminSync';
import logoIcon from '../../assets/logo-icon.png';

type DashboardTab = 'overview' | 'content' | 'orders' | 'bookings' | 'staff' | 'inventory' | 'reports';

interface Booking {
  id: string;
  customerName: string;
  service: string;
  staff: string;
  date: string;
  time: string;
  status: string;
  amount: number;
}

interface StaffMember {
  id: string;
  name: string;
  role: string;
  avatar: string;
  completedThisMonth: number;
  rating: number;
  isActive: boolean;
}

interface Product {
  id: string;
  name: string;
  category: string;
  stock: number;
  price: number;
  status: 'in-stock' | 'low-stock' | 'out-of-stock';
  description?: string;
  imageUrl?: string;
}

interface HeroAsset {
  type: 'image' | 'video';
  url: string;
  name?: string;
}

interface ContentProduct {
  id: string;
  name: string;
  category: string;
  basePrice: number;
  imageUrl: string;
  isKBeautyStyle: boolean;
  hairStructure?: string;
  description?: string;
  stock?: number;
  variants: { sku: string; volume: string; price: number }[];
}

interface ContentEmployee {
  id: string;
  name: string;
  designation: string;
  email?: string;
  photo: string;
  children?: ContentEmployee[];
}

interface RevenueSummary {
  today: number;
  thisWeek: number;
  thisMonth: number;
}

const FALLBACK_AVATAR = 'https://ui-avatars.com/api/?background=C9A66B&color=fff&name=';
const HERO_STORAGE_KEY = 'pb_enterprise_hero_assets';
const PRODUCTS_STORAGE_KEY = 'pb_enterprise_products';
const EMPLOYEES_STORAGE_KEY = 'pb_enterprise_employees';
const JOURNEY_STORAGE_KEY = 'pb_enterprise_journey_assets';
const CONTENT_UPDATED_EVENT = 'pb-enterprise-content-updated';
const PRODUCT_CATEGORIES = ['Spa Rituals', 'Home Care', 'Treatment', 'Hair Protector Serum', 'Salon Professional', 'Best Seller'];

function readContentArray<T>(key: string): T[] {
  try {
    const saved = window.localStorage.getItem(key);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveContentArray<T>(key: string, value: T[]) {
  window.localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event(CONTENT_UPDATED_EVENT));
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [revenueData, setRevenueData] = useState<RevenueSummary>({ today: 0, thisWeek: 0, thisMonth: 0 });
  const [totalBookingsCount, setTotalBookingsCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      setIsLoading(true);
      setError(null);
      try {
        const [todayStats, weekStats, monthStats, appointmentsRes, staffRes, productsRes] = await Promise.all([
          dashboardApi.getStats('today'),
          dashboardApi.getStats('week'),
          dashboardApi.getStats('month'),
          appointmentsApi.getAll({ limit: 20 }),
          dashboardApi.getStaffPerformance(),
          productsApi.getAll({ limit: 20 }),
        ]);

        if (cancelled) return;

        setRevenueData({
          today: todayStats.data?.overview?.totalRevenue || 0,
          thisWeek: weekStats.data?.overview?.totalRevenue || 0,
          thisMonth: monthStats.data?.overview?.totalRevenue || 0,
        });
        setTotalBookingsCount(monthStats.data?.overview?.totalAppointments || 0);

        const mappedBookings: Booking[] = (appointmentsRes.data?.appointments || []).map((a: any) => ({
          id: a.id,
          customerName: a.customer?.fullName || 'Unknown',
          service: a.service?.name || '—',
          staff: a.stylist?.fullName || 'Unassigned',
          date: new Date(a.bookingDate).toLocaleDateString(),
          time: a.timeSlot,
          status: a.status,
          amount: a.total,
        }));
        setBookings(mappedBookings);

        const mappedStaff: StaffMember[] = (staffRes.data?.staff || []).map((s: any) => ({
          id: s.id,
          name: s.fullName,
          role: s.specialization || 'Staff',
          avatar: s.avatar || `${FALLBACK_AVATAR}${encodeURIComponent(s.fullName)}`,
          completedThisMonth: s._count?.assignedTasks || 0,
          rating: s.rating || 0,
          isActive: true,
        }));
        setStaffMembers(mappedStaff);

        const mappedProducts: Product[] = (productsRes.data?.products || []).map((p: any) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          stock: p.stock,
          price: p.discountedPrice || p.basePrice,
          status: p.stock === 0 ? 'out-of-stock' : p.stock < 10 ? 'low-stock' : 'in-stock',
        }));
        setProducts(mappedProducts);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load dashboard data');
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadDashboard();
    return () => {
      cancelled = true;
    };
  }, []);

  const tabs = [
    { id: 'content' as DashboardTab, label: 'CMS', icon: '🛠️' },
    { id: 'orders' as DashboardTab, label: 'Orders', icon: '🧾' },
    { id: 'overview' as DashboardTab, label: 'Overview', icon: '📊' },
    { id: 'bookings' as DashboardTab, label: 'Bookings', icon: '📅' },
    { id: 'staff' as DashboardTab, label: 'Staff', icon: '👥' },
    { id: 'inventory' as DashboardTab, label: 'Inventory', icon: '📦' },
    { id: 'reports' as DashboardTab, label: 'Reports', icon: '📈' },
  ];

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      PENDING: 'bg-yellow-100 text-yellow-700',
      CONFIRMED: 'bg-blue-100 text-blue-700',
      IN_PROGRESS: 'bg-purple-100 text-purple-700',
      COMPLETED: 'bg-green-100 text-green-700',
      CANCELLED: 'bg-red-100 text-red-700',
      NO_SHOW: 'bg-gray-200 text-gray-700',
      'in-stock': 'bg-green-100 text-green-700',
      'low-stock': 'bg-yellow-100 text-yellow-700',
      'out-of-stock': 'bg-red-100 text-red-700',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  return (
    <div className="min-h-screen bg-[#FFF8F5]">
      {/* Top Navigation */}
      <nav className="glass-nav sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden ring-1 ring-[#C9A66B]/30">
              <img src={logoIcon} alt="PB Enterprise" className="w-full h-full object-cover" />
            </div>
            <div>
              <h1 className="font-display text-lg text-[#3D312C]">Admin Dashboard</h1>
              <p className="font-body text-xs text-[#3D312C]/60">{user?.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2">
              <img src={user?.avatar || `${FALLBACK_AVATAR}${encodeURIComponent(user?.fullName || '')}`} alt={user?.fullName} className="w-8 h-8 rounded-full" />
              <span className="font-body text-sm text-[#3D312C]">{user?.fullName}</span>
              <span className="px-2 py-1 bg-[#C9A66B]/20 text-[#C9A66B] text-xs rounded-full font-cta uppercase">{user?.role}</span>
            </div>
            <button
              onClick={logout}
              className="px-4 py-2 text-xs font-cta uppercase tracking-wider text-[#3D312C] hover:text-[#C9A66B] transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      {/* Tab Navigation */}
      <div className="bg-white border-b border-[#E8DCCF]/30">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex gap-1 overflow-x-auto py-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 rounded-lg text-sm font-body whitespace-nowrap transition-all duration-300 ${
                  activeTab === tab.id
                    ? 'bg-[#3D312C] text-white shadow-md'
                    : 'text-[#3D312C]/70 hover:bg-[#E8DCCF]/30'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Dashboard Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
            Couldn't load live data: {error}
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <div className="text-center">
              <div className="w-10 h-10 border-4 border-[#C9A66B] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="font-body text-sm text-[#3D312C]/60">Loading dashboard…</p>
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {activeTab === 'overview' && (
              <OverviewTab
                key="overview"
                revenueData={revenueData}
                totalBookingsCount={totalBookingsCount}
                bookings={bookings}
                staffMembers={staffMembers}
                getStatusColor={getStatusColor}
              />
            )}
            {activeTab === 'content' && <ContentTab key="content" inventoryProducts={products} />}
            {activeTab === 'orders' && <OrdersTab key="orders" />}
            {activeTab === 'bookings' && (
              <BookingsTab
                key="bookings"
                bookings={bookings}
                getStatusColor={getStatusColor}
              />
            )}
            {activeTab === 'staff' && (
              <StaffTab
                key="staff"
                staffMembers={staffMembers}
                getStatusColor={getStatusColor}
              />
            )}
            {activeTab === 'inventory' && (
              <InventoryTab
                key="inventory"
                products={products}
                getStatusColor={getStatusColor}
              />
            )}
            {activeTab === 'reports' && (
              <ReportsTab
                key="reports"
                revenueData={revenueData}
                totalBookingsCount={totalBookingsCount}
              />
            )}
          </AnimatePresence>
        )}
      </main>
    </div>
  );
}

function emptyProduct(): ContentProduct {
  return {
    id: `product-${Date.now()}`,
    name: 'New Product',
    category: 'Salon Professional',
    basePrice: 0,
    imageUrl: '',
    isKBeautyStyle: false,
    hairStructure: '',
    variants: [{ sku: `SKU-${Date.now()}`, volume: 'Standard', price: 0 }],
  };
}

function emptyEmployee(): ContentEmployee {
  return {
    id: `employee-${Date.now()}`,
    name: 'New Team Member',
    designation: 'Team Member',
    email: '',
    photo: '',
    children: [],
  };
}

function defaultContentEmployees(): ContentEmployee[] {
  return [
    {
      id: 'ceo',
      name: 'Praveen Bansal',
      designation: 'Founder & Managing Partner',
      email: 'praveen@pbenterprises.com',
      photo: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=300&h=300&fit=crop',
      children: [
        {
          id: 'director-sales',
          name: 'Anita Desai',
          designation: 'Sales Director',
          email: 'anita.desai@pbenterprises.com',
          photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&h=300&fit=crop',
          children: [
            {
              id: 'manager-north',
              name: 'Sneha Iyer',
              designation: 'North Zone Manager',
              email: 'sneha.iyer@pbenterprises.com',
              photo: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&h=300&fit=crop',
              children: [
                {
                  id: 'team-01',
                  name: 'Priya Sharma',
                  designation: 'Sales Executive',
                  email: 'priya.sharma@pbenterprises.com',
                  photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&h=300&fit=crop',
                  children: [],
                },
                {
                  id: 'team-02',
                  name: 'Rahul Mehta',
                  designation: 'Salon Partner Executive',
                  email: 'rahul.mehta@pbenterprises.com',
                  photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=300&fit=crop',
                  children: [],
                },
              ],
            },
          ],
        },
      ],
    },
  ];
}

function updateEmployeeTree(employees: ContentEmployee[], id: string, patch: Partial<ContentEmployee>): ContentEmployee[] {
  return employees.map((employee) => {
    if (employee.id === id) {
      return { ...employee, ...patch };
    }
    if (employee.children?.length) {
      return { ...employee, children: updateEmployeeTree(employee.children, id, patch) };
    }
    return employee;
  });
}

function addEmployeeChildToTree(employees: ContentEmployee[], parentId: string): ContentEmployee[] {
  return employees.map((employee) => {
    if (employee.id === parentId) {
      return { ...employee, children: [...(employee.children || []), emptyEmployee()] };
    }
    if (employee.children?.length) {
      return { ...employee, children: addEmployeeChildToTree(employee.children, parentId) };
    }
    return employee;
  });
}

function removeEmployeeFromTree(employees: ContentEmployee[], id: string): ContentEmployee[] {
  return employees.flatMap((employee) => {
    if (employee.id === id) {
      return [];
    }
    const nextChildren = employee.children ? removeEmployeeFromTree(employee.children, id) : [];
    return [{ ...employee, children: nextChildren }];
  });
}

function EmployeeEditorCard({
  employee,
  depth,
  onUpdate,
  onAddChild,
  onRemove,
  onUpload,
}: {
  employee: ContentEmployee;
  depth: number;
  onUpdate: (id: string, patch: Partial<ContentEmployee>) => void;
  onAddChild: (id: string) => void;
  onRemove: (id: string) => void;
  onUpload: (id: string, file?: File) => void;
}) {
  return (
    <div className="rounded-xl border border-[#E8DCCF]/50 bg-[#FFF8F5] p-4">
      <div className="grid gap-4 md:grid-cols-[120px_1fr]">
        <div>
          <div className="aspect-square overflow-hidden rounded-full border border-[#E8DCCF] bg-white p-1">
            {employee.photo ? (
              <img src={employee.photo} alt={employee.name} className="h-full w-full rounded-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-full bg-[#F7EFE8] text-center font-body text-[11px] text-[#3D312C]/40">Upload photo</div>
            )}
          </div>
          <label className="mt-3 flex cursor-pointer items-center justify-center rounded-lg border border-[#C9A66B]/50 px-3 py-2 font-body text-xs text-[#3D312C] hover:bg-white">
            Upload Photo
            <input type="file" accept="image/*" className="hidden" onChange={(event) => onUpload(employee.id, event.target.files?.[0])} />
          </label>
        </div>
        <div className="grid gap-3">
          <div className="flex items-center gap-2">
            <div className="h-2.5 w-2.5 rounded-full bg-[#C9A66B]" />
            <span className="font-body text-[11px] uppercase tracking-[0.2em] text-[#3D312C]/50">Level {depth + 1}</span>
          </div>
          <input
            value={employee.name}
            onChange={(event) => onUpdate(employee.id, { name: event.target.value })}
            className="rounded-lg border border-[#E8DCCF] bg-white px-3 py-2 font-body text-sm text-[#3D312C]"
            placeholder="Name"
          />
          <input
            value={employee.designation}
            onChange={(event) => onUpdate(employee.id, { designation: event.target.value })}
            className="rounded-lg border border-[#E8DCCF] bg-white px-3 py-2 font-body text-sm text-[#3D312C]"
            placeholder="Designation"
          />
          <input
            value={employee.email || ''}
            onChange={(event) => onUpdate(employee.id, { email: event.target.value })}
            className="rounded-lg border border-[#E8DCCF] bg-white px-3 py-2 font-body text-sm text-[#3D312C]"
            placeholder="Email"
          />
          <div className="flex flex-wrap gap-2">
            <button onClick={() => onAddChild(employee.id)} className="rounded-full border border-[#C9A66B]/50 px-4 py-2 font-body text-xs text-[#3D312C] hover:bg-white">
              Add Child
            </button>
            <button onClick={() => onRemove(employee.id)} className="rounded-full border border-red-200 px-4 py-2 font-body text-xs text-red-600 hover:bg-red-50">
              Remove
            </button>
          </div>
          {employee.children && employee.children.length > 0 && (
            <div className="ml-3 space-y-3 border-l border-dashed border-[#E8DCCF] pl-4">
              {employee.children.map((child) => (
                <EmployeeEditorCard
                  key={child.id}
                  employee={child}
                  depth={depth + 1}
                  onUpdate={onUpdate}
                  onAddChild={onAddChild}
                  onRemove={onRemove}
                  onUpload={onUpload}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ContentTab({ inventoryProducts }: { inventoryProducts: Product[] }) {
  const [heroAssets, setHeroAssets] = useState<HeroAsset[]>(() => readContentArray<HeroAsset>(HERO_STORAGE_KEY));
  const [contentProducts, setContentProducts] = useState<ContentProduct[]>(() => {
    const saved = readContentArray<ContentProduct>(PRODUCTS_STORAGE_KEY);
    if (saved.length > 0) return saved;

    return inventoryProducts.map((product) => ({
      id: product.id,
      name: product.name,
      category: product.category,
      basePrice: product.price,
      imageUrl: '',
      isKBeautyStyle: false,
      hairStructure: '',
      description: product.description || 'Premium professional hair care solution crafted for lasting nourishment and visible results.',
      stock: product.stock,
      variants: [{ sku: product.id, volume: 'Standard', price: product.price }],
    }));
  });
  const [contentEmployees, setContentEmployees] = useState<ContentEmployee[]>(() => {
    const saved = readContentArray<ContentEmployee>(EMPLOYEES_STORAGE_KEY);
    if (saved.length > 0) return saved;
    return defaultContentEmployees();
  });
  const [journeyImages, setJourneyImages] = useState<string[]>(() => readContentArray<string>(JOURNEY_STORAGE_KEY));
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaType, setMediaType] = useState<'image' | 'video'>('video');
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const showSaved = (text: string) => {
    setMessage(text);
    window.setTimeout(() => setMessage(null), 2200);
  };

  const saveHero = (nextAssets: HeroAsset[]) => {
    setHeroAssets(nextAssets);
    saveContentArray(HERO_STORAGE_KEY, nextAssets);
    setDirty(true);
    showSaved('Draft saved. Click Publish to push it live.');
  };

  const saveProducts = (nextProducts: ContentProduct[]) => {
    setContentProducts(nextProducts);
    saveContentArray(PRODUCTS_STORAGE_KEY, nextProducts);
    setDirty(true);
    showSaved('Draft saved. Click Publish to push it live.');
  };

  const handleMediaUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    const uploads = await Promise.all(
      Array.from(files).map(async (file) => ({
        type: file.type.startsWith('video') ? 'video' as const : 'image' as const,
        url: await readFileAsDataUrl(file),
        name: file.name,
      })),
    );
    saveHero([...heroAssets, ...uploads]);
  };

  const addMediaUrl = () => {
    const trimmed = mediaUrl.trim();
    if (!trimmed) return;
    saveHero([...heroAssets, { type: mediaType, url: trimmed, name: trimmed.split('/').pop() || 'Media URL' }]);
    setMediaUrl('');
  };

  const moveHeroAsset = (index: number, direction: -1 | 1) => {
    const next = [...heroAssets];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    saveHero(next);
  };

  const handleDragStart = (index: number) => {
    setDraggingIndex(index);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const handleDrop = (index: number) => {
    if (draggingIndex === null || draggingIndex === index) return;
    const next = [...heroAssets];
    const [moved] = next.splice(draggingIndex, 1);
    next.splice(index, 0, moved);
    saveHero(next);
    setDraggingIndex(null);
  };

  const handleDragEnd = () => {
    setDraggingIndex(null);
  };

  const saveEmployees = (nextEmployees: ContentEmployee[]) => {
    setContentEmployees(nextEmployees);
    saveContentArray(EMPLOYEES_STORAGE_KEY, nextEmployees);
    setDirty(true);
    showSaved('Draft saved. Click Publish to push it live.');
  };

  const saveJourneyImages = (nextImages: string[]) => {
    setJourneyImages(nextImages);
    saveContentArray(JOURNEY_STORAGE_KEY, nextImages);
    setDirty(true);
    showSaved('Draft saved. Click Publish to push it live.');
  };

  const publishAll = async () => {
    setPublishing(true);
    try {
      const results = await Promise.all([
        adminSync.pushHero(heroAssets),
        adminSync.pushProducts(contentProducts),
        adminSync.pushEmployees(contentEmployees),
        adminSync.pushJourney(journeyImages),
      ]);
      if (results.every(Boolean)) {
        setDirty(false);
        showSaved('Published to live site ✓');
      } else {
        showSaved('Some sections failed to publish. Please try again.');
      }
    } finally {
      setPublishing(false);
    }
  };

  // Per-section save — pushes just that block to backend, so a small edit
  // can be published in isolation without touching the other sections.
  const [savingSection, setSavingSection] = useState<string | null>(null);
  const publishSection = async (name: 'hero' | 'products' | 'employees' | 'journey') => {
    setSavingSection(name);
    try {
      const ok =
        name === 'hero'      ? await adminSync.pushHero(heroAssets) :
        name === 'products'  ? await adminSync.pushProducts(contentProducts) :
        name === 'employees' ? await adminSync.pushEmployees(contentEmployees) :
                               await adminSync.pushJourney(journeyImages);
      showSaved(ok ? `${name.charAt(0).toUpperCase() + name.slice(1)} saved ✓` : `${name} failed to save.`);
    } finally {
      setSavingSection(null);
    }
  };

  const discardDrafts = async () => {
    if (!window.confirm('Discard local drafts and pull the currently published version from the server?')) return;
    const [hero, prods, emps, journey] = await Promise.all([
      adminSync.pullHero(),
      adminSync.pullProducts(),
      adminSync.pullEmployees(),
      adminSync.pullJourney(),
    ]);
    if (hero) { setHeroAssets(hero); saveContentArray(HERO_STORAGE_KEY, hero); }
    if (prods) { setContentProducts(prods); saveContentArray(PRODUCTS_STORAGE_KEY, prods); }
    if (emps) { setContentEmployees(emps); saveContentArray(EMPLOYEES_STORAGE_KEY, emps); }
    if (journey) { setJourneyImages(journey); saveContentArray(JOURNEY_STORAGE_KEY, journey); }
    setDirty(false);
    showSaved('Drafts discarded, live version restored.');
  };

  const updateProduct = (id: string, patch: Partial<ContentProduct>) => {
    setContentProducts((current) => current.map((product) => (product.id === id ? { ...product, ...patch } : product)));
  };

  const persistProduct = (id: string, patch: Partial<ContentProduct>) => {
    saveProducts(contentProducts.map((product) => (product.id === id ? { ...product, ...patch } : product)));
  };

  const updateEmployee = (id: string, patch: Partial<ContentEmployee>) => {
    setContentEmployees((current) => updateEmployeeTree(current, id, patch));
  };

  const addEmployeeChild = (parentId: string) => {
    saveEmployees(addEmployeeChildToTree(contentEmployees, parentId));
  };

  const removeEmployee = (id: string) => {
    saveEmployees(removeEmployeeFromTree(contentEmployees, id));
  };

  const handleEmployeeImageUpload = async (id: string, file?: File) => {
    if (!file) return;
    const photo = await readFileAsDataUrl(file);
    const nextEmployees = updateEmployeeTree(contentEmployees, id, { photo });
    saveEmployees(nextEmployees);
  };

  const handleJourneyImageUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    const uploads = await Promise.all(Array.from(files).map((file) => readFileAsDataUrl(file)));
    saveJourneyImages([...journeyImages, ...uploads]);
  };

  const handleProductImageUpload = async (id: string, file?: File) => {
    if (!file) return;
    const imageUrl = await readFileAsDataUrl(file);
    persistProduct(id, { imageUrl });
  };

  const updateVariant = (id: string, field: 'volume' | 'price', value: string) => {
    const nextProducts = contentProducts.map((product) => {
      if (product.id !== id) return product;
      const variant = product.variants[0] || { sku: product.id, volume: 'Standard', price: product.basePrice };
      const nextVariant = {
        ...variant,
        [field]: field === 'price' ? Number(value) || 0 : value,
      };
      return { ...product, variants: [nextVariant], basePrice: field === 'price' ? nextVariant.price : product.basePrice };
    });
    setContentProducts(nextProducts);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h3 className="font-display text-xl text-[#3D312C]">Homepage Content</h3>
          <p className="mt-1 font-body text-sm text-[#3D312C]/60">Upload slider photos/videos and manage product cards shown on the website.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {message && <span className="rounded-full bg-green-100 px-4 py-2 font-body text-xs text-green-700">{message}</span>}
          {dirty && !message && (
            <span data-testid="unpublished-badge" className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-2 font-body text-xs text-amber-700">
              <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" /> Unpublished draft
            </span>
          )}
          <button
            data-testid="discard-drafts-btn"
            onClick={discardDrafts}
            disabled={publishing}
            className="rounded-full border border-[#E8DCCF] px-4 py-2 font-cta text-[11px] uppercase tracking-widest text-[#3D312C] hover:bg-[#FFF8F5] disabled:opacity-40"
          >
            Discard
          </button>
          <button
            data-testid="publish-live-btn"
            onClick={publishAll}
            disabled={publishing || !dirty}
            className="rounded-full bg-[#D8A7B1] px-5 py-2.5 font-cta text-[11px] uppercase tracking-widest text-white transition-colors hover:bg-[#C9A66B] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {publishing ? 'Publishing…' : dirty ? 'Publish to Live Site' : 'Site is live ✓'}
          </button>
        </div>
      </div>

      <div className="luxury-card bg-white p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h4 className="font-display text-lg text-[#3D312C]">Hero Slider Media</h4>
            <p className="mt-1 font-body text-sm text-[#3D312C]/60">Upload images or videos. These replace the homepage hero slider for this browser.</p>
          </div>
          <label className="inline-flex cursor-pointer items-center justify-center rounded-full bg-[#3D312C] px-5 py-3 font-cta text-xs uppercase tracking-widest text-white transition-colors hover:bg-[#C9A66B]">
            Upload Photo/Video
            <input type="file" accept="image/*,video/*" multiple className="hidden" onChange={(event) => handleMediaUpload(event.target.files)} />
          </label>
          <button
            data-testid="save-hero-btn"
            onClick={() => publishSection('hero')}
            disabled={savingSection === 'hero'}
            className="inline-flex items-center justify-center rounded-full bg-[#D8A7B1] px-5 py-3 font-cta text-xs uppercase tracking-widest text-white transition-colors hover:bg-[#C9A66B] disabled:opacity-50"
          >
            {savingSection === 'hero' ? 'Saving…' : 'Save Section'}
          </button>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-[140px_1fr_auto]">
          <select
            value={mediaType}
            onChange={(event) => setMediaType(event.target.value as 'image' | 'video')}
            className="rounded-lg border border-[#E8DCCF] bg-white px-3 py-2 font-body text-sm text-[#3D312C]"
          >
            <option value="video">Video URL</option>
            <option value="image">Image URL</option>
          </select>
          <input
            value={mediaUrl}
            onChange={(event) => setMediaUrl(event.target.value)}
            placeholder="Paste image or video URL"
            className="rounded-lg border border-[#E8DCCF] px-3 py-2 font-body text-sm text-[#3D312C] outline-none focus:border-[#C9A66B]"
          />
          <button onClick={addMediaUrl} className="rounded-lg bg-[#D8A7B1] px-5 py-2 font-cta text-xs uppercase tracking-widest text-white hover:bg-[#C9A66B]">
            Add
          </button>
        </div>

        {heroAssets.length === 0 ? (
          <p className="mt-5 rounded-xl bg-[#FFF8F5] p-4 font-body text-sm text-[#3D312C]/60">No custom slider media yet. The website will keep using the default videos until you save uploads here.</p>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="rounded-3xl border border-[#E8DCCF]/50 bg-[#FFF8F5] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-display text-sm text-[#3D312C]">Drag and drop to reorder hero slider media</p>
                  <p className="font-body text-xs text-[#3D312C]/60">The order here controls the homepage hero slide sequence.</p>
                </div>
                <span className="rounded-full bg-[#C9A66B]/10 px-3 py-1 text-[10px] uppercase tracking-widest text-[#3D312C]">Hold and move</span>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {heroAssets.map((asset, index) => (
                <div
                  key={`${asset.url}-${index}`}
                  draggable
                  onDragStart={() => handleDragStart(index)}
                  onDragOver={handleDragOver}
                  onDrop={() => handleDrop(index)}
                  onDragEnd={handleDragEnd}
                  className={`rounded-3xl border bg-[#FFF8F5] p-3 transition ${draggingIndex === index ? 'border-[#C9A66B] ring-2 ring-[#C9A66B]/30' : 'border-[#E8DCCF]/50'}`}
                >
                  <div className="relative overflow-hidden rounded-2xl bg-[#3D312C]">
                    {asset.type === 'video' ? (
                      <video src={asset.url} className="h-full w-full object-cover" muted controls />
                    ) : (
                      <img src={asset.url} alt={asset.name || 'Hero media'} className="h-full w-full object-cover" />
                    )}
                    <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 bg-black/30 px-3 py-2 text-[10px] uppercase tracking-wider text-white">
                      <span>{asset.type.toUpperCase()}</span>
                      <span className="rounded-full bg-white/10 px-2 py-1 text-[10px]">#{index + 1}</span>
                    </div>
                  </div>
                  <div className="mt-3 grid gap-2">
                    <p className="truncate font-body text-sm font-semibold text-[#3D312C]">{asset.name || `${asset.type} ${index + 1}`}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => moveHeroAsset(index, -1)}
                        disabled={index === 0}
                        className="rounded-full border border-[#E8DCCF] bg-white px-3 py-1 text-[10px] text-[#3D312C] disabled:cursor-not-allowed disabled:opacity-50 hover:bg-[#F2F2F2]"
                      >
                        Move up
                      </button>
                      <button
                        onClick={() => moveHeroAsset(index, 1)}
                        disabled={index === heroAssets.length - 1}
                        className="rounded-full border border-[#E8DCCF] bg-white px-3 py-1 text-[10px] text-[#3D312C] disabled:cursor-not-allowed disabled:opacity-50 hover:bg-[#F2F2F2]"
                      >
                        Move down
                      </button>
                    </div>
                    <button
                      onClick={() => saveHero(heroAssets.filter((_, itemIndex) => itemIndex !== index))}
                      className="rounded-full border border-red-200 px-3 py-1 text-[10px] text-red-600 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="luxury-card bg-white p-6">
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h4 className="font-display text-lg text-[#3D312C]">Products</h4>
            <p className="mt-1 font-body text-sm text-[#3D312C]/60">Edit product name, category, price, description line, and photo.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => saveProducts([...contentProducts, emptyProduct()])} className="rounded-full bg-[#3D312C] px-5 py-3 font-cta text-xs uppercase tracking-widest text-white hover:bg-[#C9A66B]">
              Add Product
            </button>
            <button onClick={() => saveProducts([])} className="rounded-full border border-[#E8DCCF] px-5 py-3 font-cta text-xs uppercase tracking-widest text-[#3D312C] hover:border-red-200 hover:text-red-600">
              Use Defaults
            </button>
            <button
              data-testid="save-products-btn"
              onClick={() => publishSection('products')}
              disabled={savingSection === 'products'}
              className="rounded-full bg-[#D8A7B1] px-5 py-3 font-cta text-xs uppercase tracking-widest text-white hover:bg-[#C9A66B] disabled:opacity-50"
            >
              {savingSection === 'products' ? 'Saving…' : 'Save Section'}
            </button>
          </div>
        </div>

        {contentProducts.length === 0 ? (
          <p className="rounded-xl bg-[#FFF8F5] p-4 font-body text-sm text-[#3D312C]/60">No custom products saved. Click Add Product to create a custom catalogue, or keep the default homepage products.</p>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {contentProducts.map((product) => (
              <div key={product.id} className="rounded-3xl border border-[#E8DCCF]/50 bg-[#FFF8F5] p-4 shadow-sm">
                <div className="overflow-hidden rounded-3xl bg-white shadow-sm">
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#F6ECE2]">
                    {product.imageUrl ? (
                      <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-center font-body text-sm text-[#3D312C]/40">Product image preview</div>
                    )}
                    <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3">
                      <span className="rounded-full bg-[#3D312C]/90 px-3 py-1 text-[10px] uppercase tracking-widest text-white">{product.category}</span>
                      {product.isKBeautyStyle && <span className="rounded-full bg-[#D8A66B]/95 px-3 py-1 text-[10px] uppercase tracking-widest text-white">K-Beauty</span>}
                    </div>
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent px-4 py-3 text-white">
                      <p className="font-display text-sm font-semibold">{product.name || 'New product'}</p>
                      <p className="text-xs text-white/80">₹{product.variants[0]?.price ?? product.basePrice}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid gap-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      value={product.name}
                      onChange={(event) => updateProduct(product.id, { name: event.target.value })}
                      onBlur={() => persistProduct(product.id, { name: product.name })}
                      className="rounded-2xl border border-[#E8DCCF] bg-white px-3 py-2 font-body text-sm text-[#3D312C]"
                      placeholder="Product name"
                    />
                    <select
                      value={product.category}
                      onChange={(event) => persistProduct(product.id, { category: event.target.value })}
                      className="rounded-2xl border border-[#E8DCCF] bg-white px-3 py-2 font-body text-sm text-[#3D312C]"
                    >
                      {PRODUCT_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
                    </select>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="number"
                      value={product.variants[0]?.price ?? product.basePrice}
                      onChange={(event) => updateVariant(product.id, 'price', event.target.value)}
                      onBlur={() => persistProduct(product.id, { basePrice: Number(product.variants[0]?.price ?? product.basePrice) })}
                      className="rounded-2xl border border-[#E8DCCF] bg-white px-3 py-2 font-body text-sm text-[#3D312C]"
                      placeholder="Price"
                    />
                    <input
                      value={product.variants[0]?.volume ?? 'Standard'}
                      onChange={(event) => updateVariant(product.id, 'volume', event.target.value)}
                      onBlur={() => persistProduct(product.id, { variants: [{ ...product.variants[0], volume: product.variants[0]?.volume ?? 'Standard' }] })}
                      className="rounded-2xl border border-[#E8DCCF] bg-white px-3 py-2 font-body text-sm text-[#3D312C]"
                      placeholder="Volume"
                    />
                  </div>

                  <textarea
                    value={product.hairStructure || ''}
                    onChange={(event) => updateProduct(product.id, { hairStructure: event.target.value })}
                    onBlur={() => persistProduct(product.id, { hairStructure: product.hairStructure || '' })}
                    rows={3}
                    className="resize-none rounded-2xl border border-[#E8DCCF] bg-white px-3 py-3 font-body text-sm text-[#3D312C]"
                    placeholder="Short product description"
                  />

                  <div className="grid gap-3 sm:grid-cols-[1fr_auto] items-center">
                    <label className="flex items-center gap-2 font-body text-xs text-[#3D312C]/70">
                      <input
                        type="checkbox"
                        checked={product.isKBeautyStyle}
                        onChange={(event) => persistProduct(product.id, { isKBeautyStyle: event.target.checked })}
                        className="h-4 w-4 rounded border-[#E8DCCF] text-[#3D312C]"
                      />
                      Mark as K-Beauty style
                    </label>
                    <label className="inline-flex cursor-pointer items-center justify-center rounded-2xl border border-[#C9A66B]/50 px-3 py-2 font-body text-xs text-[#3D312C] hover:bg-white">
                      Upload Photo
                      <input type="file" accept="image/*" className="hidden" onChange={(event) => handleProductImageUpload(product.id, event.target.files?.[0])} />
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-2 justify-between">
                    <button
                      onClick={() => saveProducts(contentProducts.filter((item) => item.id !== product.id))}
                      className="rounded-full border border-red-200 px-4 py-2 font-body text-xs text-red-600 hover:bg-red-50"
                    >
                      Delete Product
                    </button>
                    <button
                      onClick={() => persistProduct(product.id, product)}
                      className="rounded-full bg-[#3D312C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C9A66B]"
                    >
                      Save Product
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="luxury-card bg-white p-6">
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h4 className="font-display text-lg text-[#3D312C]">Journey Gallery</h4>
            <p className="mt-1 font-body text-sm text-[#3D312C]/60">Upload images for the Our Journey section and replace the existing gallery photos easily.</p>
          </div>
          <label className="inline-flex cursor-pointer items-center justify-center rounded-full bg-[#3D312C] px-5 py-3 font-cta text-xs uppercase tracking-widest text-white transition-colors hover:bg-[#C9A66B]">
            Upload Journey Photos
            <input type="file" accept="image/*" multiple className="hidden" onChange={(event) => handleJourneyImageUpload(event.target.files)} />
          </label>
          <button
            data-testid="save-journey-btn"
            onClick={() => publishSection('journey')}
            disabled={savingSection === 'journey'}
            className="inline-flex items-center justify-center rounded-full bg-[#D8A7B1] px-5 py-3 font-cta text-xs uppercase tracking-widest text-white hover:bg-[#C9A66B] disabled:opacity-50"
          >
            {savingSection === 'journey' ? 'Saving…' : 'Save Section'}
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {journeyImages.length === 0 ? (
            <p className="rounded-xl bg-[#FFF8F5] p-4 font-body text-sm text-[#3D312C]/60 md:col-span-2 lg:col-span-3">No custom journey images yet. Upload a few photos to replace the default Our Journey gallery.</p>
          ) : (
            journeyImages.map((image, index) => (
              <div key={`${image}-${index}`} className="overflow-hidden rounded-3xl border border-[#E8DCCF]/50 bg-[#FFF8F5] shadow-sm">
                <img src={image} alt={`Journey ${index + 1}`} className="h-40 w-full object-cover" />
                <div className="flex items-center justify-between p-3">
                  <p className="font-body text-xs text-[#3D312C]/60">Image {index + 1}</p>
                  <button
                    onClick={() => saveJourneyImages(journeyImages.filter((_, itemIndex) => itemIndex !== index))}
                    className="rounded-full border border-red-200 px-3 py-1 text-[10px] text-red-600 hover:bg-red-50"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="luxury-card bg-white p-6">
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h4 className="font-display text-lg text-[#3D312C]">Team Tree</h4>
            <p className="mt-1 font-body text-sm text-[#3D312C]/60">Update the people shown in the organization tree and their profile images.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => saveEmployees([...contentEmployees, emptyEmployee()])} className="rounded-full bg-[#3D312C] px-5 py-3 font-cta text-xs uppercase tracking-widest text-white hover:bg-[#C9A66B]">
              Add Team Member
            </button>
            <button
              data-testid="save-team-btn"
              onClick={() => publishSection('employees')}
              disabled={savingSection === 'employees'}
              className="rounded-full bg-[#D8A7B1] px-5 py-3 font-cta text-xs uppercase tracking-widest text-white hover:bg-[#C9A66B] disabled:opacity-50"
            >
              {savingSection === 'employees' ? 'Saving…' : 'Save Section'}
            </button>
          </div>
        </div>

        {contentEmployees.length === 0 ? (
          <p className="rounded-xl bg-[#FFF8F5] p-4 font-body text-sm text-[#3D312C]/60">No team members saved yet. Add a root entry to populate the tree.</p>
        ) : (
          <div className="space-y-4">
            {contentEmployees.map((employee) => (
              <EmployeeEditorCard
                key={employee.id}
                employee={employee}
                depth={0}
                onUpdate={updateEmployee}
                onAddChild={addEmployeeChild}
                onRemove={removeEmployee}
                onUpload={handleEmployeeImageUpload}
              />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

// Overview Tab Component
function OverviewTab({ revenueData, totalBookingsCount, bookings, staffMembers, getStatusColor }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-8"
    >
      {/* Revenue Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Today's Revenue" value={`₹${revenueData.today.toLocaleString()}`} icon="💰" />
        <StatCard title="This Week" value={`₹${revenueData.thisWeek.toLocaleString()}`} icon="📅" />
        <StatCard title="This Month" value={`₹${revenueData.thisMonth.toLocaleString()}`} icon="📊" />
        <StatCard title="Bookings This Month" value={String(totalBookingsCount)} icon="📝" />
      </div>

      {/* Recent Bookings & Staff Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Bookings */}
        <div className="luxury-card bg-white p-6">
          <h3 className="font-display text-lg text-[#3D312C] mb-4">Recent Bookings</h3>
          {bookings.length === 0 ? (
            <p className="font-body text-sm text-[#3D312C]/50">No bookings yet.</p>
          ) : (
            <div className="space-y-3">
              {bookings.slice(0, 4).map((booking: Booking) => (
                <div key={booking.id} className="flex items-center justify-between p-3 bg-[#FFF8F5] rounded-lg">
                  <div>
                    <p className="font-body text-sm font-medium text-[#3D312C]">{booking.customerName}</p>
                    <p className="font-body text-xs text-[#3D312C]/60">{booking.service} • {booking.time}</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-[10px] font-cta uppercase ${getStatusColor(booking.status)}`}>
                    {booking.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Staff */}
        <div className="luxury-card bg-white p-6">
          <h3 className="font-display text-lg text-[#3D312C] mb-4">Staff</h3>
          {staffMembers.length === 0 ? (
            <p className="font-body text-sm text-[#3D312C]/50">No active staff found.</p>
          ) : (
            <div className="space-y-3">
              {staffMembers.slice(0, 4).map((staff: StaffMember) => (
                <div key={staff.id} className="flex items-center gap-3 p-3 bg-[#FFF8F5] rounded-lg">
                  <img src={staff.avatar} alt={staff.name} className="w-10 h-10 rounded-full object-cover" />
                  <div className="flex-1">
                    <p className="font-body text-sm font-medium text-[#3D312C]">{staff.name}</p>
                    <p className="font-body text-xs text-[#3D312C]/60">{staff.role}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-body text-xs text-[#3D312C]/70">★ {staff.rating.toFixed(1)}</p>
                    <p className="font-body text-[10px] text-[#3D312C]/50 mt-1">{staff.completedThisMonth} done this month</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// Bookings Tab Component
function BookingsTab({ bookings, getStatusColor }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="luxury-card bg-white p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-display text-xl text-[#3D312C]">All Bookings</h3>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#E8DCCF]/30">
              <th className="text-left py-3 px-4 font-body text-xs uppercase tracking-wider text-[#3D312C]/60">ID</th>
              <th className="text-left py-3 px-4 font-body text-xs uppercase tracking-wider text-[#3D312C]/60">Customer</th>
              <th className="text-left py-3 px-4 font-body text-xs uppercase tracking-wider text-[#3D312C]/60">Service</th>
              <th className="text-left py-3 px-4 font-body text-xs uppercase tracking-wider text-[#3D312C]/60">Staff</th>
              <th className="text-left py-3 px-4 font-body text-xs uppercase tracking-wider text-[#3D312C]/60">Date & Time</th>
              <th className="text-left py-3 px-4 font-body text-xs uppercase tracking-wider text-[#3D312C]/60">Amount</th>
              <th className="text-left py-3 px-4 font-body text-xs uppercase tracking-wider text-[#3D312C]/60">Status</th>
            </tr>
          </thead>
          <tbody>
            {bookings.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-6 text-center font-body text-sm text-[#3D312C]/50">No bookings found.</td>
              </tr>
            ) : (
              bookings.map((booking: Booking) => (
                <tr key={booking.id} className="border-b border-[#E8DCCF]/20 hover:bg-[#FFF8F5]">
                  <td className="py-3 px-4 font-body text-xs text-[#3D312C]/70">{booking.id.slice(0, 8)}</td>
                  <td className="py-3 px-4 font-body text-sm text-[#3D312C]">{booking.customerName}</td>
                  <td className="py-3 px-4 font-body text-sm text-[#3D312C]">{booking.service}</td>
                  <td className="py-3 px-4 font-body text-sm text-[#3D312C]">{booking.staff}</td>
                  <td className="py-3 px-4 font-body text-sm text-[#3D312C]">{booking.date} {booking.time}</td>
                  <td className="py-3 px-4 font-body text-sm font-semibold text-[#C9A66B]">₹{booking.amount}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-full text-[10px] font-cta uppercase ${getStatusColor(booking.status)}`}>
                      {booking.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}

// Staff Tab Component
function StaffTab({ staffMembers }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <h3 className="font-display text-xl text-[#3D312C]">Staff</h3>

      {staffMembers.length === 0 ? (
        <p className="font-body text-sm text-[#3D312C]/50">No active staff found.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {staffMembers.map((staff: StaffMember) => (
            <motion.div
              key={staff.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="luxury-card bg-white p-6"
            >
              <div className="flex items-center gap-4 mb-4">
                <img src={staff.avatar} alt={staff.name} className="w-16 h-16 rounded-full object-cover" />
                <div>
                  <h4 className="font-display text-lg text-[#3D312C]">{staff.name}</h4>
                  <p className="font-body text-sm text-[#3D312C]/60">{staff.role}</p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-[#E8DCCF]/30">
                <span className="px-3 py-1 rounded-full text-[10px] font-cta uppercase bg-[#C9A66B]/20 text-[#C9A66B]">
                  ★ {staff.rating.toFixed(1)}
                </span>
                <span className="font-body text-xs text-[#3D312C]/60">{staff.completedThisMonth} completed this month</span>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

// Inventory Tab Component
function InventoryTab({ products, getStatusColor }: any) {
  const [inventoryProducts, setInventoryProducts] = useState<Product[]>(() => {
    if (typeof window === 'undefined') return products;

    try {
      const saved = window.localStorage.getItem('pb_admin_inventory_products');
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) && parsed.length > 0 ? parsed : products;
      }
    } catch {
      // Fall back to the incoming product list
    }

    return products;
  });
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('pb_admin_inventory_products');
      if (!saved && products.length > 0) {
        setInventoryProducts(products);
      }
    }
  }, [products]);

  const getInventoryStatus = (stock: number) => {
    if (stock <= 0) return 'out-of-stock' as const;
    if (stock < 10) return 'low-stock' as const;
    return 'in-stock' as const;
  };

  const persistInventory = (nextProducts: Product[]) => {
    setInventoryProducts(nextProducts);

    if (typeof window !== 'undefined') {
      window.localStorage.setItem('pb_admin_inventory_products', JSON.stringify(nextProducts));
      window.localStorage.setItem(
        PRODUCTS_STORAGE_KEY,
        JSON.stringify(nextProducts.map((product) => ({
          id: product.id,
          name: product.name,
          category: product.category,
          basePrice: product.price,
          imageUrl: product.imageUrl || '',
          isKBeautyStyle: false,
          hairStructure: product.description || '',
          variants: [{ sku: product.id, volume: 'Standard', price: product.price }],
        })))
      );
      window.dispatchEvent(new Event(CONTENT_UPDATED_EVENT));
    }
  };

  const updateProduct = (id: string, patch: Partial<Product>) => {
    const nextProducts = inventoryProducts.map((product) => {
      if (product.id !== id) return product;
      const nextStock = patch.stock ?? product.stock;
      return {
        ...product,
        ...patch,
        stock: nextStock,
        status: getInventoryStatus(nextStock),
      };
    });

    persistInventory(nextProducts);
  };

  const handleImageUpload = async (id: string, file?: File) => {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateProduct(id, { imageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const resetInventory = () => {
    persistInventory(products.map((product: Product) => ({ ...product, description: product.description || '', imageUrl: product.imageUrl || '' })));
    setMessage('Inventory reset to latest dashboard values.');
    window.setTimeout(() => setMessage(null), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="luxury-card bg-white p-6"
    >
      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="font-display text-xl text-[#3D312C]">Product Inventory</h3>
          <p className="mt-1 font-body text-sm text-[#3D312C]/60">Edit price, image, description, and quantity for every product.</p>
        </div>
        <div className="flex items-center gap-3">
          {message && <span className="rounded-full bg-green-100 px-3 py-2 font-body text-xs text-green-700">{message}</span>}
          <button
            onClick={resetInventory}
            className="rounded-full border border-[#E8DCCF] px-4 py-2 font-cta text-[10px] uppercase tracking-widest text-[#3D312C] hover:border-[#C9A66B]"
          >
            Reset
          </button>
        </div>
      </div>

      {inventoryProducts.length === 0 ? (
        <p className="font-body text-sm text-[#3D312C]/50">No products found.</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {inventoryProducts.map((product: Product) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl border border-[#E8DCCF]/30 bg-[#FFF8F5] p-4 shadow-sm"
            >
              <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
                <div className="relative aspect-[4/3] overflow-hidden bg-[#F6ECE2]">
                  {product.imageUrl ? (
                    <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-center font-body text-sm text-[#3D312C]/40">
                      Product image preview
                    </div>
                  )}
                  <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3">
                    <span className="rounded-full bg-[#3D312C]/90 px-3 py-1 text-[10px] uppercase tracking-widest text-white">{product.category}</span>
                    <span className={`rounded-full px-3 py-1 text-[10px] uppercase tracking-widest ${getStatusColor(product.status)}`}>
                      {product.status.replace('-', ' ')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid gap-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={product.name}
                    onChange={(event) => updateProduct(product.id, { name: event.target.value })}
                    className="rounded-2xl border border-[#E8DCCF] bg-white px-3 py-2 font-body text-sm text-[#3D312C]"
                    placeholder="Product name"
                  />
                  <input
                    value={product.category}
                    onChange={(event) => updateProduct(product.id, { category: event.target.value })}
                    className="rounded-2xl border border-[#E8DCCF] bg-white px-3 py-2 font-body text-sm text-[#3D312C]"
                    placeholder="Category"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-body text-[10px] uppercase tracking-widest text-[#3D312C]/60">Price</label>
                    <input
                      type="number"
                      value={product.price}
                      onChange={(event) => updateProduct(product.id, { price: Number(event.target.value) || 0 })}
                      className="w-full rounded-2xl border border-[#E8DCCF] bg-white px-3 py-2 font-body text-sm text-[#3D312C]"
                      placeholder="Price"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-body text-[10px] uppercase tracking-widest text-[#3D312C]/60">Quantity</label>
                    <input
                      type="number"
                      value={product.stock}
                      onChange={(event) => updateProduct(product.id, { stock: Number(event.target.value) || 0 })}
                      className="w-full rounded-2xl border border-[#E8DCCF] bg-white px-3 py-2 font-body text-sm text-[#3D312C]"
                      placeholder="Quantity"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-body text-[10px] uppercase tracking-widest text-[#3D312C]/60">Details</label>
                  <textarea
                    value={product.description || ''}
                    onChange={(event) => updateProduct(product.id, { description: event.target.value })}
                    rows={3}
                    className="w-full resize-none rounded-2xl border border-[#E8DCCF] bg-white px-3 py-3 font-body text-sm text-[#3D312C]"
                    placeholder="Short product details"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-[1fr_auto] items-center">
                  <input
                    value={product.imageUrl || ''}
                    onChange={(event) => updateProduct(product.id, { imageUrl: event.target.value })}
                    className="rounded-2xl border border-[#E8DCCF] bg-white px-3 py-2 font-body text-sm text-[#3D312C]"
                    placeholder="Image URL"
                  />
                  <label className="inline-flex cursor-pointer items-center justify-center rounded-2xl border border-[#C9A66B]/50 px-3 py-2 font-body text-xs text-[#3D312C] hover:bg-white">
                    Upload Image
                    <input type="file" accept="image/*" className="hidden" onChange={(event) => handleImageUpload(product.id, event.target.files?.[0])} />
                  </label>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

// Reports Tab Component
function ReportsTab({ revenueData, totalBookingsCount }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <h3 className="font-display text-xl text-[#3D312C]">Revenue Reports</h3>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="luxury-card bg-gradient-to-br from-[#C9A66B] to-[#D8A7B1] p-6 text-white">
          <p className="font-body text-xs uppercase tracking-wider opacity-80">Today's Revenue</p>
          <p className="font-display text-3xl mt-2">₹{revenueData.today.toLocaleString()}</p>
        </div>
        <div className="luxury-card bg-gradient-to-br from-[#3D312C] to-[#5D4E47] p-6 text-white">
          <p className="font-body text-xs uppercase tracking-wider opacity-80">This Week</p>
          <p className="font-display text-3xl mt-2">₹{revenueData.thisWeek.toLocaleString()}</p>
        </div>
        <div className="luxury-card bg-gradient-to-br from-[#E8DCCF] to-[#D8A7B1] p-6 text-[#3D312C]">
          <p className="font-body text-xs uppercase tracking-wider opacity-70">This Month</p>
          <p className="font-display text-3xl mt-2">₹{revenueData.thisMonth.toLocaleString()}</p>
        </div>
      </div>

      <div className="luxury-card bg-white p-6">
        <h4 className="font-display text-lg text-[#3D312C] mb-2">This Month</h4>
        <p className="font-body text-sm text-[#3D312C]/70">{totalBookingsCount} bookings recorded.</p>
        <div className="h-56 bg-[#FFF8F5] rounded-xl flex items-center justify-center mt-4">
          <div className="text-center">
            <div className="text-4xl mb-2">📊</div>
            <p className="font-body text-sm text-[#3D312C]/60">A day-by-day revenue chart can be added here</p>
            <p className="font-body text-xs text-[#3D312C]/40 mt-1">
              using the /api/dashboard/revenue-trends endpoint with Recharts or Chart.js
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// Stat Card Component
function StatCard({ title, value, icon }: any) {
  return (
    <motion.div
      whileHover={{ y: -5 }}
      className="luxury-card bg-white p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <span className="text-3xl">{icon}</span>
      </div>
      <p className="font-body text-xs uppercase tracking-wider text-[#3D312C]/60">{title}</p>
      <p className="font-display text-2xl text-[#3D312C] mt-1">{value}</p>
    </motion.div>
  );
}


// ============================================================
// Orders Kanban (Admin)
// ============================================================
interface AdminOrder {
  id: string;
  status: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  shippingAddress?: string;
  city?: string;
  state?: string;
  pincode?: string;
  notes?: string;
  items: Array<{ name: string; variant?: string; quantity: number; price: number }>;
  total: number;
  createdAt: string;
}

const ORDER_STATUSES = ['NEW', 'PACKED', 'SHIPPED', 'DELIVERED'] as const;
type OrderStatus = typeof ORDER_STATUSES[number];

const ORDER_STATUS_META: Record<OrderStatus, { label: string; accent: string; badge: string }> = {
  NEW:       { label: 'New',       accent: 'border-t-[#D8A7B1]', badge: 'bg-[#F5D7DE] text-[#8A3A48]' },
  PACKED:    { label: 'Packed',    accent: 'border-t-[#C9A66B]', badge: 'bg-[#F1E4C6] text-[#7A5A17]' },
  SHIPPED:   { label: 'Shipped',   accent: 'border-t-[#7A9BB0]', badge: 'bg-[#DAE7F0] text-[#274858]' },
  DELIVERED: { label: 'Delivered', accent: 'border-t-[#7BAE86]', badge: 'bg-[#DDEDDF] text-[#2D5C3A]' },
};

function OrdersTab() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const API = ((import.meta as any).env?.VITE_API_URL as string) || '/api';

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const token = localStorage.getItem('pb_token');
        const res = await fetch(`${API}/admin/orders`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const j = await res.json();
        if (!cancelled && j?.success) setOrders(j.data.orders || []);
      } catch { /* ignore */ }
      finally { if (!cancelled) setLoading(false); }
    };
    load();
    const iv = window.setInterval(load, 20000);
    return () => { cancelled = true; window.clearInterval(iv); };
  }, [refreshTick]);

  const moveOrder = async (id: string, status: OrderStatus) => {
    setUpdatingId(id);
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    try {
      const token = localStorage.getItem('pb_token');
      await fetch(`${API}/admin/orders/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status }),
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const grouped: Record<OrderStatus, AdminOrder[]> = { NEW: [], PACKED: [], SHIPPED: [], DELIVERED: [] };
  for (const o of orders) {
    const s = (ORDER_STATUSES as readonly string[]).includes(o.status) ? (o.status as OrderStatus) : 'NEW';
    grouped[s].push(o);
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-xl text-[#3D312C]">Order Status Board</h3>
          <p className="mt-1 font-body text-sm text-[#3D312C]/60">
            Track and move orders through fulfilment. Auto-refreshes every 20s.
          </p>
        </div>
        <button
          onClick={() => setRefreshTick((n) => n + 1)}
          data-testid="orders-refresh-btn"
          className="rounded-full border border-[#E8DCCF] px-4 py-2 font-cta text-[11px] uppercase tracking-widest text-[#3D312C] hover:bg-[#FFF8F5]"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="luxury-card bg-white p-10 text-center font-body text-sm text-[#3D312C]/60">Loading orders…</div>
      ) : orders.length === 0 ? (
        <div className="luxury-card bg-white p-10 text-center">
          <div className="text-4xl mb-2">🧾</div>
          <p className="font-body text-sm text-[#3D312C]/60">No orders yet. WhatsApp-based checkouts will appear here.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {ORDER_STATUSES.map((status) => {
            const meta = ORDER_STATUS_META[status];
            const list = grouped[status];
            return (
              <div
                key={status}
                data-testid={`orders-column-${status.toLowerCase()}`}
                className={`rounded-2xl bg-[#FFF8F5]/70 border-t-4 ${meta.accent} border border-[#E8DCCF] p-3 flex flex-col min-h-[300px]`}
              >
                <div className="flex items-center justify-between mb-3 px-1">
                  <span className={`inline-flex items-center rounded-full px-3 py-1 font-cta text-[10px] uppercase tracking-widest ${meta.badge}`}>
                    {meta.label}
                  </span>
                  <span className="font-display text-sm text-[#3D312C]/70">{list.length}</span>
                </div>
                <div className="flex-1 space-y-3 overflow-y-auto max-h-[70vh] pr-1">
                  {list.length === 0 && (
                    <p className="text-center font-body text-xs text-[#3D312C]/40 py-6">No orders</p>
                  )}
                  {list.map((o) => (
                    <OrderCard
                      key={o.id}
                      order={o}
                      isUpdating={updatingId === o.id}
                      onMove={(next) => moveOrder(o.id, next)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

function OrderCard({ order, onMove, isUpdating }: { order: AdminOrder; isUpdating: boolean; onMove: (s: OrderStatus) => void }) {
  const [open, setOpen] = useState(false);
  const currentIndex = (ORDER_STATUSES as readonly string[]).indexOf(order.status);
  const prev = currentIndex > 0 ? ORDER_STATUSES[currentIndex - 1] : null;
  const next = currentIndex >= 0 && currentIndex < ORDER_STATUSES.length - 1 ? ORDER_STATUSES[currentIndex + 1] : null;

  const templates: Record<OrderStatus, string> = {
    NEW:       `Hi ${order.customerName}, this is PB Enterprise. We've received your order (₹${order.total}). Could you please confirm the delivery address so we can start packing?`,
    PACKED:    `Hi ${order.customerName}, your PB Enterprise order (₹${order.total}) is packed and ready. It'll be dispatched shortly – thank you for choosing us!`,
    SHIPPED:   `Hi ${order.customerName}, your PB Enterprise order has been shipped and should reach you soon. We'll share tracking updates here.`,
    DELIVERED: `Hi ${order.customerName}, we hope you loved your PB Enterprise order! A 30-second review means the world to us 🌸`,
  };
  const status = (order.status as OrderStatus) in templates ? (order.status as OrderStatus) : 'NEW';
  const waNumber = (order.customerPhone || '').replace(/[^0-9]/g, '');
  const waUrl = waNumber
    ? `https://wa.me/${waNumber.startsWith('91') || waNumber.length > 10 ? waNumber : '91' + waNumber}?text=${encodeURIComponent(templates[status])}`
    : null;

  return (
    <div data-testid="order-card" className="rounded-xl bg-white border border-[#E8DCCF] shadow-sm p-3 space-y-2">
      <div className="flex items-center justify-between">
        <p className="font-body text-sm text-[#3D312C] font-semibold truncate" title={order.customerName}>{order.customerName}</p>
        <p className="font-display text-sm text-[#C9A66B] shrink-0 ml-2">₹{order.total}</p>
      </div>
      <p className="font-body text-[11px] text-[#3D312C]/60 truncate">{order.customerPhone || '—'}</p>
      <p className="font-body text-[11px] text-[#3D312C]/70 line-clamp-2">
        {order.items.map((i) => `${i.name}${i.variant ? ' (' + i.variant + ')' : ''} × ${i.quantity}`).join(' • ')}
      </p>
      {open && (
        <div className="rounded-lg bg-[#FFF8F5] p-2 text-[11px] font-body text-[#3D312C]/80 space-y-1">
          <p><b>Address:</b> {order.shippingAddress || '-'} {order.city ? ',' + order.city : ''} {order.pincode || ''}</p>
          {order.notes && <p><b>Notes:</b> {order.notes}</p>}
          <p className="text-[10px] text-[#3D312C]/50">ID {order.id.slice(0, 8)} • {new Date(order.createdAt).toLocaleString()}</p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        <button
          onClick={() => setOpen((v) => !v)}
          className="text-[10px] font-body text-[#3D312C]/60 hover:text-[#3D312C] underline"
          data-testid="order-toggle-details"
        >
          {open ? 'Hide' : 'Details'}
        </button>
        {waUrl ? (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="order-whatsapp-btn"
            className="inline-flex items-center gap-1 rounded-full bg-[#25D366] px-2.5 py-1 text-[10px] font-cta uppercase tracking-widest text-white hover:bg-[#1EBE5D]"
          >
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M20.52 3.48A11.86 11.86 0 0012.05 0C5.53 0 .23 5.3.23 11.82c0 2.08.55 4.11 1.6 5.9L0 24l6.42-1.68a11.83 11.83 0 005.63 1.43h.01c6.52 0 11.82-5.3 11.82-11.82 0-3.15-1.22-6.11-3.36-8.45z" /></svg>
            Reply
          </a>
        ) : (
          <span className="text-[10px] text-[#3D312C]/40 italic">no phone</span>
        )}
        <div className="ml-auto flex items-center gap-1">
          {prev && (
            <button
              disabled={isUpdating}
              onClick={() => onMove(prev)}
              data-testid={`order-move-${prev.toLowerCase()}`}
              className="rounded-full border border-[#E8DCCF] w-6 h-6 flex items-center justify-center text-xs text-[#3D312C]/70 hover:bg-[#FFF8F5] disabled:opacity-40"
              title={`Move back to ${prev}`}
            >
              ‹
            </button>
          )}
          {next && (
            <button
              disabled={isUpdating}
              onClick={() => onMove(next)}
              data-testid={`order-move-${next.toLowerCase()}`}
              className="rounded-full bg-[#3D312C] text-white px-2.5 h-6 text-[10px] font-cta uppercase tracking-widest hover:bg-[#C9A66B] disabled:opacity-40"
              title={`Move to ${next}`}
            >
              → {ORDER_STATUS_META[next].label}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
