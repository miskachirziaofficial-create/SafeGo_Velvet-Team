import React, { useState, useEffect } from 'react';
import {
  Shield,
  Car,
  ChevronRight,
  MapPin,
  Clock,
  Compass,
  AlertTriangle,
  History,
  PhoneCall,
  User as UserIcon,
  Star,
  Users,
  CheckCircle,
  HelpCircle,
  TrendingUp,
  MessageSquare,
  Volume2,
  Navigation,
  Bike,
  Wallet,
  Coins,
  QrCode,
  Check,
  Phone,
  Send,
  X
} from 'lucide-react';
import { User, RideOrder, DriverBid, HistoricalRide, Complaint } from '../types';
import { calculateCBFScore, updateEWMA, AVATARS } from '../data';
import { MapSimulation } from './MapSimulation';

interface PassengerDashboardProps {
  currentUser: User;
  usersList: User[];
  onUpdateUsers: (users: User[]) => void;
  historicalRides: HistoricalRide[];
  onAddHistoricalRide: (ride: HistoricalRide) => void;
  complaints: Complaint[];
  onAddComplaint: (complaint: Complaint) => void;
  activeOrder: RideOrder | null;
  onSetActiveOrder: (order: RideOrder | null) => void;
  activeBids: DriverBid[];
  onSetActiveBids: (bids: DriverBid[]) => void;
  onLogout: () => void;
}

// Landmarks lookup representing Google Maps API Distance Matrix mapping around UNAIR Kampus C, Surabaya
interface Landmark {
  name: string;
  lat: number;
  lng: number;
}

const LANDMARKS: Landmark[] = [
  { name: 'Rektorat UNAIR Kampus C (Mulyorejo)', lat: -7.2684, lng: 112.7984 },
  { name: 'Galaxy Mall 3 (Dharmahusada)', lat: -7.2652, lng: 112.7842 },
  { name: 'Asrama Mahasiswa UNAIR Kampus C', lat: -7.2695, lng: 112.7995 },
  { name: 'Fakultas Kedokteran Gigi UNAIR (Kampus A)', lat: -7.2638, lng: 112.7583 },
  { name: 'Stasiun Surabaya Gubeng', lat: -7.2654, lng: 112.7519 },
  { name: 'Sentra Kuliner Mulyorejo', lat: -7.2721, lng: 112.7952 },
  { name: 'Kertajaya Indah Regency', lat: -7.2785, lng: 112.7891 },
  { name: 'Apartemen Eastcoast Mansion (Pakuwon)', lat: -7.2612, lng: 112.8065 },
  { name: 'Bandara Juanda (Surabaya)', lat: -7.3794, lng: 112.7872 }
];

const getCoordinates = (locationName: string): { lat: number; lng: number } => {
  const clean = (locationName || '').trim().toLowerCase();
  const found = LANDMARKS.find(l => l.name.toLowerCase() === clean);
  if (found) return { lat: found.lat, lng: found.lng };
  // Fallback: generate deterministic lat/lng from string hash
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = clean.charCodeAt(i) + ((hash << 5) - hash);
  }
  const latOffset = ((Math.abs(hash) % 100) / 4000) * (hash < 0 ? -1 : 1);
  const lngOffset = (((Math.abs(hash) >> 4) % 100) / 4000) * ((hash >> 2) % 2 === 0 ? -1 : 1);
  return { lat: -7.2684 + latOffset, lng: 112.7984 + lngOffset };
};

// Predefined distances to simulate Distance Matrix calculations (in km & minutes)
const getDistanceMatrixMock = (from: string, to: string) => {
  if (!from || !to || from.trim().toLowerCase() === to.trim().toLowerCase()) {
    return { distance: 0.5, duration: 2 };
  }
  
  const p1 = getCoordinates(from);
  const p2 = getCoordinates(to);
  
  // Euclidean distance scaled to km
  const dLat = p1.lat - p2.lat;
  const dLng = p1.lng - p2.lng;
  const degDist = Math.sqrt(dLat * dLat + dLng * dLng);
  
  let distance = degDist * 111;
  if (distance < 0.5) distance = 0.5;
  distance = Math.round(distance * 10) / 10;
  
  const duration = Math.max(2, Math.round(distance * 3 + 3));
  
  return { distance, duration };
};

export const PassengerDashboard: React.FC<PassengerDashboardProps> = ({
  currentUser,
  usersList,
  onUpdateUsers,
  historicalRides,
  onAddHistoricalRide,
  complaints,
  onAddComplaint,
  activeOrder,
  onSetActiveOrder,
  activeBids,
  onSetActiveBids,
  onLogout
}) => {
  // Navigation states: 'home' | 'order_form' | 'waiting' | 'tracking' | 'evaluation' | 'complaint'
  const [view, setView] = useState<'home' | 'order_form' | 'waiting' | 'tracking' | 'evaluation' | 'complaint'>('home');
  
  // SafeGo E-wallet Balance state
  const [walletBalance, setWalletBalance] = useState<number>(() => {
    const saved = localStorage.getItem('safego_balance');
    return saved ? parseInt(saved, 10) : 125000;
  });

  const handleTopUp = () => {
    const amountStr = prompt("Masukkan jumlah isi saldo SafeGo (e-wallet):", "50000");
    if (amountStr) {
      const amount = parseInt(amountStr, 10);
      if (!isNaN(amount) && amount > 0) {
        setWalletBalance(prev => {
          const newVal = prev + amount;
          localStorage.setItem('safego_balance', newVal.toString());
          return newVal;
        });
      }
    }
  };
  
  // Booking Form State
  const [pickup, setPickup] = useState<string>(LANDMARKS[0].name);
  const [destination, setDestination] = useState<string>(LANDMARKS[1].name);
  const [mode, setMode] = useState<'motor' | 'mobil'>('motor');
  const [genderPref, setGenderPref] = useState<'Pria' | 'Wanita' | 'Semua'>('Semua');
  
  // Calculated distance & duration
  const [distance, setDistance] = useState<number>(5.0);
  const [duration, setDuration] = useState<number>(15);
  
  // Pricing states
  const [recommendedFare, setRecommendedFare] = useState<number>(24000);
  const [minimumFare, setMinimumFare] = useState<number>(16800); // recommended - 30%
  const [bidPrice, setBidPrice] = useState<number>(24000);
  const [isEditingBid, setIsEditingBid] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<'wallet' | 'cash' | 'qris'>('wallet');

  // Real-time Driver Bidding Pool Simulation
  const [bidsPool, setBidsPool] = useState<DriverBid[]>([]);
  const [activePoolIndex, setActivePoolIndex] = useState<number>(0);
  const [bidSecondsLeft, setBidSecondsLeft] = useState<number>(5);
  const [isSlidingOut, setIsSlidingOut] = useState<boolean>(false);

  // Waiting simulation state
  const [countdown, setCountdown] = useState<number>(30); // 30 seconds for demo
  const [showAlternativeOption, setShowAlternativeOption] = useState<boolean>(false);
  const [waitingEnded, setWaitingEnded] = useState<boolean>(false);
  const [isDemoSpedUp, setIsDemoSpedUp] = useState<boolean>(true);

  // Tracking states
  const [trackingProgress, setTrackingProgress] = useState<number>(0);
  const [trackingStatus, setTrackingStatus] = useState<'arriving' | 'arrived' | 'in_trip' | 'completed'>('arriving');

  // Evaluation states
  const [rateDriver, setRateDriver] = useState<number>(5);
  const [safetyScore, setSafetyScore] = useState<number>(5);
  const [reviewText, setReviewText] = useState<string>('');
  const [safetyReason, setSafetyReason] = useState<string>('');
  const [evaluationError, setEvaluationError] = useState<string>('');

  // Complaint Form state
  const [complaintTarget, setComplaintTarget] = useState<string>('');
  const [complaintType, setComplaintType] = useState<'Keamanan / Pelecehan' | 'Ketidaknyamanan' | 'Tarif' | 'Lainnya'>('Keamanan / Pelecehan');
  const [complaintDetails, setComplaintDetails] = useState<string>('');
  const [complaintSuccess, setComplaintSuccess] = useState<boolean>(false);

  // Selected driver
  const [selectedBid, setSelectedBid] = useState<DriverBid | null>(null);

  // Live Chat States & Auto-Reply Simulation
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [chatMessages, setChatMessages] = useState<any[]>([
    {
      id: 'msg_init',
      sender: 'driver',
      text: 'Halo Kak, saya driver SafeGo Anda. Saya sedang bersiap menuju lokasi penjemputan ya! Tetap aman dan nyaman bersama kami.',
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [typedMessage, setTypedMessage] = useState<string>('');
  const [isDriverTyping, setIsDriverTyping] = useState<boolean>(false);

  // Send Message Handler with Auto-reply simulation
  const handleSendMessage = (text: string) => {
    if (!text.trim()) return;

    const newMessage = {
      id: `msg_${Date.now()}`,
      sender: 'passenger' as const,
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages(prev => [...prev, newMessage]);
    setTypedMessage('');
    setIsDriverTyping(true);

    setTimeout(() => {
      setIsDriverTyping(false);
      const cleaned = text.toLowerCase();
      let reply = 'Siap Kak, terima kasih konfirmasinya. Perjalanan dijamin aman bersama SafeGo! Saya segera tiba.';

      if (cleaned.includes('baik') || cleaned.includes('oke') || cleaned.includes('ditunggu') || cleaned.includes('ok')) {
        reply = 'Siap Kak! Saya sedang mengarah ke lokasi penjemputan sesuai aplikasi. Mohon ditunggu ya.';
      } else if (cleaned.includes('posisi') || cleaned.includes('di mana') || cleaned.includes('dimana') || cleaned.includes('lokasi')) {
        reply = 'Saya sedang di dekat rute jalan utama Kak, sekitar 2-3 menit lagi sampai ke lokasi penjemputan.';
      } else if (cleaned.includes('plat') || cleaned.includes('mobil') || cleaned.includes('motor') || cleaned.includes('warna')) {
        reply = 'Betul Kak, kendaraan saya sesuai di aplikasi. Saya memakai helm/jaket SafeGo resmi.';
      } else if (cleaned.includes('aman') || cleaned.includes('hati') || cleaned.includes('pelan')) {
        reply = 'Pasti Kak, keselamatan adalah prioritas utama SafeGo. Saya berkendara dengan sangat hati-hati.';
      }

      const driverReply = {
        id: `msg_${Date.now()}_reply`,
        sender: 'driver' as const,
        text: reply,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      };

      setChatMessages(prev => [...prev, driverReply]);
    }, 2000);
  };

  // Recalculate fares whenever pickup, destination, or mode changes
  useEffect(() => {
    const metrics = getDistanceMatrixMock(pickup, destination);
    setDistance(metrics.distance);
    setDuration(metrics.duration);

    // Fare combination formula: Tarif = Biaya Tetap + (Tarif/km * Jarak) + (Tarif/menit * Waktu)
    // Motor rates: fixed = 5000, per_km = 2000, per_minute = 400
    // Mobil rates: fixed = 12000, per_km = 4000, per_minute = 800
    const fixedRate = mode === 'motor' ? 5000 : 12000;
    const kmRate = mode === 'motor' ? 2000 : 4000;
    const minRate = mode === 'motor' ? 400 : 800;

    const baseCost = fixedRate + (kmRate * metrics.distance) + (minRate * metrics.duration);
    const recommended = Math.round(baseCost / 1000) * 1000; // round to nearest thousand
    const absoluteMin = Math.round((recommended * 0.7) / 1000) * 1000; // 30% discount ceiling floor

    setRecommendedFare(recommended);
    setMinimumFare(absoluteMin);
    setBidPrice(recommended); // Default to recommended
  }, [pickup, destination, mode]);

  // Sync state with activeOrder context
  useEffect(() => {
    if (activeOrder) {
      if (activeOrder.status === 'searching' || activeOrder.status === 'negotiating') {
        setView('waiting');
      } else if (['accepted', 'arriving', 'arrived', 'in_trip', 'completed'].includes(activeOrder.status)) {
        // find selected driver
        const b = activeBids.find(bid => bid.driverId === activeOrder.selectedDriverId && bid.status === 'accepted');
        if (b) {
          setSelectedBid(b);
          // Set appropriate tracking phase
          if (activeOrder.status === 'accepted' || activeOrder.status === 'arriving') {
            setTrackingStatus('arriving');
          } else if (activeOrder.status === 'arrived') {
            setTrackingStatus('arrived');
          } else if (activeOrder.status === 'in_trip') {
            setTrackingStatus('in_trip');
          } else if (activeOrder.status === 'completed') {
            setTrackingStatus('completed');
          }
          setView('tracking');
        }
      }
    } else {
      // No active order, go back home if currently in tracking or waiting
      if (view === 'waiting' || view === 'tracking' || view === 'evaluation') {
        setView('home');
      }
    }
  }, [activeOrder]);

  // WAITING countdown simulation
  useEffect(() => {
    if (view !== 'waiting' || !activeOrder) return;

    // Reset wait states
    setCountdown(60); // 60 seconds for demo to allow comparing several drivers
    setShowAlternativeOption(false);
    setWaitingEnded(false);
    setActivePoolIndex(0);

    // Initial driver bids pool generation based on user preferred gender and distance
    const availableDrivers = usersList.filter(
      u => u.role === 'driver' && 
           u.driverDetails?.isOnline && 
           u.driverDetails?.verificationStatus === 'verified' &&
           u.status === 'active'
    );

    // Create realistic bids pool matching the CBF scores (wider pool of up to 6 drivers)
    const generatedPool: DriverBid[] = availableDrivers
      .map((driver, index) => {
        const dist = Math.round((Math.random() * 4 + 1) * 10) / 10; // 1-5km away
        const eta = Math.ceil(dist * 2.5);
        // Bid price can match passenger bid, or up to 30% higher
        const markup = index === 0 ? 0 : index === 1 ? 0.1 : index === 2 ? 0.15 : index === 3 ? 0.2 : 0.3;
        const driverBidPrice = Math.round((bidPrice * (1 + markup)) / 1000) * 1000;

        const cbf = calculateCBFScore(driver, genderPref, dist);

        return {
          id: `bid_${driver.id}_${Date.now()}_${index}`,
          orderId: activeOrder.id,
          driverId: driver.id,
          driverName: driver.name,
          driverAvatar: driver.avatarUrl,
          driverRating: driver.driverDetails?.rating || 4.8,
          driverSafetyScore: driver.driverDetails?.safetyScore || 4.7,
          vehicleModel: driver.driverDetails?.vehicleModel || 'Honda Vario',
          vehiclePlate: driver.driverDetails?.vehiclePlate || 'B 1234 ABC',
          bidPrice: driverBidPrice,
          eta,
          distanceToPickup: dist,
          status: 'pending' as const,
          cbfScore: cbf,
          secondsLeft: 10, // 10 seconds per bid
          isExiting: false,
          driverGender: driver.gender,
        };
      })
      // Filter out gender mismatch
      .filter(b => genderPref === 'Semua' || usersList.find(u => u.id === b.driverId)?.gender === genderPref)
      // Sort with highest CBF score first
      .sort((a, b) => b.cbfScore - a.cbfScore);

    setBidsPool(generatedPool);

    // Track active bids list in a local array and update parent state via onSetActiveBids
    let currentActiveBids: DriverBid[] = [];
    let nextIndexToIntroduce = 0;

    // Introduce the first driver immediately if available
    if (generatedPool.length > 0) {
      const firstBid = { ...generatedPool[0], secondsLeft: 10, isExiting: false };
      currentActiveBids = [firstBid];
      nextIndexToIntroduce = 1;
      onSetActiveBids(currentActiveBids);
    } else {
      onSetActiveBids([]);
    }

    let elapsed = 0;

    const interval = setInterval(() => {
      elapsed += 1;

      // 1. Decrement timer for active bids, or mark them as exiting
      currentActiveBids = currentActiveBids
        .map(bid => {
          if (bid.secondsLeft !== undefined) {
            const nextSec = bid.secondsLeft - 1;
            if (nextSec <= 0) {
              return { ...bid, secondsLeft: 0, isExiting: true };
            }
            return { ...bid, secondsLeft: nextSec };
          }
          return bid;
        });

      // Filter out bids that have finished exiting in the previous tick
      const remainingBids = currentActiveBids.filter(bid => {
        if (bid.isExiting && bid.secondsLeft === 0) {
          return false;
        }
        return true;
      });
      currentActiveBids = remainingBids;

      // 2. Introduce a new driver every 3 seconds if we have more in generatedPool
      if (elapsed % 3 === 0 && nextIndexToIntroduce < generatedPool.length) {
        const nextBid = { ...generatedPool[nextIndexToIntroduce], secondsLeft: 10, isExiting: false };
        currentActiveBids = [...currentActiveBids, nextBid];
        nextIndexToIntroduce += 1;
      }

      // 3. Keep active bids sorted by cbfScore descending so highest match is always first
      currentActiveBids.sort((a, b) => b.cbfScore - a.cbfScore);

      // Update parent activeBids state
      onSetActiveBids([...currentActiveBids]);

      // 4. Update the general lobby countdown
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          setWaitingEnded(true);
          onSetActiveBids([]);
          return 0;
        }
        
        // Show alternative option button at 30 seconds
        if (prev === 31) {
          setShowAlternativeOption(true);
        }

        return prev - 1;
      });

      // If we have introduced all drivers and none are active anymore, end search
      if (nextIndexToIntroduce >= generatedPool.length && currentActiveBids.length === 0) {
        clearInterval(interval);
        setWaitingEnded(true);
      }

    }, 1000);

    return () => clearInterval(interval);
  }, [view, activeOrder]);

  // Real-time tracking animation helper
  useEffect(() => {
    if (view !== 'tracking' || !activeOrder || !selectedBid) return;

    let timer: NodeJS.Timeout;

    if (trackingStatus === 'arriving') {
      // Simulate driver approaching (total 15s in normal speed, or 2s in sped up)
      const intervalMs = isDemoSpedUp ? 500 : 1500;
      const step = isDemoSpedUp ? 0.25 : 0.1;
      timer = setTimeout(() => {
        setTrackingProgress(prev => {
          const next = prev + step;
          if (next >= 1) {
            setTrackingStatus('arrived');
            // update in context
            onSetActiveOrder({ ...activeOrder, status: 'arrived' });
            return 0; // reset progress for next phase
          }
          return next;
        });
      }, intervalMs);
    } else if (trackingStatus === 'arrived') {
      // Sit at pickup for 15 seconds in normal speed, or 2 seconds in sped up
      const waitMs = isDemoSpedUp ? 2000 : 15000;
      timer = setTimeout(() => {
        setTrackingStatus('in_trip');
        onSetActiveOrder({ ...activeOrder, status: 'in_trip' });
      }, waitMs);
    } else if (trackingStatus === 'in_trip') {
      // Simulate traveling (total 15s in normal speed, or 2.5s in sped up)
      const intervalMs = isDemoSpedUp ? 500 : 1500;
      const step = isDemoSpedUp ? 0.2 : 0.1;
      timer = setTimeout(() => {
        setTrackingProgress(prev => {
          const next = prev + step;
          if (next >= 1) {
            setTrackingStatus('completed');
            onSetActiveOrder({ ...activeOrder, status: 'completed' });
            return 1;
          }
          return next;
        });
      }, intervalMs);
    }

    return () => clearTimeout(timer);
  }, [view, trackingStatus, trackingProgress, activeOrder, selectedBid, isDemoSpedUp]);

  // Handle "Apakah Anda ingin mencoba opsi driver lain?" click at 15s
  const handleRequestAlternatives = () => {
    if (!activeOrder) return;
    
    // Generate additional alternative driver offers
    const alternativeDrivers = usersList.filter(
      u => u.role === 'driver' && 
           u.driverDetails?.isOnline && 
           u.driverDetails?.verificationStatus === 'verified' &&
           u.status === 'active' &&
           !activeBids.some(b => b.driverId === u.id) // unique
    );

    const newBids = alternativeDrivers.map((driver) => {
      const dist = Math.round((Math.random() * 6 + 4) * 10) / 10; // Slightly further away 4-10km
      const eta = Math.ceil(dist * 2.8);
      // Alternative drivers might offer cheap/discounted or higher options
      const driverBidPrice = Math.round((bidPrice * 0.95) / 1000) * 1000; // slightly lower
      const cbf = calculateCBFScore(driver, genderPref, dist);

      return {
        id: `bid_${driver.id}_${Date.now()}`,
        orderId: activeOrder.id,
        driverId: driver.id,
        driverName: driver.name,
        driverAvatar: driver.avatarUrl,
        driverRating: driver.driverDetails?.rating || 4.7,
        driverSafetyScore: driver.driverDetails?.safetyScore || 4.6,
        vehicleModel: driver.driverDetails?.vehicleModel || 'Yamaha NMax',
        vehiclePlate: driver.driverDetails?.vehiclePlate || 'B 5555 XYZ',
        bidPrice: driverBidPrice,
        eta,
        distanceToPickup: dist,
        status: 'pending' as const,
        cbfScore: cbf,
        driverGender: driver.gender,
      };
    })
    .filter(b => genderPref === 'Semua' || usersList.find(u => u.id === b.driverId)?.gender === genderPref);

    onSetActiveBids([...activeBids, ...newBids].sort((a, b) => b.cbfScore - a.cbfScore));
    setShowAlternativeOption(false);
  };

  const handleStartOrder = () => {
    setView('order_form');
  };

  const handleCreateOrder = () => {
    if (bidPrice < minimumFare) return; // Validation check

    const newOrder: RideOrder = {
      id: `order_${Date.now()}`,
      passengerId: currentUser.id,
      passengerName: currentUser.name,
      passengerPhone: currentUser.phone,
      passengerAvatar: currentUser.avatarUrl,
      passengerSafetyScore: 4.9, // high mock safety for passenger
      pickup,
      destination,
      distance,
      duration,
      mode,
      genderPreference: genderPref,
      baseFare: recommendedFare,
      recommendedFare,
      minimumFare,
      passengerBid: bidPrice,
      status: 'searching',
      paymentMethod,
      createdAt: new Date().toISOString()
    };

    onSetActiveOrder(newOrder);
    setView('waiting');
  };

  const handleAcceptBid = (bid: DriverBid) => {
    if (!activeOrder) return;
    
    // Mark bid as accepted, others as rejected
    const updatedBids = activeBids.map(b => ({
      ...b,
      status: b.id === bid.id ? ('accepted' as const) : ('rejected' as const)
    }));
    onSetActiveBids(updatedBids);

    // Update order status
    onSetActiveOrder({
      ...activeOrder,
      status: 'arriving',
      selectedDriverId: bid.driverId,
      passengerBid: bid.bidPrice // Price is negotiated to driver's bid price!
    });

    setSelectedBid(bid);
    setTrackingStatus('arriving');
    setTrackingProgress(0);
    setView('tracking');
  };

  const handleCancelOrder = () => {
    onSetActiveOrder(null);
    onSetActiveBids([]);
    setSelectedBid(null);
    setView('home');
  };

  // Submit Ride Evaluation (Stars & Safety Score)
  const handleSubmitEvaluation = () => {
    if (!selectedBid || !activeOrder) return;

    if (safetyScore < 3 && !safetyReason.trim()) {
      setEvaluationError('Wajib menuliskan alasan atau keterangan mengapa Safety Score di bawah 3 (masalah keamanan).');
      return;
    }

    // Process EWMA recalculation for driver in usersList
    const updatedUsers = usersList.map(u => {
      if (u.id === selectedBid.driverId && u.driverDetails) {
        const oldScore = u.driverDetails.safetyScore;
        const newScore = updateEWMA(oldScore, safetyScore);
        
        // Also update standard rating
        const oldRating = u.driverDetails.rating;
        const totalRides = u.driverDetails.totalRides + 1;
        const newRating = Math.round(((oldRating * u.driverDetails.totalRides + rateDriver) / totalRides) * 10) / 10;

        return {
          ...u,
          driverDetails: {
            ...u.driverDetails,
            safetyScore: newScore,
            rating: newRating,
            totalRides
          }
        };
      }
      return u;
    });

    onUpdateUsers(updatedUsers);

    // Create a historical ride
    const newHist: HistoricalRide = {
      id: `hist_ride_${Date.now()}`,
      passengerId: currentUser.id,
      passengerName: currentUser.name,
      driverId: selectedBid.driverId,
      driverName: selectedBid.driverName,
      driverAvatar: selectedBid.driverAvatar,
      mode: activeOrder.mode,
      date: new Date().toISOString().split('T')[0],
      pickup: activeOrder.pickup,
      destination: activeOrder.destination,
      price: activeOrder.passengerBid,
      rating: rateDriver,
      safetyScore: safetyScore,
      reviewText,
      safetyReason: safetyScore < 3 ? safetyReason : undefined
    };

    onAddHistoricalRide(newHist);

    // If safety score is critically low (< 3), auto-generate a complaint for the admin to review
    if (safetyScore < 3) {
      const autoComplaint: Complaint = {
        id: `comp_auto_${Date.now()}`,
        reporterId: currentUser.id,
        reporterName: currentUser.name,
        reporterRole: 'penumpang',
        targetId: selectedBid.driverId,
        targetName: selectedBid.driverName,
        targetRole: 'driver',
        type: 'Keamanan / Pelecehan',
        date: new Date().toISOString(),
        details: `[Laporan Auto-Evaluasi Safety Score ${safetyScore}/5] Alasan: ${safetyReason}. Review Tambahan: ${reviewText || 'Tidak ada'}`,
        status: 'pending'
      };
      onAddComplaint(autoComplaint);
    }

    // Clean up
    onSetActiveOrder(null);
    onSetActiveBids([]);
    setSelectedBid(null);
    setView('home');

    // Reset feedback fields
    setRateDriver(5);
    setSafetyScore(5);
    setReviewText('');
    setSafetyReason('');
    setEvaluationError('');
  };

  // Submit a general complaint
  const handleSubmitComplaint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintTarget.trim() || !complaintDetails.trim()) return;

    const newComp: Complaint = {
      id: `comp_${Date.now()}`,
      reporterId: currentUser.id,
      reporterName: currentUser.name,
      reporterRole: 'penumpang',
      targetId: 'driver_unknown', // representing target
      targetName: complaintTarget,
      targetRole: 'driver',
      type: complaintType,
      date: new Date().toISOString(),
      details: complaintDetails,
      status: 'pending'
    };

    onAddComplaint(newComp);
    setComplaintSuccess(true);
    setComplaintTarget('');
    setComplaintDetails('');
    
    setTimeout(() => {
      setComplaintSuccess(false);
      setView('home');
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-[#FAFAFC] text-slate-800 pb-16 font-sans">
      
      {/* HEADER NAVBAR */}
      <header className="sticky top-0 z-40 bg-[#1A1245] text-white py-4 px-6 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-[#6B4BB5] p-2 rounded-xl flex items-center justify-center">
            <Shield className="w-6 h-6 text-amber-400 fill-amber-400" />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg tracking-tight leading-none">SafeGo</h1>
            <p className="text-[10px] text-indigo-200 mt-1">Perjalanan Aman, Pilihan di Tangan Anda</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 bg-[#2B1E5C] px-3 py-1.5 rounded-full border border-indigo-500/20 text-xs">
            <img src={currentUser.avatarUrl} className="w-5 h-5 rounded-full object-cover" alt={currentUser.name} />
            <span className="font-medium text-slate-100">{currentUser.name} ({currentUser.gender})</span>
          </div>
          <button 
            onClick={onLogout}
            className="text-xs bg-[#6B4BB5] hover:bg-[#5B3FA0] px-3.5 py-1.5 rounded-full font-semibold transition-colors shadow-sm"
          >
            Keluar
          </button>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="max-w-4xl mx-auto px-4 pt-6">
        
        {/* VIEW 1: HOME */}
        {view === 'home' && (
          <div className="space-y-6">
            
            {/* Passenger Identity Welcome Card */}
            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <img 
                  src={currentUser.avatarUrl} 
                  className="w-16 h-16 rounded-full object-cover border-4 border-[#6B4BB5]/10"
                  alt={currentUser.name} 
                />
                <div>
                  <h3 className="font-display font-bold text-[#1A1245] text-xl">Halo, {currentUser.name}!</h3>
                  <p className="text-xs text-slate-500">Siap bepergian dengan proteksi keamanan ganda hari ini?</p>
                </div>
              </div>
              <button
                onClick={handleStartOrder}
                className="w-full md:w-auto bg-[#6B4BB5] hover:bg-[#5B3FA0] hover:scale-[1.02] text-white font-semibold px-6 py-3.5 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#6B4BB5]/20 font-display"
              >
                <Car className="w-5 h-5" />
                Pesan Ojek Sekarang
              </button>
            </div>

            {/* SafeGo E-wallet Balance Card (GoPay style) */}
            <div className="bg-[#1A1245] text-white rounded-3xl p-6 shadow-md flex flex-col sm:flex-row items-center justify-between gap-4 border border-indigo-500/10">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-indigo-500/10 border border-indigo-500/20 text-amber-400 rounded-2xl flex items-center justify-center shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-wallet"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-indigo-200 font-bold">Dompet SafeGo (e-Wallet)</div>
                  <div className="text-xl font-extrabold text-[#E8B84B] font-mono mt-0.5">Rp {walletBalance.toLocaleString('id-ID')}</div>
                </div>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  onClick={handleTopUp}
                  className="flex-1 sm:flex-none bg-[#6B4BB5] hover:bg-[#5B3FA0] text-white font-semibold text-xs px-5 py-3 rounded-2xl transition-all flex items-center justify-center gap-1.5 shadow-md"
                >
                  <span className="text-sm font-bold">+</span> Top Up Saldo
                </button>
                <div className="text-[11px] text-emerald-400 font-bold bg-emerald-500/10 px-3 py-2 rounded-xl border border-emerald-500/20 text-center">
                  Metode Pembayaran Utama
                </div>
              </div>
            </div>

            {/* Quick Banner About SafeGo */}
            <section className="bg-gradient-to-br from-[#1A1245] to-[#2B1E5C] text-white rounded-3xl p-6 shadow-xl relative overflow-hidden">
              <div className="absolute -right-10 -bottom-10 opacity-10">
                <Shield className="w-56 h-56 text-white" />
              </div>
              <div className="relative z-10 max-w-xl">
                <span className="inline-block bg-[#E8B84B] text-[#1A1245] text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider mb-3">
                  Inovasi Keamanan Ojek Online
                </span>
                <h2 className="font-display font-bold text-2xl tracking-tight leading-tight mb-2">
                  Kenapa Harus Pilih SafeGo?
                </h2>
                <p className="text-sm text-indigo-100 leading-relaxed">
                  SafeGo adalah pelopor layanan ojek online yang menempatkan kendali penuh keselamatan di tangan penumpang. Kami memadukan kecerdasan algoritma matchmaking dengan transparansi tawar-menawar harga yang adil.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                  <div className="flex items-start gap-2.5 bg-white/10 p-3 rounded-2xl">
                    <Shield className="w-5 h-5 text-[#E8B84B] fill-[#E8B84B] shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold text-white">Safety Score EWMA</h4>
                      <p className="text-[10px] text-indigo-100">Penilaian keselamatan yang diperbarui berkala khusus mendeteksi perilaku berkendara berbahaya.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 bg-white/10 p-3 rounded-2xl">
                    <Users className="w-5 h-5 text-indigo-300 shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold text-white">Preferensi Gender</h4>
                      <p className="text-[10px] text-indigo-100">Saring pengemudi berdasarkan jenis kelamin untuk kenyamanan penuh selama perjalanan Anda.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 bg-white/10 p-3 rounded-2xl">
                    <TrendingUp className="w-5 h-5 text-indigo-300 shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold text-white">Tawar-menawar Adil</h4>
                      <p className="text-[10px] text-indigo-100">Negosiasi tarif secara langsung di aplikasi dengan batasan batas minimum yang melindungi driver.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 bg-white/10 p-3 rounded-2xl">
                    <CheckCircle className="w-5 h-5 text-indigo-300 shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold text-white">Nomor Telepon Disamarkan</h4>
                      <p className="text-[10px] text-indigo-100">Panggilan telepon dan pesan terenkripsi, nomor asli Anda tidak akan pernah bocor ke pengemudi.</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Steps Guide Section */}
            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
              <h3 className="font-display font-bold text-[#1A1245] text-lg mb-4">Cara Kerja SafeGo</h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {[
                  { step: '1', title: 'Moda & Lokasi', desc: 'Pilih Motor/Mobil serta titik tujuan.' },
                  { step: '2', title: 'Atur Gender', desc: 'Atur saringan gender driver.' },
                  { step: '3', title: 'Tawar Harga', desc: 'Ajukan penawaran di atas tarif minimum.' },
                  { step: '4', title: 'Pilih Driver', desc: 'CBF menyusun driver teraman teratas.' },
                  { step: '5', title: 'Beri Rating', desc: 'Pisahkan rating layanan & keselamatan.' }
                ].map((s, idx) => (
                  <div key={idx} className="bg-[#F3F2F8] p-3.5 rounded-2xl text-center flex flex-col items-center">
                    <span className="w-6 h-6 rounded-full bg-[#6B4BB5] text-white flex items-center justify-center text-xs font-bold mb-2">
                      {s.step}
                    </span>
                    <h4 className="text-xs font-bold text-[#1A1245]">{s.title}</h4>
                    <p className="text-[9px] text-slate-500 mt-1">{s.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Travel History Section */}
            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-[#5B3FA0]" />
                  <h3 className="font-display font-bold text-[#1A1245] text-lg">Riwayat Perjalanan Anda</h3>
                </div>
                <span className="text-xs text-slate-400 font-medium">Menampilkan {historicalRides.filter(r => r.passengerId === currentUser.id).length} Riwayat terakhir</span>
              </div>

              <div className="space-y-3">
                {historicalRides.filter(r => r.passengerId === currentUser.id).length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-xs">
                    Belum ada riwayat perjalanan. Mulai pesan perjalanan pertama Anda!
                  </div>
                ) : (
                  historicalRides
                    .filter(r => r.passengerId === currentUser.id)
                    .slice()
                    .reverse()
                    .map((ride) => (
                      <div key={ride.id} className="border border-slate-100 rounded-2xl p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="bg-[#1A1245]/5 p-3 rounded-2xl text-[#1A1245]">
                            {ride.mode === 'motor' ? (
                              <Navigation className="w-5 h-5 text-[#6B4BB5]" />
                            ) : (
                              <Car className="w-5 h-5 text-[#6B4BB5]" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-[#1A1245]">{ride.destination}</span>
                              <span className="text-[10px] bg-slate-100 text-slate-500 font-semibold px-2 py-0.5 rounded-full uppercase">
                                {ride.mode}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-400 mt-0.5">Driver: {ride.driverName} • {ride.date}</p>
                            
                            {/* Star and Safety Shield Display */}
                            <div className="flex items-center gap-3 mt-1.5">
                              <span className="flex items-center gap-0.5 text-[10px] text-amber-600 font-bold">
                                <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                {ride.rating}/5 Rating
                              </span>
                              <span className="flex items-center gap-0.5 text-[10px] text-amber-700 font-bold">
                                <Shield className="w-3 h-3 fill-[#E8B84B] text-[#E8B84B]" />
                                {ride.safetyScore}/5 Safety Score
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="text-xs font-mono font-bold text-[#1A1245]">
                            Rp{ride.price.toLocaleString('id-ID')}
                          </span>
                          <p className="text-[9px] text-emerald-600 font-semibold mt-0.5">Lunas</p>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>



          </div>
        )}

        {/* VIEW 2: BOOKING ORDER FORM */}
        {view === 'order_form' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="font-display font-bold text-[#1A1245] text-xl">Buat Pesanan Perjalanan</h3>
              <button 
                onClick={() => setView('home')}
                className="text-xs text-slate-500 hover:text-[#6B4BB5] font-semibold"
              >
                Kembali ke Beranda
              </button>
            </div>

            {/* Map Simulation preview */}
            <div>
              <p className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wide">Peta Navigasi SafeGo</p>
              <MapSimulation status="idle" mode={mode} pickup={pickup} destination={destination} />
            </div>

            {/* Form Fields Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Left Column: Route, Mode, and Preferences */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Titik Penjemputan</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3.5 w-4 h-4 text-emerald-500" />
                    <input
                      type="text"
                      list="pickup-landmarks"
                      value={pickup}
                      onChange={(e) => setPickup(e.target.value)}
                      placeholder="Ketik lokasi penjemputan..."
                      className="w-full bg-[#F3F2F8] border border-transparent hover:border-slate-300 focus:border-[#6B4BB5] rounded-2xl pl-10 pr-4 py-3 text-sm font-semibold text-[#1A1245] focus:outline-none transition-all"
                    />
                    <datalist id="pickup-landmarks">
                      {LANDMARKS.map(l => (
                        <option key={l.name} value={l.name} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Titik Tujuan</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3.5 w-4 h-4 text-rose-500" />
                    <input
                      type="text"
                      list="destination-landmarks"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      placeholder="Ketik lokasi tujuan..."
                      className="w-full bg-[#F3F2F8] border border-transparent hover:border-slate-300 focus:border-[#6B4BB5] rounded-2xl pl-10 pr-4 py-3 text-sm font-semibold text-[#1A1245] focus:outline-none transition-all"
                    />
                    <datalist id="destination-landmarks">
                      {LANDMARKS.map(l => (
                        <option key={l.name} value={l.name} />
                      ))}
                    </datalist>
                  </div>
                  {pickup === destination && (
                    <p className="text-[10px] text-rose-500 mt-1">⚠️ Lokasi jemput dan tujuan tidak boleh sama.</p>
                  )}
                </div>

                {/* Mode Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Pilihan Moda Transportasi</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setMode('motor')}
                      className={`p-4 rounded-2xl border text-center flex flex-col items-center justify-center gap-1.5 transition-all ${
                        mode === 'motor'
                          ? 'bg-[#6B4BB5]/5 border-[#6B4BB5] text-[#6B4BB5]'
                          : 'bg-white border-slate-100 hover:border-slate-300 text-slate-500'
                      }`}
                    >
                      <Bike className="w-5 h-5" />
                      <div>
                        <p className="text-xs font-bold font-display">SafeGo Motor</p>
                        <p className="text-[9px] opacity-80 mt-0.5">Praktis & Terbuka</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMode('mobil')}
                      className={`p-4 rounded-2xl border text-center flex flex-col items-center justify-center gap-1.5 transition-all ${
                        mode === 'mobil'
                          ? 'bg-[#6B4BB5]/5 border-[#6B4BB5] text-[#6B4BB5]'
                          : 'bg-white border-slate-100 hover:border-slate-300 text-slate-500'
                      }`}
                    >
                      <Car className="w-5 h-5" />
                      <div>
                        <p className="text-xs font-bold font-display">SafeGo Mobil</p>
                        <p className="text-[9px] opacity-80 mt-0.5">Nyaman & Teduh</p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Driver Gender Preferences */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#5B3FA0]" />
                    Saring Berdasarkan Gender Pengemudi
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {['Semua', 'Pria', 'Wanita'].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGenderPref(g as any)}
                        className={`py-2 px-3 rounded-xl border text-center text-xs font-bold transition-all ${
                          genderPref === g
                            ? 'bg-[#1A1245] text-white border-[#1A1245]'
                            : 'bg-white border-slate-100 hover:border-slate-300 text-slate-600'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                  <p className="text-[9px] text-slate-400 mt-1.5">
                    *Penumpang wanita sangat disarankan memilih penyaringan pengemudi Wanita untuk menambah rasa aman ekstra.
                  </p>
                </div>
              </div>

              {/* Right Column: Google Maps Matrix & Fair Bargaining Fare Calculator */}
              <div className="bg-[#F3F2F8] p-5 rounded-3xl space-y-4">
                <div className="border-b border-slate-200/60 pb-3">
                  <h4 className="text-xs font-bold text-[#1A1245] uppercase tracking-wider">Hasil Penghitungan Rute Realistis</h4>
                  <p className="text-[10px] text-slate-400">Terintegrasi dengan simulasi Google Maps Distance Matrix API</p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="bg-white p-3 rounded-2xl shadow-sm">
                    <Compass className="w-4 h-4 text-[#6B4BB5] mx-auto mb-1" />
                    <span className="text-xs text-slate-400">Total Jarak</span>
                    <p className="text-sm font-bold font-mono text-[#1A1245] mt-0.5">{distance} km</p>
                  </div>

                  <div className="bg-white p-3 rounded-2xl shadow-sm">
                    <Clock className="w-4 h-4 text-[#6B4BB5] mx-auto mb-1" />
                    <span className="text-xs text-slate-400">Estimasi Waktu</span>
                    <p className="text-sm font-bold font-mono text-[#1A1245] mt-0.5">{duration} menit</p>
                  </div>
                </div>

                {/* Price Bargaining input */}
                <div className="border-t border-slate-200/60 pt-4 space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold mb-1">
                      <span className="text-slate-500">Rekomendasi Tarif</span>
                      <span className="text-[#1A1245]">Rp{recommendedFare.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-500">Batas Minimum Tawar (-30%)</span>
                      <span className="text-slate-400">Rp{minimumFare.toLocaleString('id-ID')}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#1A1245] mb-1.5 uppercase">Tentukan Harga Tawaran Anda</label>
                    
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min={minimumFare}
                          max={recommendedFare + 20000}
                          step={1000}
                          value={Math.max(minimumFare, bidPrice)}
                          onChange={(e) => setBidPrice(Number(e.target.value))}
                          className="flex-1 accent-[#6B4BB5] cursor-pointer"
                        />
                        {isEditingBid ? (
                          <div className="w-28 shrink-0 bg-[#1A1245] text-white font-mono font-bold text-sm px-2 py-1.5 rounded-xl text-center shadow-md flex items-center justify-center border border-indigo-500/30">
                            <span className="text-slate-400 text-xs mr-0.5">Rp</span>
                            <input
                              type="number"
                              value={bidPrice || ''}
                              min={minimumFare}
                              onChange={(e) => setBidPrice(Number(e.target.value))}
                              onBlur={() => {
                                setIsEditingBid(false);
                                if (!bidPrice || bidPrice < minimumFare) {
                                  setBidPrice(minimumFare);
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  setIsEditingBid(false);
                                  if (!bidPrice || bidPrice < minimumFare) {
                                    setBidPrice(minimumFare);
                                  }
                                }
                              }}
                              autoFocus
                              className="w-full bg-transparent text-white focus:outline-none font-mono text-center"
                              style={{ appearance: 'textfield', WebkitAppearance: 'none', MozAppearance: 'textfield' }}
                            />
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setIsEditingBid(true)}
                            className="w-28 shrink-0 bg-[#1A1245] hover:bg-[#2B1E5C] text-white font-mono font-bold text-sm px-3 py-2 rounded-xl text-center shadow-md transition-all cursor-pointer select-none border border-transparent hover:border-indigo-400/20"
                            title="Klik untuk mengetik harga kustom"
                          >
                            Rp{bidPrice.toLocaleString('id-ID')}
                          </button>
                        )}
                      </div>
                    </div>
                    
                    {bidPrice < minimumFare ? (
                      <p className="text-[10px] text-rose-500 mt-1.5 font-semibold">
                        ❌ Penawaran harga terlalu rendah! Batas tawar minimum adalah Rp{minimumFare.toLocaleString('id-ID')}.
                      </p>
                    ) : (
                      <p className="text-[10px] text-slate-400 mt-1.5 font-medium">
                        *Anda dapat menaikkan harga di atas tarif rekomendasi untuk mendapatkan pengemudi lebih cepat di jam sibuk.
                      </p>
                    )}
                  </div>

                  {/* METODE PEMBAYARAN */}
                  <div className="border-t border-slate-150 pt-4 mt-2">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-2.5">
                      Pilih Metode Pembayaran
                    </label>
                    <div className="grid grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('wallet')}
                        className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                          paymentMethod === 'wallet'
                            ? 'border-[#6B4BB5] bg-[#6B4BB5]/5 text-[#6B4BB5] font-bold shadow-sm shadow-[#6B4BB5]/10 scale-[1.02]'
                            : 'border-slate-200/60 bg-white text-slate-500 hover:border-slate-300'
                        }`}
                      >
                        <Wallet className={`w-4 h-4 mb-1.5 ${paymentMethod === 'wallet' ? 'text-[#6B4BB5]' : 'text-slate-400'}`} />
                        <span className="text-[10px] leading-tight font-sans">SafeGo Wallet</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod('cash')}
                        className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                          paymentMethod === 'cash'
                            ? 'border-[#6B4BB5] bg-[#6B4BB5]/5 text-[#6B4BB5] font-bold shadow-sm shadow-[#6B4BB5]/10 scale-[1.02]'
                            : 'border-slate-200/60 bg-white text-slate-500 hover:border-slate-300'
                        }`}
                      >
                        <Coins className={`w-4 h-4 mb-1.5 ${paymentMethod === 'cash' ? 'text-[#6B4BB5]' : 'text-slate-400'}`} />
                        <span className="text-[10px] leading-tight font-sans">Cash / Tunai</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod('qris')}
                        className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                          paymentMethod === 'qris'
                            ? 'border-[#6B4BB5] bg-[#6B4BB5]/5 text-[#6B4BB5] font-bold shadow-sm shadow-[#6B4BB5]/10 scale-[1.02]'
                            : 'border-slate-200/60 bg-white text-slate-500 hover:border-slate-300'
                        }`}
                      >
                        <QrCode className={`w-4 h-4 mb-1.5 ${paymentMethod === 'qris' ? 'text-[#6B4BB5]' : 'text-slate-400'}`} />
                        <span className="text-[10px] leading-tight font-sans">QRIS</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Form actions */}
            <div className="flex items-center gap-3 pt-4 border-t border-slate-100 justify-end">
              <button
                type="button"
                onClick={() => setView('home')}
                className="px-5 py-3 border border-slate-200 text-slate-500 hover:bg-slate-50 font-bold text-xs rounded-2xl transition-all"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleCreateOrder}
                disabled={bidPrice < minimumFare || pickup === destination}
                className={`px-6 py-3.5 font-display font-bold text-xs rounded-2xl shadow-lg transition-all ${
                  bidPrice < minimumFare || pickup === destination
                    ? 'bg-slate-100 text-slate-300 shadow-none cursor-not-allowed'
                    : 'bg-[#6B4BB5] hover:bg-[#5B3FA0] text-white shadow-[#6B4BB5]/20 hover:scale-[1.02]'
                }`}
              >
                Kirim Order
              </button>
            </div>
          </div>
        )}

        {/* VIEW 3: WAITING FOR OFFERS */}
        {view === 'waiting' && activeOrder && (
          <div className="space-y-6">
            
            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <span className="inline-flex items-center gap-1 text-[10px] bg-indigo-50 border border-indigo-100 text-[#5B3FA0] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider mb-1">
                    Lobi Negosiasi Tarif
                  </span>
                  <h3 className="font-display font-bold text-[#1A1245] text-xl">Menunggu Pengemudi Memberi Penawaran</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Pesanan Anda telah disiarkan ke pengemudi {genderPref !== 'Semua' ? `berjenis kelamin ${genderPref}` : ''} di sekitar lokasi.</p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="bg-slate-50 border border-slate-200/60 p-2 rounded-xl text-center shrink-0">
                    <p className="text-[8px] text-slate-400 font-bold uppercase">Waktu Tersisa</p>
                    <p className="text-base font-mono font-bold text-rose-600 leading-none">{countdown}s</p>
                  </div>
                  
                  {/* Cancel Request Button */}
                  <button
                    onClick={handleCancelOrder}
                    className="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-100 px-3 py-2 rounded-xl text-xs font-bold transition-colors"
                  >
                    Batalkan Order
                  </button>
                </div>
              </div>

              {/* Live Map with active radar */}
              <MapSimulation status="searching" mode={mode} pickup={pickup} destination={destination} />

              {/* Waiting Info Status Bar */}
              <div className="flex items-center justify-between bg-[#F3F2F8] p-3 rounded-2xl">
                <div className="text-[11px] font-semibold text-[#1A1245]">
                  Titik Jemput: <span className="font-normal text-slate-500">{pickup}</span>
                </div>
                <div className="text-[11px] font-semibold text-[#1A1245]">
                  Tujuan: <span className="font-normal text-slate-500">{destination}</span>
                </div>
                <div className="text-[11px] font-mono font-bold text-[#6B4BB5]">
                  Tawaran Anda: Rp{bidPrice.toLocaleString('id-ID')}
                </div>
              </div>
            </div>

            {/* Middle Wait Trigger: Alternative Driver Option */}
            {showAlternativeOption && (
              <div className="bg-indigo-50 border border-indigo-100 rounded-3xl p-5 flex flex-col md:flex-row items-center justify-between gap-4 animate-bounce">
                <div>
                  <h4 className="text-xs font-bold text-indigo-950 uppercase tracking-wider mb-1">Mencari lebih banyak pilihan?</h4>
                  <p className="text-xs text-indigo-800">Sistem mendeteksi ada pengemudi lain di zona sekunder. Ingin melihat tawaran mereka?</p>
                </div>
                <button
                  onClick={handleRequestAlternatives}
                  className="bg-[#6B4BB5] hover:bg-[#5B3FA0] text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-md"
                >
                  Iya, Tampilkan Driver Lain
                </button>
              </div>
            )}

            {/* DRIVERS BIDDING LIST */}
            <div className="space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide">
                  Daftar Penawaran Pengemudi (Rekomendasi CBF Teratas)
                </h4>
                {activeBids.length > 0 && !waitingEnded && (
                  <span className="text-[10px] bg-indigo-500/10 text-indigo-700 px-2.5 py-1 rounded-full font-bold font-mono animate-pulse">
                    {activeBids.length} Driver Menawarkan
                  </span>
                )}
              </div>

              {activeBids.length === 0 || waitingEnded ? (
                <div className="bg-white rounded-2xl p-8 border border-slate-100 text-center text-slate-400 text-xs shadow-sm animate-in fade-in duration-300">
                  {waitingEnded 
                    ? "Driver telah meninggalkan lobi penawaran."
                    : "Menunggu penawaran pertama masuk dari pengemudi..."}
                </div>
              ) : (
                activeBids.map((bid) => {
                  const secondsLeft = bid.secondsLeft !== undefined ? bid.secondsLeft : 10;
                  const isExiting = bid.isExiting || false;
                  const isRecommended = bid.cbfScore >= 80;
                  return (
                    <div 
                      key={bid.id} 
                      className={`bg-white rounded-3xl p-5 border shadow-sm transition-all duration-500 transform ${
                        isExiting 
                          ? 'opacity-0 translate-x-full scale-95 pointer-events-none' 
                          : 'opacity-100 translate-x-0 scale-100 animate-in slide-in-from-right duration-500'
                      } flex flex-col items-stretch gap-4 ${
                        isRecommended ? 'border-[#6B4BB5] bg-gradient-to-r from-white to-[#6B4BB5]/5' : 'border-slate-100'
                      }`}
                    >
                      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        {/* Driver info details */}
                        <div className="flex items-start gap-3.5">
                          <img 
                            src={bid.driverAvatar} 
                            alt={bid.driverName} 
                            className="w-12 h-12 rounded-full object-cover border-2 border-slate-200"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-display font-bold text-base text-[#1A1245]">{bid.driverName}</span>
                              
                              {/* Recommended tag based on CBF scoring match */}
                              {isRecommended && (
                                <span className="text-[8px] bg-[#6B4BB5] text-white font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                                  Rekomendasi SafeGo
                                </span>
                              )}
                            </div>
                            
                            <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                              {bid.vehicleModel} • <span className="font-mono font-semibold text-slate-600">{bid.vehiclePlate}</span>
                            </p>

                            {/* Dual Metrics indicators: general rating & Safety Score */}
                            <div className="flex items-center gap-3 mt-2">
                              <span className="flex items-center gap-0.5 text-[11px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-100/50">
                                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                                {bid.driverRating.toFixed(1)}
                              </span>

                              {/* SPECIAL SAFETY SCORE GUARD */}
                              <span className="flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50/50 px-2 py-0.5 rounded-lg border border-amber-200/40">
                                <Shield className="w-3.5 h-3.5 fill-[#E8B84B] text-[#E8B84B]" />
                                Safety Score: {bid.driverSafetyScore.toFixed(1)}
                              </span>
                              
                              {/* Match rating */}
                              <span className="text-[9px] font-mono text-[#6B4BB5] bg-[#6B4BB5]/5 px-1.5 py-0.5 rounded">
                                Match: {bid.cbfScore}%
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Driver trip stats & Bargained Price */}
                        <div className="flex items-center justify-between w-full md:w-auto gap-6 border-t md:border-t-0 border-slate-100 pt-3 md:pt-0">
                          <div className="text-left md:text-right font-mono">
                            <p className="text-[9px] text-slate-400 font-sans">Jarak & ETA</p>
                            <p className="text-xs font-bold text-[#1A1245]">{bid.distanceToPickup} km ({bid.eta} mnt)</p>
                          </div>

                          <div className="text-right">
                            <p className="text-[9px] text-slate-400 font-sans">Penawaran Tarif</p>
                            <p className="text-lg font-bold font-mono text-[#1A1245]">
                              Rp{bid.bidPrice.toLocaleString('id-ID')}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleAcceptBid(bid)}
                            className="bg-[#1A1245] hover:bg-[#6B4BB5] text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all hover:scale-[1.03] shadow-md shadow-indigo-950/10 cursor-pointer"
                          >
                            Terima Penawaran
                          </button>
                        </div>
                      </div>

                      {/* Visual timer countdown bar */}
                      <div className="space-y-1 mt-1">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-slate-400 font-medium">Penawaran dari {bid.driverName}</span>
                          <span className="text-amber-600 font-bold font-mono">Segera terima dalam {secondsLeft} detik</span>
                        </div>
                        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-amber-500 h-full transition-all duration-1000 ease-linear rounded-full" 
                            style={{ width: `${(secondsLeft / 10) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Custom Popup Modal for Waiting Ended / No Matching Driver */}
            {waitingEnded && (
              <div className="fixed inset-0 bg-[#1A1245]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-300">
                <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 text-center space-y-4 transform transition-all duration-300 scale-100">
                  <div className="w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center mx-auto text-rose-500">
                    <AlertTriangle className="w-6 h-6 animate-bounce" />
                  </div>
                  
                  <div className="space-y-1">
                    <h3 className="font-display font-bold text-[#1A1245] text-lg">
                      Tidak Menemukan Driver yang Cocok?
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Sistem kami belum menemukan penawaran pengemudi yang memenuhi preferensi Anda. Anda dapat mencoba salah satu solusi alternatif di bawah ini.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setGenderPref('Semua');
                        setView('order_form');
                      }}
                      className="w-full bg-white border border-slate-200 hover:border-slate-300 text-slate-700 py-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                    >
                      <Users className="w-4 h-4 text-slate-400" />
                      Ganti Gender ke 'Semua'
                    </button>
                    
                    <button
                      type="button"
                      onClick={() => {
                        setBidPrice(prev => Math.round((prev * 1.15) / 1000) * 1000);
                        setView('order_form');
                      }}
                      className="w-full bg-[#1A1245] hover:bg-[#2B1E5C] text-white py-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer"
                    >
                      <TrendingUp className="w-4 h-4 text-indigo-300" />
                      Naikkan Tawaran Tarif +15%
                    </button>
                    
                    <button
                      type="button"
                      onClick={() => {
                        setView('order_form');
                        setTimeout(() => {
                          setView('waiting');
                        }, 50);
                      }}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer"
                    >
                      <Clock className="w-4 h-4 text-emerald-200" />
                      Perpanjang Waktu Tunggu
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

          {/* VIEW 4: LIVE TRACKING */}
          {view === 'tracking' && activeOrder && selectedBid && (
          <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300">
            
            {/* Header Card & Demo Bypass Controls */}
            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[9px] font-bold bg-[#E8B84B] text-[#1A1245] px-2.5 py-0.5 rounded-full uppercase tracking-wider mb-1 inline-block">
                    Keamanan Perjalanan Terjamin
                  </span>
                  <h3 className="font-display font-bold text-[#1A1245] text-xl leading-snug">
                    {trackingStatus === 'arriving' ? 'Pengemudi Sedang Menjemput Anda' : trackingStatus === 'arrived' ? 'Pengemudi Sudah Tiba di Titik Jemput!' : 'Perjalanan Anda Sedang Berlangsung'}
                  </h3>
                </div>

                {/* Bypass Manual Controls for Demo */}
                <div className="bg-slate-50 p-1.5 rounded-2xl flex items-center gap-1.5 border border-slate-200 shrink-0">
                  <span className="text-[8px] font-bold text-slate-400 mr-1 uppercase hidden sm:inline">Bypass:</span>
                  <button
                    onClick={() => {
                      setTrackingStatus('in_trip');
                      setTrackingProgress(0);
                      onSetActiveOrder({ ...activeOrder, status: 'in_trip' });
                    }}
                    className={`px-2 py-1 rounded-lg text-[9px] font-bold transition-all ${
                      trackingStatus === 'in_trip' ? 'bg-[#6B4BB5] text-white' : 'bg-white text-slate-600 border border-slate-100 hover:bg-slate-100'
                    }`}
                  >
                    In Trip
                  </button>
                  <button
                    onClick={() => {
                      setTrackingStatus('completed');
                      setTrackingProgress(1.0);
                      onSetActiveOrder({ ...activeOrder, status: 'completed' });
                    }}
                    className="px-2 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-[9px] font-bold hover:bg-emerald-100"
                  >
                    Selesai
                  </button>
                  <button
                    onClick={() => setIsDemoSpedUp(!isDemoSpedUp)}
                    className="p-1 rounded-lg hover:bg-slate-200 text-slate-500"
                    title="Percepat Simulasi"
                  >
                    <Volume2 className={`w-3.5 h-3.5 ${isDemoSpedUp ? 'text-emerald-600' : 'text-slate-400'}`} />
                  </button>
                </div>
              </div>

              {/* Progress HUD Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-semibold text-slate-500">
                  <span className="truncate max-w-[150px]">{pickup}</span>
                  <span className="text-slate-400 shrink-0">Jarak Tempuh {distance} km</span>
                  <span className="truncate max-w-[150px] text-right">{destination}</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden relative border border-slate-200/50">
                  <div 
                    className="h-full bg-[#5B3FA0] transition-all duration-500 ease-out"
                    style={{ width: `${trackingStatus === 'arriving' ? trackingProgress * 30 : trackingStatus === 'arrived' ? 30 : 30 + trackingProgress * 70}%` }}
                  ></div>
                </div>
              </div>

              {/* Live animated SVG winding-road Map */}
              <MapSimulation 
                status={activeOrder.status} 
                mode={mode} 
                driverLocationProgress={trackingProgress}
                driverName={selectedBid.driverName}
                driverPlate={selectedBid.vehiclePlate}
                pickup={activeOrder.pickup}
                destination={activeOrder.destination}
              />
            </div>

            {/* SafeGo Perjalanan Aktif Driver Info & Timeline Card (Screenshot 2 adaptation) */}
            <div className="border border-emerald-500/20 rounded-3xl overflow-hidden shadow-sm bg-[#fafbfe]">
              {/* SafeGo Perjalanan Aktif Header */}
              <div className="bg-[#059669] text-white p-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/10 rounded-xl">
                    <Navigation className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h4 className="font-display font-bold text-base text-white">SafeGo Perjalanan Aktif</h4>
                    <p className="text-[10px] text-emerald-100/90 font-medium tracking-wide uppercase">
                      {mode === 'car' ? '🚗 ANDA DALAM PERJALANAN (SAFEGO MOBIL)' : '🏍️ ANDA DALAM PERJALANAN (SAFEGO MOTOR)'}
                    </p>
                  </div>
                </div>
                <div className="bg-white text-[#059669] font-display font-bold px-4 py-2 rounded-2xl shadow-sm text-sm shrink-0">
                  Rp {activeOrder.passengerBid.toLocaleString('id-ID')}
                </div>
              </div>

              {/* Inside-card content */}
              <div className="p-6 bg-white space-y-6">
                {/* Driver Profile Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                  <div className="flex items-center gap-4">
                    <img 
                      src={selectedBid.driverAvatar} 
                      alt={selectedBid.driverName} 
                      className="w-14 h-14 rounded-full object-cover border-2 border-emerald-100 shadow-sm shrink-0"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-bold text-[#1A1245] text-lg">{selectedBid.driverName}</span>
                        
                        {/* Gender Badge with Flower symbol */}
                        <span className={`px-2.5 py-0.5 text-[9px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1 ${
                          selectedBid.driverGender === 'Wanita' 
                            ? 'bg-rose-50 text-rose-600 border border-rose-150' 
                            : 'bg-blue-50 text-blue-600 border border-blue-150'
                        }`}>
                          {selectedBid.driverGender === 'Wanita' ? '🌸 Driver Perempuan' : '👤 Driver Laki-laki'}
                        </span>

                        {/* Vehicle Mode Badge */}
                        <span className="bg-indigo-50 text-indigo-600 border border-indigo-150 px-2.5 py-0.5 text-[9px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1">
                          {mode === 'car' ? '🚗 Mobil' : '🏍️ Motor'}
                        </span>
                      </div>

                      <p className="text-xs text-slate-500 font-medium">
                        {selectedBid.vehicleModel} • <span className="font-mono font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">{selectedBid.vehiclePlate}</span>
                      </p>

                      <div className="flex items-center gap-2.5 text-xs text-slate-500">
                        <span className="flex items-center gap-0.5 font-bold text-amber-600">
                          ★ {selectedBid.driverRating.toFixed(2)}
                        </span>
                        <span className="text-slate-300">|</span>
                        <span className="flex items-center gap-1 font-bold text-[#059669]">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                          Safety Score: {selectedBid.driverSafetyScore.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Contact Actions */}
                  <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                    <button
                      type="button"
                      onClick={() => alert(`Simulasi Panggilan Telepon Darurat Terenkripsi ke ${selectedBid.driverName} sedang menghubungkan...`)}
                      className="flex-1 sm:flex-initial bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                    >
                      <Phone className="w-4 h-4 text-slate-500" />
                      Telepon
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsChatOpen(true)}
                      className="flex-1 sm:flex-initial bg-blue-600 hover:bg-blue-700 text-white py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                      Chat Aktif
                    </button>
                  </div>
                </div>

                {/* Section 2: PROSES LACAK PERJALANAN */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                    <span>Proses Lacak Perjalanan</span>
                    <span className="text-[#059669] bg-emerald-50 px-2 py-0.5 rounded-md font-mono">
                      Jarak Tempuh: {distance} KM
                    </span>
                  </div>

                  {/* Vertical Timeline */}
                  <div className="relative pl-8 space-y-6">
                    {/* Vertical line connecting indicators */}
                    <div className="absolute left-[11px] top-2.5 bottom-2.5 w-0.5 bg-slate-100" />

                    {/* Timeline Item 1: Menuju Titik Penjemputan */}
                    <div className="relative flex flex-col gap-1">
                      <div className={`absolute -left-8 top-0.5 w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all ${
                        trackingStatus === 'arriving'
                          ? 'bg-[#6B4BB5] text-white border-[#6B4BB5]'
                          : 'bg-[#059669] text-white border-[#059669]'
                      }`}>
                        {trackingStatus === 'arriving' ? (
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                        ) : (
                          <Check className="w-3 h-3" />
                        )}
                      </div>

                      <h5 className={`text-xs font-bold leading-none ${
                        trackingStatus === 'arriving' ? 'text-[#1A1245]' : 'text-slate-400 line-through'
                      }`}>
                        Menuju Titik Penjemputan
                      </h5>
                      <p className="text-[11px] text-slate-500">
                        Penjemputan di: <span className="font-semibold text-slate-700">{pickup}</span>
                      </p>
                    </div>

                    {/* Timeline Item 2: Sampai di Titik Penjemputan */}
                    <div className="relative flex flex-col gap-1">
                      <div className={`absolute -left-8 top-0.5 w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all ${
                        trackingStatus === 'arrived'
                          ? 'bg-[#6B4BB5] text-white border-[#6B4BB5]'
                          : trackingStatus === 'in_trip' || trackingStatus === 'completed'
                          ? 'bg-[#059669] text-white border-[#059669]'
                          : 'bg-white text-slate-300 border-slate-200'
                      }`}>
                        {trackingStatus === 'arrived' ? (
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                        ) : trackingStatus === 'in_trip' || trackingStatus === 'completed' ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <span className="w-1 h-1 rounded-full bg-slate-300" />
                        )}
                      </div>

                      <h5 className={`text-xs font-bold leading-none ${
                        trackingStatus === 'arrived'
                          ? 'text-[#1A1245]'
                          : trackingStatus === 'in_trip' || trackingStatus === 'completed'
                          ? 'text-slate-400 line-through'
                          : 'text-slate-400'
                      }`}>
                        Sampai di Titik Penjemputan
                      </h5>
                      <p className="text-[11px] text-slate-500">
                        {trackingStatus === 'arriving'
                          ? 'Menunggu pengemudi tiba'
                          : trackingStatus === 'arrived'
                          ? 'Driver menanti Anda memasuki kendaraan'
                          : 'Driver telah sampai dan mengkonfirmasi penjemputan'}
                      </p>
                    </div>

                    {/* Timeline Item 3: Dalam Perjalanan */}
                    <div className="relative flex flex-col gap-1">
                      <div className={`absolute -left-8 top-0.5 w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all ${
                        trackingStatus === 'in_trip'
                          ? 'bg-[#6B4BB5] text-white border-[#6B4BB5]'
                          : trackingStatus === 'completed'
                          ? 'bg-[#059669] text-white border-[#059669]'
                          : 'bg-white text-slate-300 border-slate-200'
                      }`}>
                        {trackingStatus === 'in_trip' ? (
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                        ) : trackingStatus === 'completed' ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <span className="w-1 h-1 rounded-full bg-slate-300" />
                        )}
                      </div>

                      <h5 className={`text-xs font-bold leading-none ${
                        trackingStatus === 'in_trip'
                          ? 'text-[#1A1245]'
                          : trackingStatus === 'completed'
                          ? 'text-slate-400 line-through'
                          : 'text-slate-400'
                      }`}>
                        Dalam Perjalanan
                      </h5>
                      <p className="text-[11px] text-slate-500">
                        Sedang mengarah ke: <span className="font-semibold text-slate-700">{destination}</span>
                      </p>
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* Ride completed transition button */}
            {trackingStatus === 'completed' && (
              <div className="pt-2 text-center animate-bounce">
                <button
                  type="button"
                  onClick={() => setView('evaluation')}
                  className="bg-emerald-600 hover:bg-emerald-700 hover:scale-[1.02] text-white font-display font-bold text-sm px-8 py-4 rounded-2xl shadow-lg shadow-emerald-600/20 transition-all inline-flex items-center gap-2 cursor-pointer"
                >
                  <CheckCircle className="w-5 h-5" />
                  Selesaikan & Evaluasi Perjalanan
                </button>
              </div>
            )}
          </div>
        )}

        {/* VIEW 5: RIDE EVALUATION */}
        {view === 'evaluation' && selectedBid && activeOrder && (
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-6">
            <div className="text-center border-b border-slate-100 pb-5">
              <span className="inline-block bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase mb-2 border border-emerald-100">
                Perjalanan Selesai Dengan Selamat
              </span>
              <h3 className="font-display font-bold text-[#1A1245] text-2xl">Penilaian & Evaluasi Akhir Perjalanan</h3>
              <p className="text-xs text-slate-500 mt-1">Sertakan umpan balik Anda untuk membantu menyaring pengemudi SafeGo demi keselamatan bersama.</p>
            </div>

            {/* Error display */}
            {evaluationError && (
              <div className="p-3.5 bg-rose-50 border border-rose-100 rounded-2xl flex items-start gap-2.5 text-rose-700 text-xs animate-shake">
                <AlertTriangle className="w-4.5 h-4.5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Gagal Mengirim Penilaian</p>
                  <p>{evaluationError}</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Metric 1: General Service Rating */}
              <div className="bg-slate-50 p-5 rounded-3xl border border-slate-200/40 text-center space-y-3">
                <div className="flex items-center justify-center gap-1 bg-indigo-50 text-[#1A1245] w-10 h-10 rounded-full mx-auto">
                  <Star className="w-5 h-5 text-[#5B3FA0]" />
                </div>
                <h4 className="font-display font-bold text-[#1A1245] text-sm uppercase">1. Rating Kualitas Layanan</h4>
                <p className="text-[11px] text-slate-500">
                  Berikan penilaian bintang atas keramahan pengemudi, kebersihan kendaraan, kecepatan tiba, atau kualitas layanan umum.
                </p>

                {/* Stars Selector */}
                <div className="flex items-center justify-center gap-2.5 pt-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRateDriver(star)}
                      className="focus:outline-none transition-transform hover:scale-110"
                    >
                      <Star 
                        className={`w-8 h-8 ${
                          star <= rateDriver 
                            ? 'text-amber-500 fill-amber-500' 
                            : 'text-slate-200 fill-transparent'
                        }`} 
                      />
                    </button>
                  ))}
                </div>
                <span className="text-xs font-bold text-[#1A1245] mt-1 block">Skor: {rateDriver}/5</span>
              </div>

              {/* Metric 2: SPECIAL SAFETY SCORE */}
              <div className="bg-amber-50/50 p-5 rounded-3xl border border-amber-100 text-center space-y-3 relative overflow-hidden">
                <div className="absolute right-0 top-0 translate-x-2 -translate-y-2 opacity-5">
                  <Shield className="w-24 h-24 text-[#E8B84B]" />
                </div>

                <div className="flex items-center justify-center gap-1 bg-amber-100 text-amber-800 w-10 h-10 rounded-full mx-auto border border-amber-200">
                  <Shield className="w-5 h-5 text-[#E8B84B] fill-[#E8B84B]" />
                </div>
                <h4 className="font-display font-bold text-amber-900 text-sm uppercase">2. Safety Score (Keamanan Perjalanan)</h4>
                <p className="text-[11px] text-amber-800">
                  Khusus mengukur <span className="font-bold">keselamatan berkendara</span> (tidak ugal-ugalan, tidak melecehkan, patuh lalu lintas, perlindungan penumpang ganda).
                </p>

                {/* Safety Score Shields Selector */}
                <div className="flex items-center justify-center gap-2.5 pt-2">
                  {[1, 2, 3, 4, 5].map((shield) => (
                    <button
                      key={shield}
                      type="button"
                      onClick={() => {
                        setSafetyScore(shield);
                        if (shield >= 3) {
                          setEvaluationError('');
                        }
                      }}
                      className="focus:outline-none transition-transform hover:scale-110"
                    >
                      <Shield 
                        className={`w-8 h-8 ${
                          shield <= safetyScore 
                            ? 'text-[#E8B84B] fill-[#E8B84B]' 
                            : 'text-slate-200 fill-transparent'
                        }`} 
                      />
                    </button>
                  ))}
                </div>
                <span className="text-xs font-bold text-amber-800 mt-1 block">Skor Keamanan: {safetyScore}/5</span>
              </div>

            </div>

            {/* Conditionally Render Mandatory Explanation for Safety Score < 3 */}
            {safetyScore < 3 && (
              <div className="p-5 bg-rose-50 border border-rose-100 rounded-3xl space-y-2.5 animate-slide">
                <div className="flex items-center gap-2 text-rose-800">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <h4 className="font-display font-bold text-xs uppercase tracking-wide">
                    Alasan Masalah Keamanan (Wajib Diisi!)
                  </h4>
                </div>
                <p className="text-xs text-rose-700">
                  Karena Anda memberikan nilai Safety Score di bawah 3, jelaskan perilaku pengemudi yang melanggar keselamatan (misal: pelecehan verbal/fisik, berkendara ugal-ugalan parah, mabuk, melanggar lalu lintas ekstrem). Laporan ini akan segera masuk ke antrean investigasi Admin.
                </p>
                <textarea
                  value={safetyReason}
                  onChange={(e) => {
                    setSafetyReason(e.target.value);
                    if (e.target.value.trim()) setEvaluationError('');
                  }}
                  placeholder="Tuliskan kronologi dan pelanggaran keamanan di sini..."
                  rows={3}
                  className="w-full bg-white border border-rose-200 rounded-2xl p-3 text-xs focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 font-sans"
                />
              </div>
            )}

            {/* General Text Review (Optional) */}
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Tulis Ulasan Tambahan (Opsional)</label>
              <textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Bagikan pengalaman perjalanan Anda bersama kami..."
                rows={3}
                className="w-full bg-[#F3F2F8] border border-transparent focus:border-[#6B4BB5] rounded-2xl p-3 text-xs focus:outline-none font-sans"
              />
            </div>

            {/* Actions submit */}
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={handleSubmitEvaluation}
                disabled={safetyScore < 3 && !safetyReason.trim()}
                className={`px-8 py-3.5 font-display font-bold text-xs rounded-2xl shadow-lg transition-all ${
                  safetyScore < 3 && !safetyReason.trim()
                    ? 'bg-slate-100 text-slate-300 shadow-none cursor-not-allowed'
                    : 'bg-[#6B4BB5] hover:bg-[#5B3FA0] text-white hover:scale-[1.01] shadow-[#6B4BB5]/20'
                }`}
              >
                Kirim Evaluasi & Selesai
              </button>
            </div>
          </div>
        )}

        {/* VIEW 6: COMPLAINT REPORT FORM */}
        {view === 'complaint' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="font-display font-bold text-[#1A1245] text-xl">Kirim Laporan Komplain Resmi</h3>
              <button 
                onClick={() => setView('home')}
                className="text-xs text-slate-500 hover:text-[#6B4BB5] font-semibold"
              >
                Kembali
              </button>
            </div>

            {complaintSuccess ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-100">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <h4 className="font-display font-bold text-[#1A1245] text-base">Laporan Berhasil Terkirim!</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">Tim investigasi SafeGo akan meninjau kronologi kejadian dalam waktu maksimal 2x24 jam.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmitComplaint} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Nama Pengemudi / Plat Kendaraan</label>
                  <input
                    type="text"
                    required
                    value={complaintTarget}
                    onChange={(e) => setComplaintTarget(e.target.value)}
                    placeholder="Contoh: Budi Santoso atau B 1234 SGo"
                    className="w-full bg-[#F3F2F8] border border-transparent focus:border-[#6B4BB5] rounded-2xl p-3 text-xs focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Jenis Pelanggaran</label>
                  <select
                    value={complaintType}
                    onChange={(e: any) => setComplaintType(e.target.value)}
                    className="w-full bg-[#F3F2F8] border border-transparent focus:border-[#6B4BB5] rounded-2xl p-3 text-xs focus:outline-none font-semibold text-[#1A1245]"
                  >
                    <option value="Keamanan / Pelecehan">Keamanan / Pelecehan Seksual (Prioritas Tinggi)</option>
                    <option value="Ketidaknyamanan">Berkendara Ugal-ugalan / Melanggar Rambu</option>
                    <option value="Tarif">Masalah Tarif / Pemerasan</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase">Detail Kronologi Kejadian</label>
                  <textarea
                    required
                    value={complaintDetails}
                    onChange={(e) => setComplaintDetails(e.target.value)}
                    placeholder="Tuliskan secara lengkap lokasi, waktu, dan kronologi kejadian..."
                    rows={5}
                    className="w-full bg-[#F3F2F8] border border-transparent focus:border-[#6B4BB5] rounded-2xl p-3 text-xs focus:outline-none font-sans"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setView('home')}
                    className="px-5 py-3 border border-slate-200 text-slate-500 text-xs font-bold rounded-2xl hover:bg-slate-50 transition-all"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-2xl transition-all shadow-md shadow-rose-600/10"
                  >
                    Kirim Laporan Resmi
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* FLOATING CHAT POP-UP MODAL */}
        {isChatOpen && selectedBid && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200">
              
              {/* Modal Header */}
              <div className="bg-[#1A1245] text-white p-4 flex items-center justify-between border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <img 
                      src={selectedBid.driverAvatar} 
                      alt={selectedBid.driverName} 
                      className="w-10 h-10 rounded-full object-cover border-2 border-indigo-500/20"
                    />
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-[#1A1245] rounded-full" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h4 className="font-display font-bold text-sm text-white">{selectedBid.driverName}</h4>
                      <span className={`px-2 py-0.5 text-[8px] font-bold rounded-full uppercase tracking-wider ${
                        selectedBid.driverGender === 'Wanita' 
                          ? 'bg-rose-500/20 text-rose-300' 
                          : 'bg-blue-500/20 text-blue-300'
                      }`}>
                        {selectedBid.driverGender === 'Wanita' ? '🌸 Perempuan' : '👤 Laki-laki'}
                      </span>
                    </div>
                    <p className="text-[10px] text-indigo-200/90 font-medium">{selectedBid.vehicleModel} • {selectedBid.vehiclePlate}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  {isDriverTyping && (
                    <span className="text-[9px] text-emerald-400 animate-pulse font-semibold hidden sm:inline-flex items-center gap-1">
                      Driver mengetik...
                    </span>
                  )}
                  <button 
                    type="button"
                    onClick={() => setIsChatOpen(false)}
                    className="p-1.5 bg-white/10 hover:bg-white/20 rounded-xl text-slate-300 hover:text-white transition-all cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Chat Messages Body */}
              <div className="p-4 flex-1 overflow-y-auto space-y-3 bg-slate-50/50 min-h-[250px] max-h-[400px]">
                {chatMessages.map((msg) => {
                  const isDriver = msg.sender === 'driver';
                  return (
                    <div 
                      key={msg.id} 
                      className={`flex ${isDriver ? 'justify-start' : 'justify-end'} animate-in slide-in-from-bottom-2 duration-300`}
                    >
                      <div className={`max-w-[85%] rounded-2xl p-3.5 text-xs shadow-sm ${
                        isDriver 
                          ? 'bg-white text-slate-800 rounded-tl-none border border-slate-100' 
                          : 'bg-[#6B4BB5] text-white rounded-tr-none'
                      }`}>
                        <p className="leading-relaxed">{msg.text}</p>
                        <span className={`text-[8px] mt-1 block text-right font-mono ${
                          isDriver ? 'text-slate-400' : 'text-indigo-200'
                        }`}>
                          {msg.timestamp}
                        </span>
                      </div>
                    </div>
                  );
                })}
                {isDriverTyping && (
                  <div className="flex justify-start animate-pulse">
                    <div className="bg-white rounded-2xl rounded-tl-none p-3 border border-slate-150 text-[11px] text-slate-500">
                      Sabar ya, driver sedang mengetik balasan...
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Template Replies for Demo */}
              <div className="p-3 bg-slate-100/50 border-t border-slate-100">
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">Pilih Pesan Cepat (Auto Reply):</p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "Baik, ditunggu ya.",
                    "Saya sudah di lokasi penjemputan.",
                    "Pakai plat nomor yang sesuai ya.",
                    "Posisi driver ada di mana?",
                    "Hati-hati di jalan ya."
                  ].map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={isDriverTyping}
                      onClick={() => handleSendMessage(preset)}
                      className="px-2.5 py-1.5 bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-xl text-[10px] font-medium text-slate-700 hover:text-indigo-700 transition-all shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Text Input Footer Form */}
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  if (typedMessage.trim() && !isDriverTyping) {
                    handleSendMessage(typedMessage);
                  }
                }}
                className="p-4 border-t border-slate-100 bg-white flex items-center gap-2"
              >
                <input 
                  type="text"
                  value={typedMessage}
                  onChange={(e) => setTypedMessage(e.target.value)}
                  placeholder="Ketik pesan Anda disini..."
                  className="flex-1 bg-slate-50 focus:bg-white border border-slate-200 focus:ring-1 focus:ring-[#6B4BB5] focus:border-[#6B4BB5] outline-none text-xs px-4 py-3 rounded-xl transition-all"
                  disabled={isDriverTyping}
                />
                <button
                  type="submit"
                  disabled={!typedMessage.trim() || isDriverTyping}
                  className="p-3 bg-[#6B4BB5] hover:bg-[#5B3FA0] disabled:bg-slate-200 text-white rounded-xl transition-all shadow-sm cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>

            </div>
          </div>
        )}

      </main>
    </div>
  );
};
