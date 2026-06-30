export type UserRole = 'penumpang' | 'driver' | 'admin';

export type UserStatus = 'active' | 'suspended' | 'blacklisted';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  gender: 'Pria' | 'Wanita';
  avatarUrl: string;
  role: UserRole;
  status: UserStatus;
  suspendedUntil?: string; // ISO String
  blacklistReason?: string;
  createdAt: string;
  // Verification details for Driver
  driverDetails?: {
    ktpUrl?: string;
    simUrl?: string;
    vehiclePhotoUrl?: string;
    vehiclePlate: string;
    vehicleModel: string;
    vehicleType: 'motor' | 'mobil';
    safetyScore: number; // EWMA Safety Score
    rating: number; // General Rating
    totalRides: number;
    isOnline: boolean;
    verificationStatus: 'pending' | 'verified';
    performanceNotes?: string;
  };
}

export type OrderStatus =
  | 'idle'
  | 'searching'
  | 'negotiating'
  | 'accepted'
  | 'arriving' // Driver arriving to pickup
  | 'arrived' // Driver arrived at pickup
  | 'in_trip' // In trip to destination
  | 'completed'
  | 'cancelled';

export interface RideOrder {
  id: string;
  passengerId: string;
  passengerName: string;
  passengerPhone: string;
  passengerAvatar: string;
  passengerSafetyScore: number;
  pickup: string;
  destination: string;
  distance: number; // km
  duration: number; // minutes
  mode: 'motor' | 'mobil';
  genderPreference: 'Pria' | 'Wanita' | 'Semua';
  baseFare: number;
  recommendedFare: number;
  minimumFare: number;
  passengerBid: number;
  status: OrderStatus;
  selectedDriverId?: string;
  paymentMethod?: 'wallet' | 'cash' | 'qris';
  createdAt: string;
}

export interface DriverBid {
  id: string;
  orderId: string;
  driverId: string;
  driverName: string;
  driverAvatar: string;
  driverRating: number;
  driverSafetyScore: number;
  vehicleModel: string;
  vehiclePlate: string;
  bidPrice: number;
  eta: number; // minutes to pickup
  distanceToPickup: number; // km
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
  cbfScore: number; // Content-Based Filtering match score (0-100)
  secondsLeft?: number;
  isExiting?: boolean;
  driverGender?: 'Pria' | 'Wanita';
}

export interface HistoricalRide {
  id: string;
  passengerId: string;
  passengerName: string;
  driverId: string;
  driverName: string;
  driverAvatar: string;
  mode: 'motor' | 'mobil';
  date: string;
  pickup: string;
  destination: string;
  price: number;
  paymentMethod?: 'wallet' | 'cash' | 'qris';
  rating: number; // 1-5
  safetyScore: number; // 1-5
  reviewText?: string;
  safetyReason?: string;
}

export interface Complaint {
  id: string;
  reporterId: string;
  reporterName: string;
  reporterRole: UserRole;
  targetId: string;
  targetName: string;
  targetRole: UserRole;
  type: 'Keamanan / Pelecehan' | 'Ketidaknyamanan' | 'Tarif' | 'Lainnya';
  date: string;
  details: string;
  status: 'pending' | 'investigating' | 'solved';
  actionTaken?: string;
}
