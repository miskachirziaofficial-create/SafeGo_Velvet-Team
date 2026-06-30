import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Shield,
  Car,
  CheckCircle,
  Clock,
  MapPin,
  TrendingUp,
  AlertTriangle,
  History,
  PhoneCall,
  User as UserIcon,
  Star,
  Users,
  Compass,
  ArrowRight,
  Sparkles,
  Award,
  MessageSquare,
  Phone,
  Send,
  X
} from 'lucide-react';
import { User, RideOrder, DriverBid, HistoricalRide } from '../types';
import { MapSimulation } from './MapSimulation';

interface DriverDashboardProps {
  currentUser: User;
  onUpdateCurrentUser: (user: User) => void;
  usersList: User[];
  onUpdateUsers: (users: User[]) => void;
  historicalRides: HistoricalRide[];
  activeOrder: RideOrder | null;
  onSetActiveOrder: (order: RideOrder | null) => void;
  activeBids: DriverBid[];
  onSetActiveBids: (bids: DriverBid[]) => void;
  onLogout: () => void;
}

export const DriverDashboard: React.FC<DriverDashboardProps> = ({
  currentUser,
  onUpdateCurrentUser,
  usersList,
  onUpdateUsers,
  historicalRides,
  activeOrder,
  onSetActiveOrder,
  activeBids,
  onSetActiveBids,
  onLogout
}) => {
  // Navigation: 'home' | 'verification' | 'active_trip' | 'history'
  const [view, setView] = useState<'home' | 'verification' | 'active_trip' | 'history'>('home');

  // Verification Upload states
  const [ktpUploaded, setKtpUploaded] = useState<boolean>(false);
  const [simUploaded, setSimUploaded] = useState<boolean>(false);
  const [stnkUploaded, setStnkUploaded] = useState<boolean>(false);
  const [plate, setPlate] = useState<string>('B ' + Math.floor(Math.random() * 8999 + 1000) + ' SGO');
  const [model, setModel] = useState<string>('Honda Vario 160 (Hitam)');
  const [vehType, setVehType] = useState<'motor' | 'mobil'>('motor');

  // Bid pricing state
  const [driverBidPrice, setDriverBidPrice] = useState<number>(0);
  const [selectedOrderToBid, setSelectedOrderToBid] = useState<RideOrder | null>(null);
  const [bidError, setBidError] = useState<string>('');

  // Dummy balance
  const [driverBalance, setDriverBalance] = useState<number>(185000);

  // Local simulated list of general broadcasted orders (when driver is online)
  const [broadcastedOrders, setBroadcastedOrders] = useState<RideOrder[]>([]);

  // Handle rejecting a broadcasted order
  const handleRejectOrder = (orderId: string) => {
    setBroadcastedOrders(prev => prev.filter(o => o.id !== orderId));
  };

  // Trip execution simulation speed
  const [isDemoSpedUp, setIsDemoSpedUp] = useState<boolean>(true);
  const [trackingProgress, setTrackingProgress] = useState<number>(0);
  const [tripState, setTripState] = useState<'arriving' | 'arrived' | 'in_trip' | 'completed'>('arriving');

  // Passenger Chat and Calling Simulation states
  const [isPassengerChatOpen, setIsPassengerChatOpen] = useState<boolean>(false);
  const [passengerChatMessages, setPassengerChatMessages] = useState<any[]>([
    { id: '1', sender: 'passenger', text: 'Halo pak/bu, saya sudah di titik penjemputan sesuai aplikasi ya.', timestamp: new Date(Date.now() - 60000).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) }
  ]);
  const [passengerTypedMessage, setPassengerTypedMessage] = useState<string>('');
  const [isPassengerTyping, setIsPassengerTyping] = useState<boolean>(false);
  const [hasNewPassengerMessage, setHasNewPassengerMessage] = useState<boolean>(true); // unread indicator badge
  const [isCallingPassenger, setIsCallingPassenger] = useState<boolean>(false);

  const handleSendPassengerMessage = (text: string) => {
    if (!text.trim()) return;
    const newMsg = {
      id: Date.now().toString(),
      sender: 'driver',
      text: text,
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    };
    setPassengerChatMessages(prev => [...prev, newMsg]);
    setPassengerTypedMessage('');

    // Simulate passenger typing a reply
    setIsPassengerTyping(true);
    setTimeout(() => {
      setIsPassengerTyping(false);
      let replyText = 'Baik, dimengerti.';
      const lower = text.toLowerCase();
      if (lower.includes('jalan') || lower.includes('otw') || lower.includes('menuju')) {
        replyText = 'Hati-hati di jalan ya, saya tunggu di lobi.';
      } else if (lower.includes('nyampe') || lower.includes('sampai') || lower.includes('tiba')) {
        replyText = 'Sip, saya segera ke luar.';
      } else if (lower.includes('plat') || lower.includes('motor') || lower.includes('mobil') || lower.includes('warna')) {
        replyText = 'Baik, saya sesuaikan plat nomornya nanti.';
      } else if (lower.includes('halo') || lower.includes('p') || lower.includes('siang') || lower.includes('sore') || lower.includes('malam')) {
        replyText = 'Halo, ditunggu ya pak/bu.';
      } else {
        replyText = 'Oke siap, terima kasih!';
      }
      setPassengerChatMessages(prev => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'passenger',
          text: replyText,
          timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      setHasNewPassengerMessage(true); // new message indicator trigger
    }, 1500);
  };

  // Route verification check
  useEffect(() => {
    if (!currentUser.driverDetails) {
      setView('verification');
    } else if (currentUser.driverDetails.verificationStatus === 'pending') {
      setView('verification');
    } else {
      setView('home');
    }
  }, [currentUser]);

  // Sync current active trip for driver
  useEffect(() => {
    if (activeOrder && activeOrder.selectedDriverId === currentUser.id) {
      if (['arriving', 'arrived', 'in_trip', 'completed'].includes(activeOrder.status)) {
        setView('active_trip');
        // sync local tripState
        if (activeOrder.status === 'arriving') setTripState('arriving');
        if (activeOrder.status === 'arrived') setTripState('arrived');
        if (activeOrder.status === 'in_trip') setTripState('in_trip');
        if (activeOrder.status === 'completed') setTripState('completed');
      }
    } else {
      if (view === 'active_trip') {
        setView('home');
      }
    }
  }, [activeOrder]);

  // Tick countdown timers for available orders
  useEffect(() => {
    if (!currentUser.driverDetails?.isOnline) return;

    const countdownInterval = setInterval(() => {
      setBroadcastedOrders(prev => {
        return prev
          .map(order => {
            const currentT = order.timeLeft === undefined ? 15 : order.timeLeft;
            return { ...order, timeLeft: currentT - 1 };
          })
          .filter(order => order.timeLeft > 0); // remove expired ones
      });
    }, 1000);

    return () => clearInterval(countdownInterval);
  }, [currentUser.driverDetails?.isOnline]);

  // Generate simulated customer broadcast orders when Online
  useEffect(() => {
    if (!currentUser.driverDetails?.isOnline || activeOrder) {
      setBroadcastedOrders([]);
      return;
    }

    // Array to hold active listing
    const externalOrders: RideOrder[] = [];

    // Check if there is an active global passenger order created in the mock DB
    if (activeOrder && (activeOrder.status === 'searching' || activeOrder.status === 'negotiating')) {
      const matchesGender = activeOrder.genderPreference === 'Semua' || activeOrder.genderPreference === currentUser.gender;
      const matchesVehicle = activeOrder.mode === currentUser.driverDetails?.vehicleType;
      
      if (matchesGender && matchesVehicle) {
        externalOrders.push({ ...activeOrder, timeLeft: 45 }); // longer duration for real passenger order
      }
    }

    setBroadcastedOrders(externalOrders);

    // Timers to add simulated orders one-by-one with a slide-in effect!
    const timer1 = setTimeout(() => {
      setBroadcastedOrders(prev => {
        if (prev.some(o => o.id === 'ord_sim_1')) return prev;
        return [
          ...prev,
          {
            id: 'ord_sim_1',
            passengerId: 'user_1',
            passengerName: 'Siti Rahma',
            passengerPhone: '0812-****-5678',
            passengerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
            passengerSafetyScore: 4.8,
            pickup: 'Bundaran HI (Menteng)',
            destination: 'Stasiun Gambir (Jakarta Pusat)',
            distance: 5.0,
            duration: 15,
            mode: currentUser.driverDetails?.vehicleType || 'motor',
            genderPreference: 'Semua',
            baseFare: 24000,
            recommendedFare: 24000,
            minimumFare: 16800,
            passengerBid: 21000,
            status: 'searching',
            timeLeft: 15,
            createdAt: new Date().toISOString()
          }
        ];
      });
    }, 1500);

    const timer2 = setTimeout(() => {
      setBroadcastedOrders(prev => {
        if (prev.some(o => o.id === 'ord_sim_2')) return prev;
        return [
          ...prev,
          {
            id: 'ord_sim_2',
            passengerId: 'user_2',
            passengerName: 'Andi Wijaya',
            passengerPhone: '0813-****-9911',
            passengerAvatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&q=80',
            passengerSafetyScore: 4.9,
            pickup: 'Central Park Mall (Jakarta Barat)',
            destination: 'Mall Taman Anggrek',
            distance: 1.8,
            duration: 5,
            mode: currentUser.driverDetails?.vehicleType || 'motor',
            genderPreference: currentUser.gender, // matches driver gender
            baseFare: 11000,
            recommendedFare: 11000,
            minimumFare: 8000,
            passengerBid: 10000,
            status: 'searching',
            timeLeft: 15,
            createdAt: new Date().toISOString()
          }
        ];
      });
    }, 5500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [currentUser.driverDetails?.isOnline, activeOrder, currentUser.gender]);

  // Active Trip simulation tracker
  useEffect(() => {
    if (view !== 'active_trip' || !activeOrder || activeOrder.selectedDriverId !== currentUser.id) return;

    let timer: NodeJS.Timeout;
    const speed = isDemoSpedUp ? 600 : 2500;

    if (tripState === 'arriving') {
      timer = setTimeout(() => {
        setTrackingProgress(prev => {
          if (prev >= 1) {
            setTripState('arrived');
            onSetActiveOrder({ ...activeOrder, status: 'arrived' });
            return 0; // reset
          }
          return prev + 0.25;
        });
      }, speed);
    } else if (tripState === 'arrived') {
      // Waiting passenger...
    } else if (tripState === 'in_trip') {
      timer = setTimeout(() => {
        setTrackingProgress(prev => {
          if (prev >= 1) {
            setTripState('completed');
            onSetActiveOrder({ ...activeOrder, status: 'completed' });
            return 1;
          }
          return prev + 0.2;
        });
      }, speed);
    }

    return () => clearTimeout(timer);
  }, [view, tripState, trackingProgress, activeOrder, isDemoSpedUp]);

  // Handle document submission for verification
  const handleSubmitDocuments = () => {
    if (!ktpUploaded || !simUploaded || !stnkUploaded) return;

    // Transition to simulated verified state
    const updatedUser: User = {
      ...currentUser,
      driverDetails: {
        vehiclePlate: plate,
        vehicleModel: model,
        vehicleType: vehType,
        safetyScore: 5.0, // pristine initial safety score
        rating: 5.0,
        totalRides: 0,
        isOnline: false,
        verificationStatus: 'verified', // instantly verified for prototype smoothness!
        performanceNotes: 'Baru mendaftar. Dokumen KTP, SIM, STNK diverifikasi sistem.'
      }
    };

    onUpdateCurrentUser(updatedUser);

    // Also update in usersList
    const updatedList = usersList.map(u => u.id === currentUser.id ? updatedUser : u);
    onUpdateUsers(updatedList);
    setView('home');
  };

  // Toggle Driver Online/Offline status
  const handleToggleOnline = () => {
    if (!currentUser.driverDetails) return;

    const updatedUser: User = {
      ...currentUser,
      driverDetails: {
        ...currentUser.driverDetails,
        isOnline: !currentUser.driverDetails.isOnline
      }
    };

    onUpdateCurrentUser(updatedUser);

    const updatedList = usersList.map(u => u.id === currentUser.id ? updatedUser : u);
    onUpdateUsers(updatedList);
  };

  const handleOpenBidModal = (order: RideOrder) => {
    setSelectedOrderToBid(order);
    setDriverBidPrice(order.passengerBid); // default start is passenger bid
    setBidError('');
  };

  // Submit bid price to negotiating lobby
  const handleSubmitBid = () => {
    if (!selectedOrderToBid || !currentUser.driverDetails) return;

    // Validations:
    // 1. Cannot bid lower than passenger's price
    if (driverBidPrice < selectedOrderToBid.passengerBid) {
      setBidError('Gagal: Anda tidak boleh menawar di bawah harga penawaran penumpang.');
      return;
    }

    // 2. Max price is +50% higher than passenger bid
    const maxAllowed = selectedOrderToBid.passengerBid * 1.5;
    if (driverBidPrice > maxAllowed) {
      setBidError(`Gagal: Maksimal penawaran harga adalah +50% dari harga penumpang (Rp${Math.round(maxAllowed).toLocaleString('id-ID')}).`);
      return;
    }

    // Create bid object
    const newBid: DriverBid = {
      id: `bid_drv_${currentUser.id}_${Date.now()}`,
      orderId: selectedOrderToBid.id,
      driverId: currentUser.id,
      driverName: currentUser.name,
      driverAvatar: currentUser.avatarUrl,
      driverRating: currentUser.driverDetails.rating,
      driverSafetyScore: currentUser.driverDetails.safetyScore,
      vehicleModel: currentUser.driverDetails.vehicleModel,
      vehiclePlate: currentUser.driverDetails.vehiclePlate,
      bidPrice: driverBidPrice,
      eta: 4, // 4 mins
      distanceToPickup: 1.5, // 1.5 km
      status: 'pending',
      cbfScore: 90
    };

    // If it's the external global order, update global state so passenger sees it!
    if (activeOrder && selectedOrderToBid.id === activeOrder.id) {
      onSetActiveBids([...activeBids, newBid]);
      onSetActiveOrder({ ...activeOrder, status: 'negotiating' });
      alert('Tawaran harga Anda berhasil dikirim! Menunggu konfirmasi dari penumpang Siti Rahma.');
    } else {
      // Simulated bid success for demo orders
      alert(`Tawaran harga sebesar Rp${driverBidPrice.toLocaleString('id-ID')} berhasil dikirim! Simulasi: Penumpang menerima tawaran Anda dalam 3 detik.`);
      
      // Auto transition to travel in 3 seconds to demonstrate driver ride-flow
      setTimeout(() => {
        onSetActiveOrder({
          ...selectedOrderToBid,
          selectedDriverId: currentUser.id,
          passengerBid: driverBidPrice,
          status: 'arriving'
        });
        onSetActiveBids([newBid]);
        setView('active_trip');
        setTripState('arriving');
        setTrackingProgress(0);
      }, 3000);
    }

    setSelectedOrderToBid(null);
  };

  // Skip step helper for active trip
  const handleBypassActiveTrip = (nextState: 'arriving' | 'arrived' | 'in_trip' | 'completed') => {
    if (!activeOrder) return;
    setTripState(nextState);
    setTrackingProgress(0);
    
    let statusMap: any = {
      'arriving': 'arriving',
      'arrived': 'arrived',
      'in_trip': 'in_trip',
      'completed': 'completed'
    };

    onSetActiveOrder({ ...activeOrder, status: statusMap[nextState] });
  };

  // Driver complete ride confirmation
  const handleConfirmArrivalDestination = () => {
    if (!activeOrder) return;
    // Notify passenger ride completed
    onSetActiveOrder({ ...activeOrder, status: 'completed' });
    setTripState('completed');
  };

  return (
    <div className="min-h-screen bg-[#FAFAFC] text-slate-800 pb-16 font-sans">
      
      {/* HEADER NAVBAR */}
      <header className="sticky top-0 z-40 bg-[#1A1245] text-white py-4 px-6 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-[#6B4BB5] p-2 rounded-xl flex items-center justify-center">
            <Car className="w-6 h-6 text-amber-400 fill-amber-400" />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg tracking-tight leading-none">SafeGo Driver</h1>
            <p className="text-[10px] text-indigo-200 mt-1">Halaman Mitra Pengemudi Profesional</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 bg-[#2B1E5C] px-3 py-1.5 rounded-full border border-indigo-500/20 text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="font-medium text-slate-100">Mitra: {currentUser.name}</span>
          </div>
          <button 
            onClick={onLogout}
            className="text-xs bg-[#6B4BB5] hover:bg-[#5B3FA0] px-3.5 py-1.5 rounded-full font-semibold transition-colors shadow-sm"
          >
            Keluar
          </button>
        </div>
      </header>

      {/* MAIN LAYOUT */}
      <main className="max-w-4xl mx-auto px-4 pt-6">

        {/* VIEW: REGISTER VERIFICATION */}
        {view === 'verification' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-6">
            <div className="text-center border-b border-slate-100 pb-4">
              <span className="bg-amber-50 border border-amber-100 text-amber-800 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase inline-block mb-2">
                Dokumen Wajib Terverifikasi
              </span>
              <h2 className="font-display font-bold text-[#1A1245] text-2xl">Lengkapi Profil Mitra Pengemudi</h2>
              <p className="text-xs text-slate-500 mt-1">Harap upload berkas KTP, SIM, dan STNK asli untuk memverifikasi keamanan identitas Anda di SafeGo.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Form Input fields */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Tipe Kendaraan</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setVehType('motor')}
                      className={`p-3 rounded-xl border font-bold text-xs transition-all ${
                        vehType === 'motor' ? 'bg-[#1A1245] text-white border-[#1A1245]' : 'bg-white text-slate-600 border-slate-100 hover:border-slate-300'
                      }`}
                    >
                      Motor Pribadi
                    </button>
                    <button
                      type="button"
                      onClick={() => setVehType('mobil')}
                      className={`p-3 rounded-xl border font-bold text-xs transition-all ${
                        vehType === 'mobil' ? 'bg-[#1A1245] text-white border-[#1A1245]' : 'bg-white text-slate-600 border-slate-100 hover:border-slate-300'
                      }`}
                    >
                      Mobil Pribadi
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Nomor Plat Kendaraan</label>
                  <input
                    type="text"
                    value={plate}
                    onChange={(e) => setPlate(e.target.value)}
                    placeholder="Contoh: B 1234 SGo"
                    className="w-full bg-[#F3F2F8] border border-transparent focus:border-[#6B4BB5] rounded-2xl p-3 text-xs font-bold text-[#1A1245] focus:outline-none uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Model & Seri Kendaraan</label>
                  <input
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="Contoh: Honda Vario 150 (Hitam)"
                    className="w-full bg-[#F3F2F8] border border-transparent focus:border-[#6B4BB5] rounded-2xl p-3 text-xs font-semibold text-[#1A1245] focus:outline-none"
                  />
                </div>
              </div>

              {/* Upload checklist mock */}
              <div className="bg-[#F3F2F8] p-5 rounded-3xl space-y-4">
                <h4 className="text-xs font-bold text-[#1A1245] uppercase tracking-wide">Pemeriksaan Upload Berkas</h4>
                
                <div className="space-y-2">
                  {[
                    { label: 'Foto Kartu Tanda Penduduk (KTP)', state: ktpUploaded, setter: setKtpUploaded },
                    { label: 'Surat Izin Mengemudi Aktif (SIM A/C)', state: simUploaded, setter: setSimUploaded },
                    { label: 'Surat Tanda Nomor Kendaraan (STNK)', state: stnkUploaded, setter: setStnkUploaded },
                  ].map((doc, idx) => (
                    <div key={idx} className="bg-white p-3.5 rounded-2xl flex items-center justify-between border border-slate-100 shadow-sm">
                      <span className="text-xs font-bold text-slate-600">{doc.label}</span>
                      <button
                        type="button"
                        onClick={() => doc.setter(true)}
                        className={`text-[10px] font-bold px-3 py-1.5 rounded-xl transition-all ${
                          doc.state 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                            : 'bg-[#6B4BB5] hover:bg-[#5B3FA0] text-white'
                        }`}
                      >
                        {doc.state ? '✓ Terunggah' : 'Upload Foto'}
                      </button>
                    </div>
                  ))}
                </div>

                <div className="text-[10px] text-slate-400 bg-white/50 p-2.5 rounded-xl">
                  ⚠️ Sebagai pelopor ojek online ramah gender dan berfokus keselamatan, tim legal SafeGo memverifikasi secara ketat kesesuaian KTP dan wajah mitra pengemudi.
                </div>
              </div>

            </div>

            {/* Verification actions */}
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={handleSubmitDocuments}
                disabled={!ktpUploaded || !simUploaded || !stnkUploaded}
                className={`px-8 py-3.5 font-display font-bold text-xs rounded-2xl shadow-lg transition-all ${
                  !ktpUploaded || !simUploaded || !stnkUploaded
                    ? 'bg-slate-100 text-slate-300 shadow-none cursor-not-allowed'
                    : 'bg-[#6B4BB5] hover:bg-[#5B3FA0] text-white hover:scale-[1.01] shadow-[#6B4BB5]/20'
                }`}
              >
                Kirim Berkas & Verifikasi Instan
              </button>
            </div>
          </div>
        )}

        {/* VIEW: MITRA DRIVER HOME (ONLINE/OFFLINE & ORDERS FEED) */}
        {view === 'home' && currentUser.driverDetails && (
          <div className="space-y-6">
            
            {/* Driver Hero Stats Bar */}
            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm grid grid-cols-1 md:grid-cols-5 gap-6 items-center">
              
              <div className="flex items-center gap-3.5 col-span-2">
                <img 
                  src={currentUser.avatarUrl} 
                  className="w-14 h-14 rounded-full object-cover border-2 border-[#6B4BB5]/10" 
                  alt={currentUser.name} 
                />
                <div>
                  <h3 className="font-display font-bold text-[#1A1245] text-lg leading-snug">{currentUser.name}</h3>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">{currentUser.driverDetails.vehicleModel} • {currentUser.driverDetails.vehiclePlate}</p>
                </div>
              </div>

              {/* General Rating Stars Display */}
              <div className="bg-slate-50 p-3 rounded-2xl text-center border border-slate-200/40">
                <div className="flex items-center justify-center gap-1">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  <span className="text-sm font-bold font-mono text-[#1A1245]">{currentUser.driverDetails.rating.toFixed(1)}</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1 font-medium">Rating Umum</p>
              </div>

              {/* SPECIAL ANONYMOUS SAFETY SCORE DISPLAY */}
              <div className="bg-amber-50/50 p-3 rounded-2xl text-center border border-amber-200/60 relative overflow-hidden">
                <div className="flex items-center justify-center gap-1">
                  <Shield className="w-4 h-4 fill-[#E8B84B] text-[#E8B84B]" />
                  <span className="text-sm font-bold font-mono text-amber-800">{currentUser.driverDetails.safetyScore.toFixed(1)}</span>
                </div>
                <p className="text-[10px] text-amber-700 mt-1 font-bold uppercase tracking-wide">Safety Score EWMA</p>
              </div>

              {/* SALDO PENDAPATAN DUMMY */}
              <div className="bg-emerald-50/60 p-3 rounded-2xl text-center border border-emerald-200/60 relative overflow-hidden shadow-sm">
                <div className="flex items-center justify-center gap-0.5 text-emerald-800 font-bold">
                  <span className="text-[9px] font-semibold text-emerald-600">Rp</span>
                  <span className="text-sm font-mono tracking-tight">{driverBalance.toLocaleString('id-ID')}</span>
                </div>
                <p className="text-[10px] text-emerald-700 mt-1 font-bold uppercase tracking-wide">Saldo Pendapatan</p>
              </div>

            </div>

            {/* Online / Offline Operation Switch Controller */}
            <div className={`rounded-3xl p-5 border flex items-center justify-between shadow-sm transition-all duration-300 ${
              currentUser.driverDetails.isOnline 
                ? 'bg-emerald-50 border-emerald-200' 
                : 'bg-slate-50 border-slate-100'
            }`}>
              <div className="flex items-center gap-3">
                <span className={`relative flex h-3.5 w-3.5`}>
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    currentUser.driverDetails.isOnline ? 'bg-emerald-400' : 'bg-slate-400'
                  }`}></span>
                  <span className={`relative inline-flex rounded-full h-3.5 w-3.5 ${
                    currentUser.driverDetails.isOnline ? 'bg-emerald-500' : 'bg-slate-500'
                  }`}></span>
                </span>
                <div>
                  <h4 className="text-sm font-bold text-[#1A1245] font-display">
                    Status Operasional Mitra: <span className={currentUser.driverDetails.isOnline ? 'text-emerald-700' : 'text-slate-500'}>
                      {currentUser.driverDetails.isOnline ? 'ONLINE (Siap Menerima Order)' : 'OFFLINE (Beristirahat)'}
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">Aktifkan untuk mulai mencari dan melakukan tawar-menawar tarif perjalanan.</p>
                </div>
              </div>

              <button
                onClick={handleToggleOnline}
                className={`font-display font-bold text-xs px-5 py-2.5 rounded-2xl shadow-sm transition-all ${
                  currentUser.driverDetails.isOnline
                    ? 'bg-rose-100 hover:bg-rose-200 text-rose-700'
                    : 'bg-[#1A1245] hover:bg-[#6B4BB5] text-white'
                }`}
              >
                {currentUser.driverDetails.isOnline ? 'Offline' : 'Mulai Narik / Online'}
              </button>
            </div>

            {/* REVIEWS & FEEDBACK (ANONYMOUS SAFETY SCORE NOTICE) */}
            <div className="bg-indigo-50/60 border border-indigo-100/50 rounded-3xl p-4.5 text-xs text-indigo-950 flex items-start gap-3">
              <Shield className="w-5 h-5 text-amber-500 fill-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Keamanan Anonim SafeGo</p>
                <p className="mt-1 text-slate-600 leading-relaxed">
                  Penilaian <span className="font-bold text-indigo-900">Safety Score</span> dikirimkan secara anonim oleh penumpang setelah selesai perjalanan. Pengemudi tidak dapat melihat nama penumpang yang memberikan ulasan demi memproteksi data privasi penumpang, mencegah intimidasi balasan, dan mempertahankan penilaian keselamatan yang murni objektif.
                </p>
              </div>
            </div>

            {/* ACTIVE INCOMING ORDERS LIST */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide">
                  Order Tersedia ({broadcastedOrders.length})
                </h4>
                {currentUser.driverDetails.isOnline && (
                  <span className="text-[10px] font-mono text-emerald-600 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-full animate-pulse border border-emerald-100">
                    Live feed active
                  </span>
                )}
              </div>

              {!currentUser.driverDetails.isOnline ? (
                <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 text-slate-400 text-xs shadow-sm space-y-2">
                  <p className="font-bold text-slate-500">Anda sedang dalam Status Offline</p>
                  <p>Harap nyalakan status operasional di atas menjadi Online untuk mulai menampilkan orderan masuk.</p>
                </div>
              ) : broadcastedOrders.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 text-slate-400 text-xs shadow-sm">
                  Menunggu order penumpang masuk ke kriteria kendaraan Anda...
                </div>
              ) : (
                <div className="space-y-3 overflow-hidden">
                  <AnimatePresence mode="popLayout">
                    {broadcastedOrders.map((order) => {
                      return (
                        <motion.div 
                          key={order.id} 
                          initial={{ opacity: 0, x: 50, scale: 0.95 }}
                          animate={{ opacity: 1, x: 0, scale: 1 }}
                          exit={{ opacity: 0, x: -50, scale: 0.9 }}
                          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                          className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm hover:border-[#6B4BB5]/40 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                        >
                          
                          {/* Passenger Details & Route info */}
                          <div className="flex items-start gap-3.5 flex-1">
                            <img 
                              src={order.passengerAvatar} 
                              alt={order.passengerName} 
                              className="w-11 h-11 rounded-full object-cover border border-slate-100 shrink-0"
                            />
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-display font-bold text-sm text-[#1A1245]">{order.passengerName}</span>
                                <span className="text-[10px] bg-slate-100 text-slate-500 font-semibold px-2 py-0.5 rounded-full uppercase">
                                  {order.mode}
                                </span>
                                
                                {/* Passenger Safety Score info */}
                                <span className="flex items-center gap-0.5 text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-100">
                                  <Shield className="w-3 h-3 fill-[#E8B84B] text-[#E8B84B]" />
                                  {order.passengerSafetyScore.toFixed(1)} Safety
                                </span>

                                {/* Countdown Timer badge */}
                                {order.timeLeft !== undefined && (
                                  <span className="text-[9px] bg-rose-50 border border-rose-100 text-rose-600 font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0 animate-pulse">
                                    <Clock className="w-3 h-3 text-rose-500" />
                                    Tawaran Berakhir: {order.timeLeft}s
                                  </span>
                                )}
                              </div>

                              {/* Pickup & Destination markers */}
                              <div className="space-y-1 mt-2 text-xs">
                                <div className="flex items-center gap-1.5 text-slate-600">
                                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                  <span className="truncate max-w-[200px] md:max-w-xs font-semibold">Jemput: {order.pickup}</span>
                                </div>
                                <div className="flex items-center gap-1.5 text-slate-600">
                                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                                  <span className="truncate max-w-[200px] md:max-w-xs font-semibold">Tujuan: {order.destination}</span>
                                </div>
                              </div>

                              {/* Extra info metrics */}
                              <p className="text-[10px] text-slate-400 mt-2">
                                Jarak: {order.distance} km • Estimasi Waktu Tempuh: {order.duration} menit
                              </p>
                            </div>
                          </div>

                          {/* Pricing & Bidding Trigger */}
                          <div className="flex items-center justify-between w-full md:w-auto gap-4 border-t md:border-t-0 border-slate-100 pt-3 md:pt-0">
                            <div className="text-left md:text-right min-w-[110px]">
                              <p className="text-[9px] text-slate-400">Tarif Tawaran Penumpang</p>
                              <p className="text-base font-bold font-mono text-[#1A1245]">
                                Rp{order.passengerBid.toLocaleString('id-ID')}
                              </p>
                              <p className="text-[9px] text-slate-400">Rekomendasi: Rp{order.recommendedFare.toLocaleString('id-ID')}</p>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleRejectOrder(order.id)}
                                className="px-3 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-100 hover:border-rose-200 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                              >
                                Tolak
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenBidModal(order)}
                                className="bg-[#1A1245] hover:bg-[#6B4BB5] text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer whitespace-nowrap"
                              >
                                Ajukan Penawaran
                              </button>
                            </div>
                          </div>

                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {/* HISTORICAL REVIEWS FROM PASSENGERS */}
            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
              <h3 className="font-display font-bold text-[#1A1245] text-base mb-4">Catatan Ulasan Penumpang</h3>
              
              <div className="space-y-3">
                {historicalRides.filter(r => r.driverId === currentUser.id).length === 0 ? (
                  <div className="text-center py-6 text-slate-400 text-xs">
                    Belum ada ulasan yang masuk. Selesaikan perjalanan pertama Anda untuk menerima masukan!
                  </div>
                ) : (
                  historicalRides
                    .filter(r => r.driverId === currentUser.id)
                    .map((ride) => (
                      <div key={ride.id} className="p-4 border border-slate-50 rounded-2xl bg-slate-50/50">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] bg-slate-200 text-slate-600 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                            Penumpang Anonim (Proteksi Data)
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">{ride.date}</span>
                        </div>
                        <p className="text-xs italic text-slate-600 mt-2">"{ride.reviewText || 'Ulasan bintang tanpa keterangan.'}"</p>
                        
                        <div className="mt-2 text-[11px] font-semibold text-slate-700 flex items-center justify-between border-t border-slate-100/60 pt-2 flex-wrap gap-2">
                          <span className="text-slate-500">📍 {ride.pickup} ➔ {ride.destination}</span>
                          <span className="text-emerald-700 font-mono font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">+Rp{ride.price.toLocaleString('id-ID')}</span>
                        </div>

                        <div className="flex items-center gap-3 mt-2">
                          <span className="flex items-center gap-0.5 text-[10px] text-amber-600 font-bold">
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                            {ride.rating}/5 Service
                          </span>
                          <span className="flex items-center gap-0.5 text-[10px] text-amber-700 font-bold">
                            <Shield className="w-3 h-3 fill-[#E8B84B] text-[#E8B84B]" />
                            {ride.safetyScore}/5 Safety Score
                          </span>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>

          </div>
        )}

        {/* VIEW: ACTIVE TRIP CONTROLS */}
        {view === 'active_trip' && activeOrder && (
          <div className="space-y-6">
            
            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="inline-block bg-indigo-100 text-[#1A1245] text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase mb-1">
                    Order Sedang Berjalan • Negosiasi Rp{activeOrder.passengerBid.toLocaleString('id-ID')}
                  </span>
                  <h3 className="font-display font-bold text-[#1A1245] text-xl">
                    {tripState === 'arriving' ? 'Navigasi Menuju Penumpang' : tripState === 'arrived' ? 'Harap Hubungi & Jemput Penumpang' : 'Sedang Mengantar Penumpang ke Tujuan'}
                  </h3>
                </div>

                {/* Bypass Controls */}
                <div className="bg-slate-50 p-2 rounded-2xl flex items-center gap-1 border border-slate-200 text-[9px] font-bold">
                  <span className="text-slate-400 uppercase">Simulate:</span>
                  <button onClick={() => handleBypassActiveTrip('arrived')} className="bg-white border border-slate-100 px-1.5 py-0.5 rounded">Tiba Jemput</button>
                  <button onClick={() => handleBypassActiveTrip('in_trip')} className="bg-white border border-slate-100 px-1.5 py-0.5 rounded">Jalan</button>
                </div>
              </div>

              {/* Navigation HUD Map */}
              <MapSimulation 
                status={activeOrder.status} 
                mode={currentUser.driverDetails?.vehicleType || 'motor'} 
                driverLocationProgress={trackingProgress}
                driverName={currentUser.name}
                driverPlate={currentUser.driverDetails?.vehiclePlate}
                pickup={activeOrder.pickup}
                destination={activeOrder.destination}
              />

              {/* Actions controls for Driver */}
              {(() => {
                const passengerUser = usersList.find(u => u.id === activeOrder.passengerId);
                const genderLabel = passengerUser?.gender === 'Wanita' ? '🌸 Perempuan' : '👤 Laki-laki';
                const genderBadgeClass = passengerUser?.gender === 'Wanita' 
                  ? 'bg-rose-50 border border-rose-200 text-rose-700' 
                  : 'bg-blue-50 border border-blue-200 text-blue-700';

                return (
                  <div className="bg-slate-50/80 rounded-2xl p-5 border border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    {/* Keterangan Akun Penumpang dengan Ilustrasi */}
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <img 
                          src={activeOrder.passengerAvatar} 
                          alt={activeOrder.passengerName} 
                          className="w-16 h-16 rounded-full object-cover border-4 border-white shadow-md ring-1 ring-slate-100"
                        />
                        <span className="absolute bottom-0 right-0 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full animate-pulse" title="Online" />
                      </div>
                      
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-display font-black text-[#1A1245] text-sm leading-none">{activeOrder.passengerName}</h4>
                          <span className={`px-2.5 py-1 text-[9px] font-bold rounded-full ${genderBadgeClass}`}>
                            {genderLabel}
                          </span>
                          <span className="text-[10px] bg-emerald-50 border border-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold">
                            ✓ Terverifikasi Aman
                          </span>
                        </div>

                        <div className="flex items-center gap-1 text-slate-500 text-xs">
                          <Shield className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          <span className="font-bold text-amber-800">{activeOrder.passengerSafetyScore.toFixed(1)}</span>
                          <span className="text-[10px] text-slate-400">Score Penumpang</span>
                        </div>

                        <p className="text-[11px] text-slate-400 font-medium">
                          Nomor Samaran: <span className="font-semibold text-slate-700">{activeOrder.passengerPhone}</span>
                        </p>
                      </div>
                    </div>

                    {/* Fitur Komunikasi & Tombol Panggilan/Chat */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
                      {/* Telepon Penumpang & Chat Aktif */}
                      <div className="flex items-center gap-2">
                        {/* Telepon */}
                        <button
                          type="button"
                          onClick={() => setIsCallingPassenger(true)}
                          className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-bold text-xs px-4 py-3 rounded-xl transition-all shadow-sm cursor-pointer"
                        >
                          <Phone className="w-4 h-4 fill-white" />
                          <span>Telepon</span>
                        </button>

                        {/* Chat Aktif */}
                        <button
                          type="button"
                          onClick={() => {
                            setIsPassengerChatOpen(true);
                            setHasNewPassengerMessage(false);
                          }}
                          className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-[#6B4BB5] hover:bg-[#5B3FA0] active:scale-95 text-white font-bold text-xs px-4 py-3 rounded-xl transition-all shadow-sm cursor-pointer relative"
                        >
                          <MessageSquare className="w-4 h-4 fill-white" />
                          <span>Chat</span>
                          {hasNewPassengerMessage && (
                            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full border border-white animate-bounce" />
                          )}
                        </button>
                      </div>

                      {/* Divider */}
                      <div className="hidden sm:block w-px h-8 bg-slate-200 mx-1" />

                      {/* Konfirmasi Status Perjalanan */}
                      <div className="flex-1 sm:flex-initial">
                        {tripState === 'arriving' && (
                          <button
                            onClick={() => handleBypassActiveTrip('arrived')}
                            className="w-full bg-[#1A1245] hover:bg-[#2A1D66] text-white px-5 py-3 rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer whitespace-nowrap"
                          >
                            Konfirmasi Tiba
                          </button>
                        )}

                        {tripState === 'arrived' && (
                          <button
                            onClick={() => handleBypassActiveTrip('in_trip')}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer whitespace-nowrap"
                          >
                            Mulai Mengantar
                          </button>
                        )}

                        {tripState === 'in_trip' && (
                          <button
                            onClick={handleConfirmArrivalDestination}
                            className="w-full bg-[#6B4BB5] hover:bg-[#5B3FA0] text-white px-5 py-3 rounded-xl text-xs font-bold transition-all shadow-md animate-pulse cursor-pointer whitespace-nowrap"
                          >
                            Tiba di Tujuan
                          </button>
                        )}

                        {tripState === 'completed' && (
                          <div className="text-center py-2.5 bg-emerald-50 text-emerald-700 border border-emerald-100 px-4 rounded-xl text-[10px] font-bold w-full whitespace-nowrap">
                            ✓ Menunggu Penilaian...
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

            </div>
          </div>
        )}

      </main>

      {/* BID MODAL */}
      {selectedOrderToBid && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full border border-slate-100 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <h3 className="font-display font-bold text-lg text-[#1A1245] border-b border-slate-100 pb-2">Ajukan Negosiasi Tarif</h3>
            
            {bidError && (
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-rose-700 text-xs font-medium">
                {bidError}
              </div>
            )}

            <div className="text-xs text-slate-500 space-y-2">
              <p>Tawaran penumpang Siti Rahma: <span className="font-bold text-[#1A1245]">Rp{selectedOrderToBid.passengerBid.toLocaleString('id-ID')}</span></p>
              <p>Rekomendasi tarif sistem: <span className="font-bold text-[#1A1245]">Rp{selectedOrderToBid.recommendedFare.toLocaleString('id-ID')}</span></p>
              <p>Sistem memperbolehkan Anda menaikkan tarif maksimal <span className="font-bold text-indigo-700">+50%</span> dari harga tawaran penumpang demi keadilan.</p>
            </div>

            <div className="space-y-3 pt-2">
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wide">Ketik Tawaran Tarif (Rupiah)</label>
              
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs font-mono">Rp</span>
                <input
                  type="number"
                  min={selectedOrderToBid.passengerBid}
                  max={Math.round(selectedOrderToBid.passengerBid * 1.5)}
                  step={1000}
                  value={driverBidPrice || ''}
                  onChange={(e) => setDriverBidPrice(Number(e.target.value))}
                  placeholder="Masukkan nominal tawaran..."
                  className="w-full bg-[#F3F2F8] border border-transparent focus:border-[#6B4BB5] rounded-xl pl-10 pr-4 py-3 text-xs font-bold font-mono text-[#1A1245] focus:outline-none"
                />
              </div>
              
              <div className="flex justify-between text-[10px] text-slate-400 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <span>Min: <strong className="text-slate-600">Rp{selectedOrderToBid.passengerBid.toLocaleString('id-ID')}</strong></span>
                <span>Maks (+50%): <strong className="text-indigo-700 font-mono">Rp{Math.round(selectedOrderToBid.passengerBid * 1.5).toLocaleString('id-ID')}</strong></span>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedOrderToBid(null)}
                className="px-4 py-2 border border-slate-200 text-slate-500 rounded-xl text-xs font-bold hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSubmitBid}
                className="px-5 py-2.5 bg-[#1A1245] hover:bg-[#6B4BB5] text-white rounded-xl text-xs font-bold"
              >
                Kirim Penawaran
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING PASSENGER CHAT MODAL */}
      {isPassengerChatOpen && activeOrder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[80vh] animate-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="bg-[#1A1245] text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <img 
                    src={activeOrder.passengerAvatar} 
                    alt={activeOrder.passengerName} 
                    className="w-10 h-10 rounded-full object-cover border-2 border-indigo-500/20"
                  />
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-[#1A1245] rounded-full" />
                </div>
                <div>
                  <h4 className="font-display font-bold text-sm text-white">{activeOrder.passengerName}</h4>
                  <p className="text-[10px] text-indigo-200 font-medium">Dalam Perjalanan • SafeGo VoIP</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                {isPassengerTyping && (
                  <span className="text-[10px] text-emerald-400 animate-pulse font-semibold">
                    Penumpang mengetik...
                  </span>
                )}
                <button 
                  type="button"
                  onClick={() => setIsPassengerChatOpen(false)}
                  className="p-1.5 bg-white/10 hover:bg-white/20 rounded-xl text-slate-300 hover:text-white transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Chat Messages Body */}
            <div className="p-4 flex-1 overflow-y-auto space-y-3 bg-slate-50/50 min-h-[250px] max-h-[350px]">
              {passengerChatMessages.map((msg) => {
                const isDriver = msg.sender === 'driver';
                return (
                  <div 
                    key={msg.id} 
                    className={`flex ${isDriver ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-200`}
                  >
                    <div className={`max-w-[85%] rounded-2xl p-3.5 text-xs shadow-sm ${
                      isDriver 
                        ? 'bg-[#6B4BB5] text-white rounded-tr-none' 
                        : 'bg-white text-slate-800 rounded-tl-none border border-slate-100'
                    }`}>
                      <p className="leading-relaxed">{msg.text}</p>
                      <span className={`text-[8px] mt-1 block text-right font-mono ${
                        isDriver ? 'text-indigo-200' : 'text-slate-400'
                      }`}>
                        {msg.timestamp}
                      </span>
                    </div>
                  </div>
                );
              })}
              {isPassengerTyping && (
                <div className="flex justify-start animate-pulse">
                  <div className="bg-white rounded-2xl rounded-tl-none p-3.5 border border-slate-150 text-[11px] text-slate-500">
                    Sabar ya, penumpang sedang mengetik balasan...
                  </div>
                </div>
              )}
            </div>

            {/* Quick Preset Replies */}
            <div className="p-3 bg-slate-100/50 border-t border-slate-100">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">Pilih Balasan Cepat (Auto Reply):</p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Halo, saya sedang menuju lokasi Anda.",
                  "Saya sudah sampai di titik jemput ya.",
                  "Bisa tolong konfirmasi lokasinya?",
                  "Siap pak/bu, ditunggu ya.",
                  "Hati-hati di jalan."
                ].map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={isPassengerTyping}
                    onClick={() => handleSendPassengerMessage(preset)}
                    className="px-2.5 py-1.5 bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-xl text-[10px] font-medium text-slate-700 hover:text-indigo-700 transition-all shadow-sm cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Form Input Footer */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (passengerTypedMessage.trim() && !isPassengerTyping) {
                  handleSendPassengerMessage(passengerTypedMessage);
                }
              }}
              className="p-4 border-t border-slate-100 bg-white flex items-center gap-2"
            >
              <input 
                type="text"
                value={passengerTypedMessage}
                onChange={(e) => setPassengerTypedMessage(e.target.value)}
                placeholder="Ketik pesan Anda disini..."
                className="flex-1 bg-slate-50 focus:bg-white border border-slate-200 focus:ring-1 focus:ring-[#6B4BB5] focus:border-[#6B4BB5] outline-none text-xs px-4 py-3 rounded-xl transition-all"
                disabled={isPassengerTyping}
              />
              <button
                type="submit"
                disabled={!passengerTypedMessage.trim() || isPassengerTyping}
                className="p-3 bg-[#6B4BB5] hover:bg-[#5B3FA0] disabled:bg-slate-200 text-white rounded-xl transition-all shadow-sm cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

          </div>
        </div>
      )}

      {/* SIMULATED PHONE CALL MODAL */}
      {isCallingPassenger && activeOrder && (
        <div className="fixed inset-0 bg-[#0B0625]/90 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in duration-350">
          <div className="max-w-xs w-full text-center space-y-8 flex flex-col justify-between py-12 h-[500px]">
            <div className="space-y-4">
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1 rounded-full uppercase font-bold tracking-widest">
                SafeGo VoIP Masked Call
              </span>
              <div className="relative mx-auto w-24 h-24 mt-4">
                <img 
                  src={activeOrder.passengerAvatar} 
                  alt={activeOrder.passengerName} 
                  className="w-24 h-24 rounded-full object-cover border-4 border-emerald-500 shadow-xl"
                />
                <span className="absolute -inset-2 rounded-full border-2 border-emerald-500/30 animate-ping" />
              </div>
              <h3 className="text-xl font-display font-black text-white">{activeOrder.passengerName}</h3>
              <p className="text-xs text-slate-400 font-medium">Menghubungi VoIP Masking {activeOrder.passengerPhone}...</p>
            </div>

            <div className="p-4 bg-white/5 rounded-2xl border border-white/10 space-y-1">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Keamanan Terjamin</p>
              <p className="text-[10px] text-slate-500 leading-relaxed">Panggilan ini menggunakan nomor samaran acak untuk melindungi privasi pribadi Anda dan penumpang.</p>
            </div>

            <div className="flex flex-col items-center gap-4">
              <button
                type="button"
                onClick={() => setIsCallingPassenger(false)}
                className="w-16 h-16 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white rounded-full flex items-center justify-center shadow-lg transition-all cursor-pointer"
              >
                <X className="w-6 h-6 stroke-[3]" />
              </button>
              <span className="text-xs text-rose-400 font-bold uppercase tracking-wide">Akhiri Panggilan</span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
