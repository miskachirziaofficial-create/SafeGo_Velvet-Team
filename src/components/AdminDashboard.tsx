import React, { useState } from 'react';
import {
  Shield,
  Users,
  Car,
  AlertTriangle,
  Award,
  CheckCircle,
  FileText,
  User as UserIcon,
  Search,
  Lock,
  ChevronRight,
  TrendingUp,
  MapPin,
  Clock,
  Skull,
  Activity,
  History,
  Star,
  CornerDownRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { User, HistoricalRide, Complaint } from '../types';

interface AdminDashboardProps {
  currentUser: User;
  usersList: User[];
  onUpdateUsers: (users: User[]) => void;
  historicalRides: HistoricalRide[];
  complaints: Complaint[];
  onUpdateComplaints: (complaints: Complaint[]) => void;
  onLogout: () => void;
}

// Mock analytical data for charts
const HOURLY_PEAK_DATA = [
  { hour: '00-04', order: 120 },
  { hour: '04-08', order: 380 },
  { hour: '08-12', order: 950 },
  { hour: '12-16', order: 720 },
  { hour: '16-20', order: 1240 }, // Peak after office hours
  { hour: '20-24', order: 510 },
];

const WEEKLY_TREND_DATA = [
  { day: 'Sen', trips: 154 },
  { day: 'Sel', trips: 182 },
  { day: 'Rab', trips: 190 },
  { day: 'Kam', trips: 175 },
  { day: 'Jum', trips: 220 },
  { day: 'Sab', trips: 290 },
  { day: 'Ahd', trips: 240 },
];

const VEHICLE_DISTRIBUTION_DATA = [
  { name: 'Motor', value: 380, color: '#6B4BB5' },
  { name: 'Mobil', value: 120, color: '#E8B84B' },
];

const SAFETY_SCORE_HISTOGRAM = [
  { score: '1.0 - 2.0', count: 1 },
  { score: '2.1 - 3.0', count: 2 },
  { score: '3.1 - 4.0', count: 12 },
  { score: '4.1 - 4.5', count: 24 },
  { score: '4.6 - 5.0', count: 56 },
];

const TOP_ORDER_ZONES = [
  { zone: 'Sudirman-CBD', count: 480 },
  { zone: 'Kuningan', count: 350 },
  { zone: 'Menteng', count: 290 },
  { zone: 'Jakarta Barat', count: 210 },
  { zone: 'Gambir', count: 180 },
];

const MONTHLY_COMPLAINT_TRENDS = [
  { month: 'Jan', count: 18 },
  { month: 'Feb', count: 15 },
  { month: 'Mar', count: 12 },
  { month: 'Apr', count: 9 },
  { month: 'Mei', count: 6 }, // Incidents declining due to SafeGo features
  { month: 'Jun', count: 4 },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  currentUser,
  usersList,
  onUpdateUsers,
  historicalRides,
  complaints,
  onUpdateComplaints,
  onLogout
}) => {
  // Authentication states
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [accessCode, setAccessCode] = useState<string>('');
  const [otpCode, setOtpCode] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');

  // Active Admin View tab: 'overview' | 'drivers' | 'complaints' | 'evaluation' | 'blacklist'
  const [activeTab, setActiveTab] = useState<'overview' | 'drivers' | 'complaints' | 'evaluation' | 'blacklist'>('overview');

  // Search filter
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Selected driver profile detail in modal/drawer
  const [selectedDriver, setSelectedDriver] = useState<User | null>(null);
  const [perfNotes, setPerfNotes] = useState<string>('');

  // Follow-up actions for complaint handling
  const [investigatingComplaintId, setInvestigatingComplaintId] = useState<string | null>(null);
  const [complaintResolutionText, setComplaintResolutionText] = useState<string>('');

  // Handle Admin Authorization bypass
  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (accessCode === 'SGADMIN2026' && otpCode === '123456') {
      setIsAdminAuthenticated(true);
      setAuthError('');
    } else {
      setAuthError('Kode Akses Admin atau OTP 2FA salah! (Simulasi: Gunakan SGADMIN2026 & 123456)');
    }
  };

  // Metrics calculation
  const totalDrivers = usersList.filter(u => u.role === 'driver').length;
  const totalPassengers = usersList.filter(u => u.role === 'penumpang').length;
  const totalRides = historicalRides.length;

  const driversWithDetails = usersList.filter(u => u.role === 'driver' && u.driverDetails);
  const averageSafetyScore = driversWithDetails.reduce((sum, d) => sum + (d.driverDetails?.safetyScore || 5.0), 0) / (driversWithDetails.length || 1);
  const lowSafetyScoreDriversCount = driversWithDetails.filter(d => (d.driverDetails?.safetyScore || 5.0) < 3.0).length;
  const lowSafetyScorePercentage = Math.round((lowSafetyScoreDriversCount / (driversWithDetails.length || 1)) * 100);

  // Write and update Performance Notes for a driver
  const handleSavePerformanceNotes = (driverId: string) => {
    const updated = usersList.map(u => {
      if (u.id === driverId && u.driverDetails) {
        return {
          ...u,
          driverDetails: {
            ...u.driverDetails,
            performanceNotes: perfNotes
          }
        };
      }
      return u;
    });
    onUpdateUsers(updated);
    
    // update current selected
    const refreshed = updated.find(u => u.id === driverId);
    if (refreshed) setSelectedDriver(refreshed);
    
    alert('Catatan performa internal mitra pengemudi berhasil disimpan!');
  };

  // Ban or Freeze actions for safety violations
  const handleIssueSanction = (driverId: string, type: 'warning' | 'freeze' | 'blacklist') => {
    const updated = usersList.map(u => {
      if (u.id === driverId) {
        if (type === 'blacklist') {
          return { ...u, status: 'blacklisted' as const, blacklistReason: 'Pelanggaran berat terkait laporan keselamatan fisik/seksual penumpang.' };
        } else if (type === 'freeze') {
          const expiryDate = new Date();
          expiryDate.setMonth(expiryDate.getMonth() + 3); // 3 months freeze
          return { 
            ...u, 
            status: 'suspended' as const, 
            suspendedUntil: expiryDate.toISOString(),
            blacklistReason: 'Pembekuan 3 bulan akibat rata-rata Safety Score di bawah batas minimum (< 3) dalam evaluasi berkala.'
          };
        }
      }
      return u;
    });

    onUpdateUsers(updated);
    const refreshed = updated.find(u => u.id === driverId);
    if (refreshed) setSelectedDriver(refreshed);

    alert(`Tindakan sanksi (${type.toUpperCase()}) berhasil diterapkan ke mitra pengemudi.`);
  };

  // Re-activate or Unfreeze account
  const handleReactivateAccount = (userId: string) => {
    const updated = usersList.map(u => {
      if (u.id === userId) {
        return { ...u, status: 'active' as const, suspendedUntil: undefined, blacklistReason: undefined };
      }
      return u;
    });
    onUpdateUsers(updated);
    alert('Status akun berhasil diaktifkan kembali. Mitra pengemudi kini dapat beroperasi.');
  };

  // Resolve complaint
  const handleResolveComplaint = (complaintId: string) => {
    if (!complaintResolutionText.trim()) return;

    const updated = complaints.map(c => {
      if (c.id === complaintId) {
        return {
          ...c,
          status: 'solved' as const,
          actionTaken: complaintResolutionText
        };
      }
      return c;
    });

    onUpdateComplaints(updated);
    setInvestigatingComplaintId(null);
    setComplaintResolutionText('');
    alert('Laporan komplain resmi berhasil ditindaklanjuti dan ditutup.');
  };

  const handleStartInvestigate = (complaintId: string) => {
    const updated = complaints.map(c => {
      if (c.id === complaintId) {
        return { ...c, status: 'investigating' as const };
      }
      return c;
    });
    onUpdateComplaints(updated);
    setInvestigatingComplaintId(complaintId);
  };

  // FILTERED DRIVER LISTS FOR THE DRIVERS TAB
  const filteredDrivers = usersList.filter(u => {
    const isDriver = u.role === 'driver';
    const matchesSearch = u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          u.driverDetails?.vehiclePlate.toLowerCase().includes(searchTerm.toLowerCase());
    return isDriver && matchesSearch;
  });

  // SCREEN 1: AUTHENTICATION LOCK
  if (!isAdminAuthenticated) {
    return (
      <div className="min-h-screen bg-[#FAFAFC] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full border border-slate-100 shadow-2xl space-y-6">
          <div className="text-center">
            <div className="w-14 h-14 bg-[#1A1245] text-amber-400 fill-amber-400 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-md">
              <Lock className="w-7 h-7" />
            </div>
            <h1 className="font-display font-bold text-[#1A1245] text-2xl">Portal Admin SafeGo</h1>
            <p className="text-xs text-slate-400 mt-1">Otorisasi Ganda (2FA) diwajibkan untuk mengakses basis data</p>
          </div>

          {authError && (
            <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-rose-700 text-xs text-center font-medium animate-shake">
              {authError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Kode Akses Khusus Admin</label>
              <input
                type="password"
                required
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                placeholder="SGADMIN2026"
                className="w-full bg-[#F3F2F8] border border-transparent focus:border-[#6B4BB5] rounded-xl p-3 text-sm font-mono text-center focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Simulasi Kode OTP 2FA</label>
              <input
                type="text"
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="123456"
                maxLength={6}
                className="w-full bg-[#F3F2F8] border border-transparent focus:border-[#6B4BB5] rounded-xl p-3 text-sm font-mono text-center tracking-widest focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#1A1245] hover:bg-[#6B4BB5] text-white font-display font-bold py-3.5 rounded-xl transition-all shadow-lg"
            >
              Masuk Dashboard Admin
            </button>
          </form>

          <div className="p-3 bg-indigo-50 text-indigo-950 text-[10px] rounded-xl text-center leading-relaxed">
            💡 <span className="font-bold">Informasi Demo</span>: Untuk verifikasi akses login admin, masukkan Kode Akses: <span className="font-mono font-bold">SGADMIN2026</span> dan OTP: <span className="font-mono font-bold">123456</span>.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFC] text-slate-800 font-sans">
      
      {/* HEADER NAVIGATION */}
      <header className="sticky top-0 z-40 bg-[#1A1245] text-white py-4.5 px-6 shadow-md flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-[#6B4BB5] p-2 rounded-xl flex items-center justify-center border border-indigo-500/20">
            <Shield className="w-6 h-6 text-amber-400 fill-amber-400 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display font-bold text-lg tracking-tight leading-none">SafeGo Admin</h1>
              <span className="text-[8px] bg-red-600 text-white px-2 py-0.5 rounded-full uppercase tracking-widest font-bold">Secure Zone</span>
            </div>
            <p className="text-[10px] text-indigo-200 mt-1">Supervisory Board & Safety Complaint Center</p>
          </div>
        </div>

        {/* Tab Controls */}
        <nav className="flex items-center bg-[#2B1E5C] p-1.5 rounded-2xl border border-indigo-500/10 text-xs">
          {[
            { id: 'overview', label: 'Ringkasan' },
            { id: 'drivers', label: 'Mitra Driver' },
            { id: 'complaints', label: 'Laporan Komplain' },
            { id: 'evaluation', label: 'Evaluasi 6 Bulan' },
            { id: 'blacklist', label: 'Blacklist Ledger' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl font-bold transition-all ${
                activeTab === tab.id
                  ? 'bg-[#1A1245] text-white shadow-sm'
                  : 'text-indigo-200 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <button 
          onClick={onLogout}
          className="text-xs bg-red-600/90 hover:bg-red-700 text-white px-3.5 py-1.5 rounded-full font-bold transition-colors"
        >
          Keluar Admin
        </button>
      </header>

      {/* ADMIN BODY PANELS */}
      <main className="max-w-6xl mx-auto px-4 pt-6 space-y-6 pb-20">

        {/* TAB 1: OVERVIEW & ANALYTICS CHARTS */}
        {activeTab === 'overview' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            
            {/* Quick KPIs Grid */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              
              <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between">
                <Users className="w-5 h-5 text-[#6B4BB5] mb-2" />
                <div>
                  <span className="text-xs text-slate-400 font-semibold block">Total Driver</span>
                  <p className="text-2xl font-display font-extrabold text-[#1A1245] mt-1">{totalDrivers}</p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between">
                <UserIcon className="w-5 h-5 text-indigo-500 mb-2" />
                <div>
                  <span className="text-xs text-slate-400 font-semibold block">Total Penumpang</span>
                  <p className="text-2xl font-display font-extrabold text-[#1A1245] mt-1">{totalPassengers}</p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between">
                <Car className="w-5 h-5 text-indigo-500 mb-2" />
                <div>
                  <span className="text-xs text-slate-400 font-semibold block">Total Perjalanan</span>
                  <p className="text-2xl font-display font-extrabold text-[#1A1245] mt-1">{totalRides}</p>
                </div>
              </div>

              {/* AVG SAFETY SCORE BOARD */}
              <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between relative overflow-hidden">
                <Shield className="w-5 h-5 text-[#E8B84B] fill-[#E8B84B] mb-2" />
                <div>
                  <span className="text-xs text-slate-400 font-semibold block">Rerata Safety Score</span>
                  <p className="text-2xl font-display font-extrabold text-amber-700 mt-1">{averageSafetyScore.toFixed(1)}/5.0</p>
                </div>
              </div>

              {/* LOW SAFETY SCORE NOTIFIER */}
              <div className={`p-5 rounded-3xl border shadow-sm flex flex-col justify-between ${
                lowSafetyScoreDriversCount > 0 
                  ? 'bg-rose-50 border-rose-100 text-rose-950' 
                  : 'bg-white border-slate-100'
              }`}>
                <AlertTriangle className={`w-5 h-5 ${lowSafetyScoreDriversCount > 0 ? 'text-rose-600' : 'text-slate-400'} mb-2`} />
                <div>
                  <span className="text-xs text-slate-400 font-semibold block">Driver Hazard Score &lt; 3</span>
                  <p className={`text-2xl font-display font-extrabold mt-1 ${lowSafetyScoreDriversCount > 0 ? 'text-rose-600' : 'text-slate-500'}`}>
                    {lowSafetyScoreDriversCount} ({lowSafetyScorePercentage}%)
                  </p>
                </div>
              </div>

            </div>

            {/* HIGH FIDELITY CHARTS DASHBOARD GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Chart 1: Peak Hours */}
              <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                  <h4 className="text-xs font-bold text-[#1A1245] uppercase tracking-wider flex items-center gap-1">
                    <Clock className="w-4 h-4 text-[#6B4BB5]" />
                    Grafik Jam dengan Jumlah Order Tertinggi
                  </h4>
                  <span className="text-[10px] text-slate-400 font-medium">Beban Lalu Lintas Harian</span>
                </div>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={HOURLY_PEAK_DATA}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F0F6" />
                      <XAxis dataKey="hour" stroke="#94A3B8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="order" fill="#1A1245" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 2: Weekly Trends */}
              <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                  <h4 className="text-xs font-bold text-[#1A1245] uppercase tracking-wider flex items-center gap-1">
                    <TrendingUp className="w-4 h-4 text-[#6B4BB5]" />
                    Tren Jumlah Perjalanan Harian
                  </h4>
                  <span className="text-[10px] text-slate-400 font-medium">Volume Mingguan</span>
                </div>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={WEEKLY_TREND_DATA}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F0F6" />
                      <XAxis dataKey="day" stroke="#94A3B8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} />
                      <Tooltip />
                      <Line type="monotone" dataKey="trips" stroke="#6B4BB5" strokeWidth={3} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 3: Mode Distribution (Pie) */}
              <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                  <h4 className="text-xs font-bold text-[#1A1245] uppercase tracking-wider flex items-center gap-1">
                    <Car className="w-4 h-4 text-[#6B4BB5]" />
                    Distribusi Moda Transportasi (Motor vs Mobil)
                  </h4>
                  <span className="text-[10px] text-slate-400 font-medium">Preferensi Penggunaan</span>
                </div>
                <div className="h-56 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={VEHICLE_DISTRIBUTION_DATA}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {VEHICLE_DISTRIBUTION_DATA.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend verticalAlign="bottom" height={36} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 4: Safety Score Histogram */}
              <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                  <h4 className="text-xs font-bold text-[#1A1245] uppercase tracking-wider flex items-center gap-1">
                    <Shield className="w-4 h-4 text-amber-500" />
                    Distribusi Safety Score Pengemudi (Histogram)
                  </h4>
                  <span className="text-[10px] text-slate-400 font-medium">Pemeriksaan Keselamatan Berjenjang</span>
                </div>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={SAFETY_SCORE_HISTOGRAM}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F0F6" />
                      <XAxis dataKey="score" stroke="#94A3B8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#E8B84B" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 5: Top Order Zones */}
              <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                  <h4 className="text-xs font-bold text-[#1A1245] uppercase tracking-wider flex items-center gap-1">
                    <MapPin className="w-4 h-4 text-[#6B4BB5]" />
                    Area/Zona dengan Volume Pemesanan Terbanyak
                  </h4>
                  <span className="text-[10px] text-slate-400 font-medium">Konsentrasi Demografis</span>
                </div>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={TOP_ORDER_ZONES} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F1F0F6" />
                      <XAxis type="number" stroke="#94A3B8" fontSize={10} />
                      <YAxis dataKey="zone" type="category" stroke="#94A3B8" fontSize={10} width={80} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#6B4BB5" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 6: Incidents declining monthly (Line) */}
              <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                  <h4 className="text-xs font-bold text-[#1A1245] uppercase tracking-wider flex items-center gap-1">
                    <AlertTriangle className="w-4 h-4 text-rose-500" />
                    Tren Jumlah Komplain Keamanan Bulanan
                  </h4>
                  <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-2 rounded-full">Menurun -77% ✓</span>
                </div>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={MONTHLY_COMPLAINT_TRENDS}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F0F6" />
                      <XAxis dataKey="month" stroke="#94A3B8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} />
                      <Tooltip />
                      <Line type="monotone" dataKey="count" stroke="#EF4444" strokeWidth={3} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* TAB 2: MITRA DRIVER REGISTER & NOTE WRITING */}
        {activeTab === 'drivers' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            
            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div>
                  <h3 className="font-display font-bold text-[#1A1245] text-lg">Basis Data Mitra Driver SafeGo</h3>
                  <p className="text-xs text-slate-500">Kelola catatan performa internal, verifikasi dokumen, dan terapkan sanksi tegas jika diperlukan.</p>
                </div>

                <div className="relative w-full md:w-64">
                  <Search className="absolute left-3 top-3 w-4.5 h-4.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Cari Nama Driver / Plat..."
                    className="w-full bg-[#F3F2F8] border border-transparent focus:border-[#6B4BB5] rounded-xl pl-9 pr-4 py-2.5 text-xs font-semibold focus:outline-none"
                  />
                </div>
              </div>

              {/* Drivers Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredDrivers.map((driver) => {
                  const hasCriticalScore = (driver.driverDetails?.safetyScore || 5) < 3.0;
                  return (
                    <div 
                      key={driver.id} 
                      onClick={() => {
                        setSelectedDriver(driver);
                        setPerfNotes(driver.driverDetails?.performanceNotes || '');
                      }}
                      className={`p-5 rounded-3xl border shadow-sm hover:scale-[1.01] hover:shadow-md cursor-pointer transition-all flex items-start gap-4 ${
                        hasCriticalScore 
                          ? 'border-red-200 bg-red-50/25' 
                          : driver.status !== 'active'
                          ? 'border-slate-200 bg-slate-50 opacity-60'
                          : 'border-slate-100 bg-white'
                      }`}
                    >
                      <img 
                        src={driver.avatarUrl} 
                        alt={driver.name} 
                        className="w-12 h-12 rounded-full object-cover border border-slate-200"
                      />
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-display font-bold text-sm text-[#1A1245] truncate">{driver.name}</h4>
                          <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            driver.status === 'active' 
                              ? 'bg-emerald-50 text-emerald-700' 
                              : driver.status === 'suspended'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}>
                            {driver.status}
                          </span>
                        </div>

                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                          {driver.driverDetails?.vehicleModel} • {driver.driverDetails?.vehiclePlate}
                        </p>

                        <div className="flex items-center gap-4 mt-2.5">
                          <span className="flex items-center gap-0.5 text-[10px] font-bold text-amber-600">
                            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                            {driver.driverDetails?.rating.toFixed(1)} Rating
                          </span>

                          <span className={`flex items-center gap-0.5 text-[10px] font-bold ${
                            hasCriticalScore ? 'text-red-600 bg-red-50 px-1.5 py-0.5 rounded' : 'text-amber-700'
                          }`}>
                            <Shield className={`w-3.5 h-3.5 fill-[#E8B84B] text-[#E8B84B]`} />
                            Score: {driver.driverDetails?.safetyScore.toFixed(1)}
                          </span>
                        </div>
                      </div>

                      <ChevronRight className="w-5 h-5 text-slate-300 self-center shrink-0" />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* EXPANDED PROFILE INTERACTIVE DETAIL */}
            {selectedDriver && selectedDriver.driverDetails && (
              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-6 animate-in slide-in-from-bottom duration-300">
                
                {/* Driver basic card */}
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <img src={selectedDriver.avatarUrl} className="w-16 h-16 rounded-full object-cover border-2 border-[#6B4BB5]/10" />
                    <div>
                      <h4 className="font-display font-bold text-[#1A1245] text-base leading-snug">{selectedDriver.name}</h4>
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">{selectedDriver.driverDetails.vehicleType} • {selectedDriver.driverDetails.verificationStatus}</p>
                      <p className="text-[10px] text-slate-500 mt-1">Status Akun: <span className="font-bold">{selectedDriver.status.toUpperCase()}</span></p>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50 p-4 rounded-2xl">
                    <p>📧 Email: <span className="font-medium text-slate-900">{selectedDriver.email}</span></p>
                    <p>📞 No. HP: <span className="font-medium text-slate-900">{selectedDriver.phone}</span></p>
                    <p>📅 Gabung: <span className="font-medium text-slate-900">{selectedDriver.createdAt.split('T')[0]}</span></p>
                    <p>🚗 Model: <span className="font-medium text-slate-900">{selectedDriver.driverDetails.vehicleModel}</span></p>
                    <p>🔢 Plat: <span className="font-mono font-bold text-indigo-700">{selectedDriver.driverDetails.vehiclePlate}</span></p>
                  </div>
                </div>

                {/* Performance Notes writing area */}
                <div className="space-y-3">
                  <label className="block text-xs font-bold text-slate-500 uppercase flex items-center gap-1">
                    <FileText className="w-4 h-4 text-[#5B3FA0]" />
                    Catatan Performa Mitra (Internal Admin)
                  </label>
                  <p className="text-[10px] text-slate-400">
                    Gunakan ruang ini untuk menyimpan riwayat audit, kendala layanan, atau teguran lisan yang tidak terdokumentasi di laporan komplain.
                  </p>
                  <textarea
                    value={perfNotes}
                    onChange={(e) => setPerfNotes(e.target.value)}
                    placeholder="Tuliskan catatan internal..."
                    rows={4}
                    className="w-full bg-[#F3F2F8] border border-transparent focus:border-[#6B4BB5] rounded-2xl p-3 text-xs focus:outline-none font-sans"
                  />
                  <button
                    onClick={() => handleSavePerformanceNotes(selectedDriver.id)}
                    className="bg-[#1A1245] hover:bg-[#6B4BB5] text-white font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-sm"
                  >
                    Simpan Catatan Internal
                  </button>
                </div>

                {/* Sanksi & Blacklist Actions */}
                <div className="space-y-3.5 bg-rose-50/50 p-5 rounded-3xl border border-rose-100">
                  <h4 className="text-xs font-bold text-rose-950 uppercase tracking-wide flex items-center gap-1">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    Penegakan Sanksi Disiplin
                  </h4>
                  <p className="text-[10px] text-rose-800">
                    Tindakan penalti langsung untuk melindungi keselamatan demografis rentan SafeGo.
                  </p>

                  <div className="space-y-2 pt-1">
                    {selectedDriver.status === 'active' ? (
                      <>
                        <button
                          onClick={() => handleIssueSanction(selectedDriver.id, 'freeze')}
                          className="w-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold py-2.5 rounded-xl transition-all shadow-sm"
                        >
                          Bekukan Akun (3 Bulan)
                        </button>
                        <button
                          onClick={() => handleIssueSanction(selectedDriver.id, 'blacklist')}
                          className="w-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold py-2.5 rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5"
                        >
                          <Skull className="w-3.5 h-3.5" />
                          Blacklist Permanen (Gugur Hak Mitra)
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => handleReactivateAccount(selectedDriver.id)}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5 rounded-xl transition-all shadow-sm"
                      >
                        Pulihkan / Aktifkan Akun Kembali
                      </button>
                    )}
                  </div>
                  {selectedDriver.blacklistReason && (
                    <div className="p-2.5 bg-rose-50 rounded-xl border border-rose-100 text-[9px] text-rose-700 leading-snug">
                      <span className="font-bold">Alasan Sanksi:</span> {selectedDriver.blacklistReason}
                    </div>
                  )}
                </div>

              </div>
            )}

          </div>
        )}

        {/* TAB 3: SAFETY COMPLAINTS HANDLING */}
        {activeTab === 'complaints' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-6 animate-in fade-in duration-200">
            <div>
              <h3 className="font-display font-bold text-[#1A1245] text-lg">Pusat Investigasi Laporan Komplain</h3>
              <p className="text-xs text-slate-500">Tinjau laporan terkait pelecehan, pelanggaran lalu lintas parah, atau sengketa tarif.</p>
            </div>

            <div className="space-y-4">
              {complaints.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs">
                  Tidak ada laporan masuk yang tertunda. Kinerja sistem berjalan aman!
                </div>
              ) : (
                complaints.map((comp) => {
                  const isHighPriority = comp.type === 'Keamanan / Pelecehan';
                  return (
                    <div 
                      key={comp.id} 
                      className={`border rounded-3xl p-5 shadow-sm space-y-4 ${
                        comp.status === 'pending' 
                          ? 'border-rose-200 bg-rose-50/10' 
                          : comp.status === 'investigating'
                          ? 'border-amber-200 bg-amber-50/10'
                          : 'border-slate-100 bg-slate-50/50'
                      }`}
                    >
                      {/* Top banner info */}
                      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            isHighPriority ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {comp.type} (Prioritas: {isHighPriority ? 'Tinggi' : 'Normal'})
                          </span>
                          
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            comp.status === 'pending' 
                              ? 'bg-red-50 text-red-700 border border-red-200' 
                              : comp.status === 'investigating'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}>
                            {comp.status}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">{comp.date.replace('T', ' ').substring(0, 19)}</span>
                      </div>

                      {/* Kronologi */}
                      <div className="space-y-1.5 text-xs text-slate-700">
                        <p>👤 Pelapor: <span className="font-semibold text-[#1A1245]">{comp.reporterName} ({comp.reporterRole})</span></p>
                        <p>🎯 Terlapor: <span className="font-semibold text-rose-600">{comp.targetName}</span></p>
                        
                        <div className="bg-[#F3F2F8] p-3.5 rounded-2xl text-[11px] leading-relaxed text-slate-600 mt-2 font-mono">
                          {comp.details}
                        </div>
                      </div>

                      {/* Actions follow up */}
                      {comp.status !== 'solved' ? (
                        <div className="space-y-3 pt-2">
                          {comp.status === 'pending' ? (
                            <button
                              onClick={() => handleStartInvestigate(comp.id)}
                              className="bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all"
                            >
                              Mulai Investigasi Kasus
                            </button>
                          ) : (
                            <div className="space-y-3 animate-in slide-in-from-top duration-150">
                              <label className="block text-[10px] font-bold text-amber-800 uppercase">Tindakan Penyelesaian Admin (Wajib diisi)</label>
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  value={complaintResolutionText}
                                  onChange={(e) => setComplaintResolutionText(e.target.value)}
                                  placeholder="Contoh: Memberikan teguran keras dan mewajibkan update Safety Score..."
                                  className="flex-1 bg-[#F3F2F8] border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                                />
                                <button
                                  onClick={() => handleResolveComplaint(comp.id)}
                                  disabled={!complaintResolutionText.trim()}
                                  className={`px-4 py-2 rounded-xl text-xs font-bold text-white transition-all ${
                                    !complaintResolutionText.trim() ? 'bg-slate-300 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700'
                                  }`}
                                >
                                  Selesaikan & Tutup Laporan
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-100 flex items-start gap-2 text-emerald-800 text-[10px] leading-relaxed mt-2">
                          <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                          <div>
                            <span className="font-bold block">Tindakan Diambil Admin:</span>
                            {comp.actionTaken}
                          </div>
                        </div>
                      )}

                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 4: PERIODICAL EVALUATION (6 MONTHS) */}
        {activeTab === 'evaluation' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="inline-block bg-[#E8B84B]/10 text-amber-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase mb-1">
                  Pemeriksaan Mutu Berkala (Setiap 6 Bulan)
                </span>
                <h3 className="font-display font-bold text-[#1A1245] text-lg">Evaluasi Kinerja Keselamatan Mitra</h3>
                <p className="text-xs text-slate-500 mt-0.5">Sistem secara otomatis menyaring mitra pengemudi yang memiliki rating Safety Score di bawah 3.0.</p>
              </div>

              <div className="text-right">
                <span className="text-xs bg-slate-100 font-semibold px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600">
                  Periode Evaluasi: Juni 2026
                </span>
              </div>
            </div>

            {/* Warning guidelines */}
            <div className="bg-rose-50 border border-rose-100 rounded-3xl p-5 text-rose-950 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-rose-800">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <span>PANDUAN PENYARINGAN KESELAMATAN BERKALA (SUPERVISORY BOARD):</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-rose-800 text-[11px] leading-relaxed">
                <li><span className="font-bold">Safety Score &lt; 3.0</span>: Akun driver wajib dibekukan selama minimal 3 bulan untuk pembinaan perilaku berkendara.</li>
                <li><span className="font-bold">Kasus Pelecehan Seksual Terbukti</span>: Pembekuan langsung 3 bulan dan pelaporan hukum jika terbukti.</li>
                <li><span className="font-bold">Batas Akumulasi (3x Siklus Evaluasi / 1.5 Tahun)</span>: Apabila setelah 3 kali siklus evaluasi berturut-turut skor tetap di bawah 3.0, driver masuk dalam <span className="font-bold text-rose-900">Blacklist Permanen</span> (tidak bisa mendaftar ulang seumur hidup).</li>
              </ul>
            </div>

            {/* List of Flagged Drivers */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide">
                Pengemudi Terdeteksi Berisiko Tinggi (Score &lt; 3)
              </h4>

              {usersList.filter(u => u.role === 'driver' && (u.driverDetails?.safetyScore || 5) < 3.0).length === 0 ? (
                <div className="text-center py-10 bg-slate-50 rounded-3xl text-slate-400 text-xs">
                  Luar biasa! Tidak ada mitra aktif dengan Safety Score di bawah batas minimum (semua aman).
                </div>
              ) : (
                usersList
                  .filter(u => u.role === 'driver' && (u.driverDetails?.safetyScore || 5) < 3.0)
                  .map((driver) => {
                    const harassmentCount = complaints.filter(c => c.targetId === driver.id && c.type === 'Keamanan / Pelecehan').length;
                    return (
                      <div key={driver.id} className="border border-red-200 rounded-3xl p-5 bg-red-50/20 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-start gap-3.5">
                          <img src={driver.avatarUrl} className="w-12 h-12 rounded-full object-cover border border-red-300 shrink-0" />
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-display font-bold text-[#1A1245] text-sm">{driver.name}</h4>
                              <span className="text-[9px] bg-red-600 text-white font-bold px-2 py-0.5 rounded-full uppercase">
                                Safety score: {driver.driverDetails?.safetyScore.toFixed(1)}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5">{driver.driverDetails?.vehicleModel} • {driver.driverDetails?.vehiclePlate}</p>
                            
                            <div className="flex items-center gap-4 mt-2.5">
                              <span className="text-[10px] text-rose-700 font-bold bg-rose-100/50 px-2 py-0.5 rounded border border-rose-200">
                                Total Laporan Pelecehan: {harassmentCount} Laporan
                              </span>
                              <span className="text-[10px] text-slate-500 font-medium">
                                Total Perjalanan: {driver.driverDetails?.totalRides} Kali
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Action directly from board */}
                        <div className="flex items-center gap-2 w-full md:w-auto">
                          {driver.status === 'active' ? (
                            <>
                              <button
                                onClick={() => handleIssueSanction(driver.id, 'freeze')}
                                className="flex-1 md:flex-initial bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-sm"
                              >
                                Bekukan 3 Bulan (Evaluasi)
                              </button>
                              <button
                                onClick={() => handleIssueSanction(driver.id, 'blacklist')}
                                className="flex-1 md:flex-initial bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-sm"
                              >
                                Blacklist Permanen
                              </button>
                            </>
                          ) : (
                            <span className="text-xs bg-rose-100 text-rose-700 border border-rose-200 px-4 py-2 rounded-xl font-bold uppercase tracking-wider block text-center w-full">
                              🔒 Terkena Sanksi ({driver.status.toUpperCase()})
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        )}

        {/* TAB 5: BLACKLISTED & SUSPENDED LEDGER */}
        {activeTab === 'blacklist' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-6 animate-in fade-in duration-200">
            <div>
              <h3 className="font-display font-bold text-[#1A1245] text-lg">Blacklist & Suspended Ledger</h3>
              <p className="text-xs text-slate-500">Buku besar akun pengemudi yang dibekukan sementara atau dilarang beroperasi secara permanen demi keselamatan.</p>
            </div>

            <div className="space-y-4">
              {usersList.filter(u => u.status !== 'active').length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs bg-slate-50 rounded-3xl">
                  Buku besar kosong. Tidak ada akun dalam daftar hitam saat ini!
                </div>
              ) : (
                usersList
                  .filter(u => u.status !== 'active')
                  .map((user) => {
                    const isPermanent = user.status === 'blacklisted';
                    return (
                      <div key={user.id} className={`border rounded-3xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                        isPermanent ? 'border-red-300 bg-red-50/10' : 'border-amber-200 bg-amber-50/10'
                      }`}>
                        
                        <div className="flex items-start gap-3.5">
                          <img src={user.avatarUrl} className="w-12 h-12 rounded-full object-cover shrink-0" />
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-display font-bold text-[#1A1245] text-sm">{user.name}</h4>
                              <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                isPermanent ? 'bg-red-600 text-white' : 'bg-amber-500 text-white'
                              }`}>
                                {user.status === 'blacklisted' ? 'Blacklist Permanen' : 'Dibekukan (3 Bulan)'}
                              </span>
                            </div>
                            
                            <p className="text-[10px] text-slate-500 font-medium mt-1">
                              Alasan: <span className="font-normal text-slate-600 italic">"{user.blacklistReason || 'Pelanggaran standar keamanan.'}"</span>
                            </p>

                            {!isPermanent && user.suspendedUntil && (
                              <p className="text-[10px] text-amber-700 font-bold mt-1">
                                📅 Sisa Sanksi Pembekuan: Selesai pada {user.suspendedUntil.split('T')[0]}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Unban / Change sanctions */}
                        <div className="flex items-center gap-2 w-full md:w-auto">
                          <button
                            onClick={() => handleReactivateAccount(user.id)}
                            className="flex-1 md:flex-initial bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-sm"
                          >
                            Aktifkan Kembali Akun
                          </button>
                          
                          {!isPermanent && (
                            <button
                              onClick={() => {
                                const extended = new Date(user.suspendedUntil || '');
                                extended.setMonth(extended.getMonth() + 3); // add another 3 months
                                const updated = usersList.map(u => u.id === user.id ? { ...u, suspendedUntil: extended.toISOString() } : u);
                                onUpdateUsers(updated);
                                alert('Masa sanksi pembekuan berhasil diperpanjang 3 bulan tambahan.');
                              }}
                              className="flex-1 md:flex-initial bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-bold px-4 py-2.5 rounded-xl transition-all border border-rose-200"
                            >
                              Perpanjang Sanksi (+3bln)
                            </button>
                          )}
                        </div>

                      </div>
                    );
                  })
              )}
            </div>
          </div>
        )}

      </main>

    </div>
  );
};
