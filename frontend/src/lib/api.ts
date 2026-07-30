// API Service for PB ENTERPRISES Backend

const API_BASE_URL = ((import.meta as any).env?.VITE_API_URL as string) || '/api';
const API_STATUS_STORAGE_KEY = 'pb_api_status';
const API_STATUS_EVENT = 'pb-api-status-changed';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}
type ApiStatus = 'live' | 'demo' | 'error';
const LOCAL_STORAGE_KEYS = {
  user: 'pb_demo_user',
  appointments: 'pb_demo_appointments',
  products: 'pb_demo_products',
  reviews: 'pb_demo_reviews',
};

const DEMO_USERS: Record<string, { email: string; password: string; fullName: string; role: 'ADMIN' | 'MANAGER' | 'RECEPTIONIST' | 'STYLIST' | 'CUSTOMER'; avatar?: string }> = {
  'admin@pbenterprises.com': {
    email: 'admin@pbenterprises.com',
    password: 'admin123',
    fullName: 'Admin User',
    role: 'ADMIN',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&h=300&fit=crop',
  },
  'manager@pbenterprises.com': {
    email: 'manager@pbenterprises.com',
    password: 'admin123',
    fullName: 'Manager User',
    role: 'MANAGER',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&h=300&fit=crop',
  },
  'stylist@pbenterprises.com': {
    email: 'stylist@pbenterprises.com',
    password: 'admin123',
    fullName: 'Anita Desai',
    role: 'STYLIST',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&h=300&fit=crop',
  },
  'reception@pbenterprises.com': {
    email: 'reception@pbenterprises.com',
    password: 'admin123',
    fullName: 'Reception User',
    role: 'RECEPTIONIST',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&h=300&fit=crop',
  },
};

const DEMO_APPOINTMENTS = [
  {
    id: 'demo-apt-1',
    bookingDate: '2026-07-28T10:00:00.000Z',
    timeSlot: '10:00 AM',
    status: 'CONFIRMED',
    total: 1800,
    customer: { fullName: 'Asha Nair' },
    service: { name: 'Hair Cut & Styling' },
    stylist: { fullName: 'Anita Desai' },
  },
  {
    id: 'demo-apt-2',
    bookingDate: '2026-07-28T14:00:00.000Z',
    timeSlot: '02:00 PM',
    status: 'PENDING',
    total: 2500,
    customer: { fullName: 'Meera Rao' },
    service: { name: 'Facial Treatment' },
    stylist: { fullName: 'Unassigned' },
  },
];

const DEMO_PRODUCTS = [
  { id: 'demo-prod-1', name: 'Bioplastia Hair Protein Treatment', category: 'Best Seller', stock: 24, discountedPrice: 22500, basePrice: 22500 },
  { id: 'demo-prod-2', name: 'Botox Hair Treatment', category: 'Salon Professional', stock: 7, discountedPrice: 15000, basePrice: 15000 },
  { id: 'demo-prod-3', name: 'Argan Hair Serum', category: 'Home Care', stock: 14, discountedPrice: 3200, basePrice: 3200 },
];

const DEMO_STAFF = [
  { id: 'demo-staff-1', fullName: 'Anita Desai', specialization: 'Hair', rating: 4.9, _count: { assignedTasks: 18 } },
  { id: 'demo-staff-2', fullName: 'Riya Menon', specialization: 'Skin', rating: 4.8, _count: { assignedTasks: 13 } },
  { id: 'demo-staff-3', fullName: 'Nikhil Rao', specialization: 'Spa', rating: 4.7, _count: { assignedTasks: 11 } },
];

function readLocalStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const saved = window.localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalStorage<T>(key: string, value: T) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function getStoredDemoUser() {
  return readLocalStorage<any>(LOCAL_STORAGE_KEYS.user, null);
}

function setStoredDemoUser(user: any) {
  writeLocalStorage(LOCAL_STORAGE_KEYS.user, user);
}

function buildDemoResponse<T>(data: T, message?: string): ApiResponse<T> {
  return { success: true, data, message };
}

function setApiStatus(status: ApiStatus, message?: string) {
  if (typeof window === 'undefined') return;
  const payload = { status, message: message || '' };
  window.localStorage.setItem(API_STATUS_STORAGE_KEY, JSON.stringify(payload));
  window.dispatchEvent(new Event(API_STATUS_EVENT));
}

function getLocalFallbackResponse<T>(endpoint: string, options: RequestInit = {}): ApiResponse<T> {
  const method = options.method || 'GET';
  const lower = endpoint.toLowerCase();

  if (lower.startsWith('/auth/login')) {
    const body = typeof options.body === 'string' ? JSON.parse(options.body) : {};
    const user = DEMO_USERS[body.email as keyof typeof DEMO_USERS];
    if (user && user.password === body.password) {
      const token = `demo-${user.role.toLowerCase()}-${Date.now()}`;
      const demoUser = { id: user.email, email: user.email, fullName: user.fullName, role: user.role, avatar: user.avatar };
      setStoredDemoUser(demoUser);
      if (typeof window !== 'undefined') window.localStorage.setItem('pb_token', token);
      return buildDemoResponse<T>({ user: demoUser, token } as T);
    }
    return { success: false, error: 'Invalid email or password' };
  }

  if (lower.startsWith('/auth/register')) {
    const body = typeof options.body === 'string' ? JSON.parse(options.body) : {};
    const demoUser = {
      id: body.email,
      email: body.email,
      fullName: body.fullName,
      role: 'CUSTOMER',
      avatar: undefined,
    };
    setStoredDemoUser(demoUser);
    if (typeof window !== 'undefined') window.localStorage.setItem('pb_token', `demo-customer-${Date.now()}`);
    return buildDemoResponse<T>({ user: demoUser, token: `demo-customer-${Date.now()}` } as T);
  }

  if (lower.startsWith('/auth/me')) {
    const savedUser = getStoredDemoUser();
    return buildDemoResponse<T>({ user: savedUser } as T);
  }

  if (lower.startsWith('/auth/change-password')) {
    return buildDemoResponse<T>({ message: 'Password updated locally' } as T);
  }

  if (lower.startsWith('/dashboard/stats')) {
    return buildDemoResponse<T>({
      overview: {
        totalRevenue: 158400,
        totalAppointments: 24,
        totalCustomers: 42,
        totalStaff: 8,
      },
    } as T);
  }

  if (lower.startsWith('/dashboard/staff-performance')) {
    return buildDemoResponse<T>({ staff: DEMO_STAFF } as T);
  }

  if (lower.startsWith('/dashboard/revenue-trends')) {
    return buildDemoResponse<T>({ data: [12, 18, 16, 19, 24, 22] } as T);
  }

  if (lower.startsWith('/appointments')) {
    if (method === 'POST') {
      const body = typeof options.body === 'string' ? JSON.parse(options.body) : {};
      const appointments = readLocalStorage(LOCAL_STORAGE_KEYS.appointments, DEMO_APPOINTMENTS) as any[];
      const nextAppointment = {
        id: `demo-apt-${appointments.length + 1}`,
        ...body,
        bookingDate: body.bookingDate || new Date().toISOString(),
        timeSlot: body.timeSlot || '09:00 AM',
        status: 'PENDING',
        total: 1800,
        customer: { fullName: 'Demo Customer' },
        service: { name: 'Salon Service' },
        stylist: { fullName: 'Unassigned' },
      };
      const updated = [nextAppointment, ...appointments];
      writeLocalStorage(LOCAL_STORAGE_KEYS.appointments, updated);
      return buildDemoResponse<T>({ appointment: nextAppointment } as T);
    }

    if (method === 'PATCH') {
      const id = endpoint.split('/').filter(Boolean).at(-1)?.replace('/status', '') || '';
      const body = typeof options.body === 'string' ? JSON.parse(options.body) : {};
      const appointments = readLocalStorage(LOCAL_STORAGE_KEYS.appointments, DEMO_APPOINTMENTS) as any[];
      const updated = appointments.map((appointment) => appointment.id === id ? { ...appointment, status: body.status } : appointment);
      writeLocalStorage(LOCAL_STORAGE_KEYS.appointments, updated);
      return buildDemoResponse<T>({ appointment: updated.find((appointment) => appointment.id === id) } as T);
    }

    return buildDemoResponse<T>({ appointments: readLocalStorage(LOCAL_STORAGE_KEYS.appointments, DEMO_APPOINTMENTS) } as T);
  }

  if (lower.startsWith('/products')) {
    return buildDemoResponse<T>({ products: readLocalStorage(LOCAL_STORAGE_KEYS.products, DEMO_PRODUCTS) } as T);
  }

  if (lower.startsWith('/reviews')) {
    if (method === 'POST') {
      const body = typeof options.body === 'string' ? JSON.parse(options.body) : {};
      const reviews = readLocalStorage(LOCAL_STORAGE_KEYS.reviews, []) as any[];
      const nextReview = {
        id: `demo-review-${reviews.length + 1}`,
        ...body,
        createdAt: new Date().toISOString(),
      };
      writeLocalStorage(LOCAL_STORAGE_KEYS.reviews, [nextReview, ...reviews]);
      return buildDemoResponse<T>({ review: nextReview } as T);
    }

    return buildDemoResponse<T>({ reviews: readLocalStorage(LOCAL_STORAGE_KEYS.reviews, []) } as T);
  }

  if (lower.startsWith('/users')) {
    return buildDemoResponse<T>({ users: [] } as T);
  }

  if (lower.startsWith('/orders')) {
    return buildDemoResponse<T>({ order: { id: 'demo-order-1' } } as T);
  }

  return buildDemoResponse<T>({} as T);
}

// Helper function for API calls
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = typeof window !== 'undefined' ? window.localStorage.getItem('pb_token') : null;

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const responseText = await response.text();
    const data = responseText ? JSON.parse(responseText) : {};

    if (!response.ok) {
      throw new Error(data.error || 'API request failed');
    }

    setApiStatus('live');
    return data;
  } catch (error) {
    console.warn('API request failed, using local demo fallback:', error);
    setApiStatus('demo', 'Live backend unavailable. Showing local demo content.');
    return getLocalFallbackResponse<T>(endpoint, options);
  }
}

// Auth API
export const authApi = {
  login: async (email: string, password: string) => {
    return apiRequest<{ user: any; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  register: async (email: string, password: string, fullName: string, phone?: string) => {
    return apiRequest<{ user: any; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, fullName, phone }),
    });
  },

  getProfile: async () => {
    return apiRequest<{ user: any }>('/auth/me');
  },

  updateProfile: async (data: any) => {
    return apiRequest<{ user: any }>('/auth/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  changePassword: async (currentPassword: string, newPassword: string) => {
    return apiRequest('/auth/change-password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },
};

// Appointments API
export const appointmentsApi = {
  getAll: async (params?: { page?: number; limit?: number; status?: string; branchId?: string }) => {
    const queryString = new URLSearchParams(params as any).toString();
    return apiRequest<any>(`/appointments${queryString ? `?${queryString}` : ''}`);
  },

  getById: async (id: string) => {
    return apiRequest<any>(`/appointments/${id}`);
  },

  create: async (data: {
    branchId: string;
    serviceId: string;
    stylistId?: string;
    bookingDate: string;
    timeSlot: string;
    notes?: string;
    customerNotes?: string;
  }) => {
    return apiRequest<any>('/appointments', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateStatus: async (id: string, status: string) => {
    return apiRequest<any>(`/appointments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  cancel: async (id: string) => {
    return apiRequest<any>(`/appointments/${id}`, {
      method: 'DELETE',
    });
  },

  getAvailableSlots: async (branchId: string, date: string, stylistId?: string) => {
    const params = new URLSearchParams({ branchId, date });
    if (stylistId) params.append('stylistId', stylistId);
    return apiRequest<any>(`/appointments/available-slots?${params.toString()}`);
  },
};

// Services API
export const servicesApi = {
  getAll: async (params?: { category?: string; featured?: boolean; search?: string; page?: number; limit?: number }) => {
    const queryString = new URLSearchParams(params as any).toString();
    return apiRequest<any>(`/services${queryString ? `?${queryString}` : ''}`);
  },

  getBySlug: async (slug: string) => {
    return apiRequest<any>(`/services/${slug}`);
  },
};

// Products API
export const productsApi = {
  getAll: async (params?: { category?: string; featured?: boolean; inStock?: boolean; search?: string; page?: number; limit?: number }) => {
    const queryString = new URLSearchParams(params as any).toString();
    return apiRequest<any>(`/products${queryString ? `?${queryString}` : ''}`);
  },

  getBySlug: async (slug: string) => {
    return apiRequest<any>(`/products/${slug}`);
  },
};

// Dashboard API
export const dashboardApi = {
  getStats: async (period?: 'today' | 'week' | 'month') => {
    return apiRequest<any>(`/dashboard/stats${period ? `?period=${period}` : ''}`);
  },

  getStaffPerformance: async () => {
    return apiRequest<any>('/dashboard/staff-performance');
  },

  getRevenueTrends: async (days?: number) => {
    return apiRequest<any>(`/dashboard/revenue-trends${days ? `?days=${days}` : ''}`);
  },
};

// Users API
export const usersApi = {
  getAll: async (params?: { role?: string; page?: number; limit?: number; search?: string }) => {
    const queryString = new URLSearchParams(params as any).toString();
    return apiRequest<any>(`/users${queryString ? `?${queryString}` : ''}`);
  },

  getById: async (id: string) => {
    return apiRequest<any>(`/users/${id}`);
  },

  getNotifications: async (params?: { page?: number; limit?: number; unreadOnly?: boolean }) => {
    const queryString = new URLSearchParams(params as any).toString();
    return apiRequest<any>(`/users/notifications${queryString ? `?${queryString}` : ''}`);
  },

  markNotificationRead: async (id: string) => {
    return apiRequest<any>(`/users/notifications/${id}/read`, {
      method: 'PATCH',
    });
  },
};

// Reviews API
export const reviewsApi = {
  getAll: async (params?: { serviceId?: string; productId?: string; rating?: number; page?: number; limit?: number }) => {
    const queryString = new URLSearchParams(params as any).toString();
    return apiRequest<any>(`/reviews${queryString ? `?${queryString}` : ''}`);
  },

  create: async (data: {
    serviceId?: string;
    productId?: string;
    rating: number;
    title?: string;
    comment: string;
    images?: string[];
    guestName?: string;
    guestEmail?: string;
  }) => {
    return apiRequest<any>('/reviews', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

// Orders API
export const ordersApi = {
  getAll: async (params?: { page?: number; limit?: number; status?: string }) => {
    const queryString = new URLSearchParams(params as any).toString();
    return apiRequest<any>(`/orders${queryString ? `?${queryString}` : ''}`);
  },

  create: async (data: {
    items: { productId: string; quantity: number }[];
    shippingAddress?: string;
    city?: string;
    state?: string;
    pincode?: string;
    paymentMethod?: string;
  }) => {
    return apiRequest<any>('/orders', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

// Helper functions
export const setAuthToken = (token: string) => {
  localStorage.setItem('pb_token', token);
};

export const getAuthToken = () => {
  return localStorage.getItem('pb_token');
};

export const removeAuthToken = () => {
  localStorage.removeItem('pb_token');
};

export const isAuthenticated = () => {
  return !!getAuthToken();
};
