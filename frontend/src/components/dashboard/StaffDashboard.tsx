'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../auth/AuthProvider';
import { appointmentsApi, dashboardApi } from '../../lib/api';
import logoIcon from '../../assets/logo-icon.png';

type StaffTabId = 'schedule' | 'clients' | 'performance';

interface Appointment {
  id: string;
  customerName: string;
  customerPhone?: string;
  service: string;
  time: string;
  duration: string;
  status: 'upcoming' | 'in-progress' | 'completed' | 'other';
  rawStatus: string;
  notes?: string;
}

function toDisplayStatus(status: string): Appointment['status'] {
  if (status === 'PENDING' || status === 'CONFIRMED') return 'upcoming';
  if (status === 'IN_PROGRESS') return 'in-progress';
  if (status === 'COMPLETED') return 'completed';
  return 'other';
}

export default function StaffDashboard() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<StaffTabId>('schedule');

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadAppointments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // The backend already scopes this to the logged-in stylist/receptionist.
      const res = await appointmentsApi.getAll({ limit: 20 });
      const mapped: Appointment[] = (res.data?.appointments || []).map((a: any) => ({
        id: a.id,
        customerName: a.customer?.fullName || 'Unknown',
        customerPhone: a.customer?.phone,
        service: a.service?.name || '—',
        time: a.timeSlot,
        duration: a.service?.durationMins ? `${a.service.durationMins} min` : '—',
        status: toDisplayStatus(a.status),
        rawStatus: a.status,
        notes: a.customerNotes || a.notes,
      }));
      setAppointments(mapped);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load your schedule');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const handleStatusChange = async (id: string, newStatus: 'IN_PROGRESS' | 'COMPLETED') => {
    setActionError(null);
    try {
      await appointmentsApi.updateStatus(id, newStatus);
      await loadAppointments();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update appointment');
    }
  };

  const tabs = [
    { id: 'schedule' as StaffTabId, label: 'My Schedule', icon: '📅' },
    { id: 'clients' as StaffTabId, label: 'Client Notes', icon: '📝' },
    { id: 'performance' as StaffTabId, label: 'My Performance', icon: '📊' },
  ];

  return (
    <div className="min-h-screen bg-[#FFF8F5]">
      {/* Top Navigation */}
      <nav className="glass-nav sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden ring-1 ring-[#10B981]/40">
              <img src={logoIcon} alt="PB Enterprise" className="w-full h-full object-cover" />
            </div>
            <div>
              <h1 className="font-display text-lg text-[#3D312C]">Staff Dashboard</h1>
              <p className="font-body text-xs text-[#3D312C]/60">{user?.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2">
              <img src={user?.avatar || `https://ui-avatars.com/api/?background=10B981&color=fff&name=${encodeURIComponent(user?.fullName || '')}`} alt={user?.fullName} className="w-8 h-8 rounded-full" />
              <span className="font-body text-sm text-[#3D312C]">{user?.fullName}</span>
              <span className="px-2 py-1 bg-[#10B981]/20 text-[#10B981] text-xs rounded-full font-cta uppercase">{user?.role}</span>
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
                    ? 'bg-[#10B981] text-white shadow-md'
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
        <AnimatePresence mode="wait">
          {activeTab === 'schedule' && (
            <ScheduleTab
              key="schedule"
              appointments={appointments}
              isLoading={isLoading}
              error={error}
              actionError={actionError}
              onStatusChange={handleStatusChange}
            />
          )}
          {activeTab === 'clients' && <ClientNotesTab key="clients" />}
          {activeTab === 'performance' && <PerformanceTab key="performance" />}
        </AnimatePresence>
      </main>
    </div>
  );
}

// Schedule Tab Component
function ScheduleTab({
  appointments,
  isLoading,
  error,
  actionError,
  onStatusChange,
}: {
  appointments: Appointment[];
  isLoading: boolean;
  error: string | null;
  actionError: string | null;
  onStatusChange: (id: string, status: 'IN_PROGRESS' | 'COMPLETED') => void;
}) {
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      upcoming: 'bg-blue-100 text-blue-700 border-blue-300',
      'in-progress': 'bg-green-100 text-green-700 border-green-300',
      completed: 'bg-gray-100 text-gray-700 border-gray-300',
      other: 'bg-gray-100 text-gray-700 border-gray-300',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-10 h-10 border-4 border-[#10B981] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          Couldn't load your schedule: {error}
        </div>
      )}
      {actionError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          {actionError}
        </div>
      )}

      {/* Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="luxury-card bg-white p-6">
          <p className="font-body text-xs uppercase tracking-wider text-[#3D312C]/60">Appointments</p>
          <p className="font-display text-3xl text-[#3D312C] mt-2">{appointments.length}</p>
        </div>
        <div className="luxury-card bg-white p-6">
          <p className="font-body text-xs uppercase tracking-wider text-[#3D312C]/60">Completed</p>
          <p className="font-display text-3xl text-[#10B981] mt-2">
            {appointments.filter(a => a.status === 'completed').length}
          </p>
        </div>
        <div className="luxury-card bg-white p-6">
          <p className="font-body text-xs uppercase tracking-wider text-[#3D312C]/60">Upcoming</p>
          <p className="font-display text-3xl text-[#3B82F6] mt-2">
            {appointments.filter(a => a.status === 'upcoming').length}
          </p>
        </div>
      </div>

      {/* Appointment Timeline */}
      <div className="luxury-card bg-white p-6">
        <h3 className="font-display text-xl text-[#3D312C] mb-6">Your Schedule</h3>

        {appointments.length === 0 ? (
          <p className="font-body text-sm text-[#3D312C]/50">No appointments assigned.</p>
        ) : (
          <div className="space-y-4">
            {appointments.map((appointment, index) => (
              <motion.div
                key={appointment.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => setSelectedAppointment(appointment)}
                className={`p-4 rounded-xl border-2 cursor-pointer transition-all duration-300 ${
                  selectedAppointment?.id === appointment.id
                    ? 'border-[#10B981] bg-[#10B981]/5'
                    : 'border-[#E8DCCF]/30 hover:border-[#10B981]/50 hover:bg-[#FFF8F5]'
                }`}
              >
                <div className="flex flex-wrap items-center gap-4">
                  {/* Time */}
                  <div className="w-20 text-center">
                    <p className="font-display text-lg text-[#3D312C]">{appointment.time}</p>
                    <p className="font-body text-xs text-[#3D312C]/60">{appointment.duration}</p>
                  </div>

                  {/* Status Indicator */}
                  <div className={`w-3 h-3 rounded-full ${
                    appointment.status === 'in-progress' ? 'bg-green-500 animate-pulse' :
                    appointment.status === 'upcoming' ? 'bg-blue-500' : 'bg-gray-400'
                  }`} />

                  {/* Details */}
                  <div className="flex-1 min-w-[150px]">
                    <h4 className="font-display text-base text-[#3D312C]">{appointment.customerName}</h4>
                    <p className="font-body text-sm text-[#3D312C]/60">{appointment.service}</p>
                    {appointment.notes && (
                      <p className="font-body text-xs text-[#3D312C]/50 mt-1 line-clamp-1">
                        📝 {appointment.notes}
                      </p>
                    )}
                  </div>

                  {/* Status Badge */}
                  <span className={`px-3 py-1 rounded-full text-[10px] font-cta uppercase border ${getStatusColor(appointment.status)}`}>
                    {appointment.rawStatus}
                  </span>

                  {/* Actions */}
                  <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                    {appointment.status === 'upcoming' && (
                      <button
                        onClick={() => onStatusChange(appointment.id, 'IN_PROGRESS')}
                        className="px-3 py-1.5 bg-[#10B981] text-white text-xs font-cta uppercase rounded-lg hover:bg-[#10B981]/80 transition-colors"
                      >
                        Start
                      </button>
                    )}
                    {appointment.status === 'in-progress' && (
                      <button
                        onClick={() => onStatusChange(appointment.id, 'COMPLETED')}
                        className="px-3 py-1.5 bg-[#3D312C] text-white text-xs font-cta uppercase rounded-lg hover:bg-[#3D312C]/80 transition-colors"
                      >
                        Complete
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Selected Appointment Details Modal */}
      {selectedAppointment && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedAppointment(null)}
        >
          <motion.div
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="luxury-card bg-white p-6 max-w-md w-full"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-xl text-[#3D312C]">Appointment Details</h3>
              <button onClick={() => setSelectedAppointment(null)} className="text-[#3D312C]/50 hover:text-[#3D312C]">✕</button>
            </div>

            <div className="space-y-3">
              <div>
                <p className="font-body text-xs uppercase tracking-wider text-[#3D312C]/60">Customer</p>
                <p className="font-display text-lg text-[#3D312C]">{selectedAppointment.customerName}</p>
                {selectedAppointment.customerPhone && (
                  <p className="font-body text-sm text-[#3D312C]/60">{selectedAppointment.customerPhone}</p>
                )}
              </div>
              <div>
                <p className="font-body text-xs uppercase tracking-wider text-[#3D312C]/60">Service</p>
                <p className="font-display text-lg text-[#3D312C]">{selectedAppointment.service}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="font-body text-xs uppercase tracking-wider text-[#3D312C]/60">Time</p>
                  <p className="font-display text-base text-[#3D312C]">{selectedAppointment.time}</p>
                </div>
                <div>
                  <p className="font-body text-xs uppercase tracking-wider text-[#3D312C]/60">Duration</p>
                  <p className="font-display text-base text-[#3D312C]">{selectedAppointment.duration}</p>
                </div>
              </div>
              {selectedAppointment.notes && (
                <div>
                  <p className="font-body text-xs uppercase tracking-wider text-[#3D312C]/60">Notes</p>
                  <p className="font-body text-sm text-[#3D312C] bg-[#FFF8F5] p-3 rounded-lg">{selectedAppointment.notes}</p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </motion.div>
  );
}

// Client Notes Tab — no backend model exists for this yet, so it's shown as
// a clearly-labeled sample of what the feature could look like.
function ClientNotesTab() {
  const sampleClients = [
    {
      id: 'C001',
      clientName: 'Priya Sharma',
      lastVisit: '2026-06-10',
      preferences: ['Layered cut', 'Warm brown color'],
      allergies: ['None'],
      notes: 'Regular client, prefers morning appointments.',
    },
    {
      id: 'C002',
      clientName: 'Meera Patel',
      lastVisit: '2026-06-08',
      preferences: ['Organic products', 'Gentle facial'],
      allergies: ['Parabens'],
      notes: 'Very sensitive skin. Always patch test new products.',
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="luxury-card bg-amber-50 border border-amber-200 p-4">
        <p className="font-body text-sm text-amber-800">
          This tab shows sample data. Client notes aren't stored in the backend yet — add a
          <code className="mx-1 px-1.5 py-0.5 bg-amber-100 rounded">ClientNote</code>
          model and API route to make this real.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {sampleClients.map((client) => (
          <div key={client.id} className="luxury-card bg-white p-6">
            <h4 className="font-display text-lg text-[#3D312C]">{client.clientName}</h4>
            <p className="font-body text-xs text-[#3D312C]/60 mb-3">Last visit: {client.lastVisit}</p>
            <div className="flex flex-wrap gap-1 mb-2">
              {client.preferences.map((pref, i) => (
                <span key={i} className="px-2 py-1 bg-[#10B981]/10 text-[#10B981] text-[9px] rounded-full">
                  {pref}
                </span>
              ))}
            </div>
            {client.allergies[0] !== 'None' && (
              <p className="font-body text-xs text-red-500">⚠️ {client.allergies.join(', ')}</p>
            )}
            <p className="font-body text-sm text-[#3D312C]/70 mt-3">{client.notes}</p>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

// Performance Tab Component — wired to the real per-staff stats endpoint
function PerformanceTab() {
  const [stats, setStats] = useState<{
    totalAppointments: number;
    completedToday: number;
    averageRating: number;
    totalRevenue: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    dashboardApi
      .getStats('month')
      .then((res) => {
        const personal = res.data?.personal;
        if (personal) {
          setStats({
            totalAppointments: personal.totalAppointments,
            completedToday: personal.completedToday,
            averageRating: personal.averageRating,
            totalRevenue: personal.totalRevenue,
          });
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load stats'))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-10 h-10 border-4 border-[#10B981] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          Couldn't load performance stats: {error}
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Appts This Month" value={stats?.totalAppointments ?? '—'} icon="📅" />
        <StatCard title="Completed Today" value={stats?.completedToday ?? '—'} icon="✅" />
        <StatCard title="Rating" value={stats?.averageRating ? stats.averageRating.toFixed(1) : '—'} icon="⭐" />
        <StatCard title="Revenue" value={stats ? `₹${(stats.totalRevenue / 1000).toFixed(1)}K` : '—'} icon="💰" />
      </div>

      <div className="luxury-card bg-amber-50 border border-amber-200 p-4">
        <p className="font-body text-sm text-amber-800">
          Client reviews below are sample data — wire this section to
          <code className="mx-1 px-1.5 py-0.5 bg-amber-100 rounded">GET /api/reviews?stylistId=...</code>
          once that filter is added to the reviews route.
        </p>
      </div>

      <div className="luxury-card bg-white p-6">
        <h3 className="font-display text-xl text-[#3D312C] mb-4">Recent Client Reviews (sample)</h3>
        <div className="space-y-4">
          {[
            { client: 'Priya S.', rating: 5, comment: 'Amazing service! Loved the haircut.', date: '2 days ago' },
            { client: 'Meera P.', rating: 5, comment: 'Very professional and gentle. Will come again!', date: '5 days ago' },
          ].map((review, i) => (
            <div key={i} className="p-4 bg-[#FFF8F5] rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm text-[#3D312C]">{review.client}</span>
                  <div className="flex">
                    {[...Array(5)].map((_, j) => (
                      <span key={j} className={j < review.rating ? 'text-[#C9A66B]' : 'text-[#E8DCCF]'}>★</span>
                    ))}
                  </div>
                </div>
                <span className="font-body text-xs text-[#3D312C]/50">{review.date}</span>
              </div>
              <p className="font-body text-sm text-[#3D312C]">{review.comment}</p>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// Stat Card Component
function StatCard({ title, value, icon }: any) {
  return (
    <div className="luxury-card bg-white p-4 text-center">
      <span className="text-2xl">{icon}</span>
      <p className="font-display text-2xl text-[#3D312C] mt-2">{value}</p>
      <p className="font-body text-[10px] uppercase tracking-wider text-[#3D312C]/60">{title}</p>
    </div>
  );
}
