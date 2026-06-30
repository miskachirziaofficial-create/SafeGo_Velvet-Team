import { User, HistoricalRide, Complaint, DriverBid, RideOrder } from './types';

// Standard 6 avatars for users to choose from
export const AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80', // Woman 1
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&q=80', // Man 1
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80', // Woman 2
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80', // Man 2
  'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&q=80', // Woman 3
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80', // Man 2
];

export const INITIAL_USERS: User[] = [
  // Passengers (Penumpang)
  {
    id: 'user_1',
    name: 'Siti Rahma',
    email: 'siti@safego.com',
    phone: '0812-3456-7890',
    gender: 'Wanita',
    avatarUrl: AVATARS[0],
    role: 'penumpang',
    status: 'active',
    createdAt: '2026-01-10T10:00:00Z',
  },
  {
    id: 'user_2',
    name: 'Andi Wijaya',
    email: 'andi@safego.com',
    phone: '0813-9876-5432',
    gender: 'Pria',
    avatarUrl: AVATARS[1],
    role: 'penumpang',
    status: 'active',
    createdAt: '2026-02-15T14:30:00Z',
  },
  {
    id: 'user_3',
    name: 'Miska Chirzia',
    email: 'miska@gmail.com', // Matching logged-in user for customized experience
    phone: '0811-2233-4455',
    gender: 'Wanita',
    avatarUrl: AVATARS[2],
    role: 'penumpang',
    status: 'active',
    createdAt: '2026-03-01T08:00:00Z',
  },

  // Drivers (Verified & Online)
  {
    id: 'driver_1',
    name: 'Budi Santoso',
    email: 'budi@gmail.com',
    phone: '0852-1111-2222',
    gender: 'Pria',
    avatarUrl: AVATARS[3],
    role: 'driver',
    status: 'active',
    createdAt: '2025-08-12T09:00:00Z',
    driverDetails: {
      vehiclePlate: 'B 1234 SGo',
      vehicleModel: 'Honda Vario 150 (Hitam)',
      vehicleType: 'motor',
      safetyScore: 4.8,
      rating: 4.9,
      totalRides: 342,
      isOnline: true,
      verificationStatus: 'verified',
      performanceNotes: 'Pelayanan ramah, selalu mengenakan helm ganda untuk penumpang.'
    },
  },
  {
    id: 'driver_2',
    name: 'Dewi Lestari',
    email: 'dewi@gmail.com',
    phone: '0853-3333-4444',
    gender: 'Wanita',
    avatarUrl: AVATARS[4],
    role: 'driver',
    status: 'active',
    createdAt: '2025-10-05T11:00:00Z',
    driverDetails: {
      vehiclePlate: 'B 5678 SGo',
      vehicleModel: 'Yamaha Mio Gear (Merah)',
      vehicleType: 'motor',
      safetyScore: 4.9,
      rating: 4.8,
      totalRides: 215,
      isOnline: true,
      verificationStatus: 'verified',
      performanceNotes: 'Sangat direkomendasikan penumpang wanita. Berkendara tenang dan tertib.'
    },
  },
  {
    id: 'driver_3',
    name: 'Rian Hidayat',
    email: 'rian@safego.com',
    phone: '0855-5555-6666',
    gender: 'Pria',
    avatarUrl: AVATARS[5],
    role: 'driver',
    status: 'active',
    createdAt: '2025-11-20T16:00:00Z',
    driverDetails: {
      vehiclePlate: 'B 9999 SGo',
      vehicleModel: 'Toyota Avanza 2021 (Silver)',
      vehicleType: 'mobil',
      safetyScore: 4.6,
      rating: 4.7,
      totalRides: 180,
      isOnline: true,
      verificationStatus: 'verified',
      performanceNotes: 'Supir mobil yang rapi, menyediakan tisu dan hand sanitizer.'
    },
  },
  {
    id: 'driver_4',
    name: 'Rina Kusuma',
    email: 'rina@safego.com',
    phone: '0856-7777-8888',
    gender: 'Wanita',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
    role: 'driver',
    status: 'active',
    createdAt: '2026-01-05T08:15:00Z',
    driverDetails: {
      vehiclePlate: 'B 2468 SGo',
      vehicleModel: 'Honda Brio (Putih)',
      vehicleType: 'mobil',
      safetyScore: 4.7,
      rating: 4.9,
      totalRides: 94,
      isOnline: true,
      verificationStatus: 'verified',
      performanceNotes: 'Mobil sangat bersih dan harum melati.'
    },
  },

  // Low Safety Score Drivers (Under evaluation / to show in admin)
  {
    id: 'driver_5',
    name: 'Gatot Kaca',
    email: 'gatot@safego.com',
    phone: '0857-9999-0000',
    gender: 'Pria',
    avatarUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=150&q=80',
    role: 'driver',
    status: 'active',
    createdAt: '2025-05-10T12:00:00Z',
    driverDetails: {
      vehiclePlate: 'B 1357 SGo',
      vehicleModel: 'Kawasaki Ninja 250 (Hijau)',
      vehicleType: 'motor',
      safetyScore: 2.8, // Low Safety Score!
      rating: 4.2,
      totalRides: 412,
      isOnline: true,
      verificationStatus: 'verified',
      performanceNotes: 'Beringas di jalan raya, sering melanggar lampu merah dan mengintimidasi penumpang.'
    },
  },
  {
    id: 'driver_6',
    name: 'Soni Gunawan',
    email: 'soni@safego.com',
    phone: '0858-1212-3434',
    gender: 'Pria',
    avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=150&q=80',
    role: 'driver',
    status: 'active',
    createdAt: '2025-06-25T14:00:00Z',
    driverDetails: {
      vehiclePlate: 'B 7777 BAD',
      vehicleModel: 'Suzuki Smash 110 (Biru)',
      vehicleType: 'motor',
      safetyScore: 2.4, // Critically Low Safety Score!
      rating: 3.5,
      totalRides: 154,
      isOnline: false,
      verificationStatus: 'verified',
      performanceNotes: 'Dilaporkan 3 kali atas dugaan komentar genit ke penumpang wanita.'
    },
  },

  // Driver Pending Verification
  {
    id: 'driver_7',
    name: 'Eko Prasetyo',
    email: 'eko@safego.com',
    phone: '0821-4455-6677',
    gender: 'Pria',
    avatarUrl: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=150&q=80',
    role: 'driver',
    status: 'active',
    createdAt: '2026-06-29T18:00:00Z',
    driverDetails: {
      vehiclePlate: 'F 4321 EKo',
      vehicleModel: 'Honda Beat 2020 (Hitam)',
      vehicleType: 'motor',
      safetyScore: 5.0,
      rating: 5.0,
      totalRides: 0,
      isOnline: false,
      verificationStatus: 'pending',
      performanceNotes: 'Pendaftaran baru. Menunggu persetujuan dokumen.'
    },
  }
];

export const INITIAL_HISTORY: HistoricalRide[] = [
  {
    id: 'hist_1',
    passengerId: 'user_1',
    passengerName: 'Siti Rahma',
    driverId: 'driver_2',
    driverName: 'Dewi Lestari',
    driverAvatar: AVATARS[4],
    mode: 'motor',
    date: '2026-06-20',
    pickup: 'Stasiun Gambir',
    destination: 'Bundaran HI',
    price: 15000,
    rating: 5,
    safetyScore: 5,
    reviewText: 'Sangat nyaman berkendara dengan Kak Dewi. Helm wangi dan bersih!',
  },
  {
    id: 'hist_2',
    passengerId: 'user_1',
    passengerName: 'Siti Rahma',
    driverId: 'driver_5',
    driverName: 'Gatot Kaca',
    driverAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=150&q=80',
    mode: 'motor',
    date: '2026-06-15',
    pickup: 'Mall Grand Indonesia',
    destination: 'Sudirman Central Business District',
    price: 18000,
    rating: 3,
    safetyScore: 2, // Low safety rating
    reviewText: 'Kebut-kebutan di jalan raya, hampir menabrak penyeberang jalan. Ngeri sekali!',
    safetyReason: 'Berkendara ugal-ugalan dan emosional di jalan.',
  },
  {
    id: 'hist_3',
    passengerId: 'user_2',
    passengerName: 'Andi Wijaya',
    driverId: 'driver_3',
    driverName: 'Rian Hidayat',
    driverAvatar: AVATARS[5],
    mode: 'mobil',
    date: '2026-06-25',
    pickup: 'Pondok Indah Mall',
    destination: 'Bandara Soekarno Hatta',
    price: 145000,
    rating: 5,
    safetyScore: 5,
    reviewText: 'Pelayanan sangat bagus, mobil harum, mengemudi dengan sangat aman dan nyaman.',
  },
  {
    id: 'hist_4',
    passengerId: 'user_3', // Miska Chirzia
    passengerName: 'Miska Chirzia',
    driverId: 'driver_1',
    driverName: 'Budi Santoso',
    driverAvatar: AVATARS[3],
    mode: 'motor',
    date: '2026-06-28',
    pickup: 'Kuningan City',
    destination: 'Pasar Festival Kuningan',
    price: 12000,
    rating: 5,
    safetyScore: 5,
    reviewText: 'Pak Budi ramah sekali, selalu tersenyum dan jalanan lancar karena ia tahu jalan alternatif yang aman.',
  },
  {
    id: 'hist_new_1',
    passengerId: 'user_1',
    passengerName: 'Siti Rahma',
    driverId: 'driver_2',
    driverName: 'Dewi Lestari',
    driverAvatar: AVATARS[4],
    mode: 'motor',
    date: '2026-06-21',
    pickup: 'Kebayoran Baru',
    destination: 'Sudirman Central Business District',
    price: 19000,
    rating: 5,
    safetyScore: 5,
    reviewText: 'Sangat bersyukur ada driver wanita malam-malam gini. Rasa aman sosiologisnya luar biasa terasa di SafeGo.',
  },
  {
    id: 'hist_new_2',
    passengerId: 'user_2',
    passengerName: 'Andi Wijaya',
    driverId: 'driver_2',
    driverName: 'Dewi Lestari',
    driverAvatar: AVATARS[4],
    mode: 'motor',
    date: '2026-06-22',
    pickup: 'Blok M Plaza',
    destination: 'Senayan City',
    price: 14000,
    rating: 5,
    safetyScore: 5,
    reviewText: 'Mengemudi rapi sekali, tidak zigzag, tidak terburu-buru. Mantap sekali pelayanannya.',
  },
  {
    id: 'hist_new_3',
    passengerId: 'user_1',
    passengerName: 'Siti Rahma',
    driverId: 'driver_1',
    driverName: 'Budi Santoso',
    driverAvatar: AVATARS[3],
    mode: 'motor',
    date: '2026-06-23',
    pickup: 'Sarinah',
    destination: 'Monas',
    price: 12000,
    rating: 5,
    safetyScore: 5,
    reviewText: 'Pak Budi sangat mematuhi rambu lalu lintas, selalu berhenti di belakang garis marka jalan.',
  },
  {
    id: 'hist_new_4',
    passengerId: 'user_2',
    passengerName: 'Andi Wijaya',
    driverId: 'driver_1',
    driverName: 'Budi Santoso',
    driverAvatar: AVATARS[3],
    mode: 'motor',
    date: '2026-06-24',
    pickup: 'Sudirman Central Business District',
    destination: 'Tanah Abang',
    price: 16000,
    rating: 5,
    safetyScore: 5,
    reviewText: 'Sangat ramah dan sabar walau jalanan agak padat merayap. Top bertenaga!',
  },
  {
    id: 'hist_5',
    passengerId: 'user_3', // Miska Chirzia
    passengerName: 'Miska Chirzia',
    driverId: 'driver_4',
    driverName: 'Rina Kusuma',
    driverAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
    mode: 'mobil',
    date: '2026-06-29',
    pickup: 'Central Park Mall',
    destination: 'Taman Anggrek',
    price: 32000,
    rating: 5,
    safetyScore: 5,
    reviewText: 'Kak Rina ramah, mobil wangi dan nyaman.',
  }
];

export const INITIAL_COMPLAINTS: Complaint[] = [
  {
    id: 'comp_1',
    reporterId: 'user_1',
    reporterName: 'Siti Rahma',
    reporterRole: 'penumpang',
    targetId: 'driver_6',
    targetName: 'Soni Gunawan',
    targetRole: 'driver',
    type: 'Keamanan / Pelecehan',
    date: '2026-06-18T15:20:00Z',
    details: 'Pengemudi terus-menerus menatap saya melalui kaca spion tengah dan melontarkan komentar tidak sopan tentang pakaian saya. Saya merasa sangat tidak aman.',
    status: 'investigating',
  },
  {
    id: 'comp_2',
    reporterId: 'user_1',
    reporterName: 'Siti Rahma',
    reporterRole: 'penumpang',
    targetId: 'driver_5',
    targetName: 'Gatot Kaca',
    targetRole: 'driver',
    type: 'Ketidaknyamanan',
    date: '2026-06-15T19:40:00Z',
    details: 'Mengebut di jalur TransJakarta secara ilegal, berdebat dengan petugas, dan hampir menyebabkan kecelakaan beruntun.',
    status: 'solved',
    actionTaken: 'Teguran keras dan pemantauan khusus. Safety Score diperbarui otomatis.',
  }
];

/**
 * Content-Based Filtering Driver Matchmaker Algorithm
 * Calculates score (0 to 100) based on:
 * - Gender Match: Filtered out if not matching prefered gender (strict boundary if passenger sets preference, except when 'Semua').
 * - Safety Score: Weights highly (40%)
 * - Driver Rating: Weights (30%)
 * - Proximity Distance to Pickup: Closer driver gives higher score (30%)
 */
export function calculateCBFScore(
  driver: User,
  preferredGender: 'Pria' | 'Wanita' | 'Semua',
  distanceToPickup: number
): number {
  if (!driver.driverDetails) return 0;

  // 1. Gender Filter
  if (preferredGender !== 'Semua' && driver.gender !== preferredGender) {
    return 0; // Does not match passenger's requested gender preference
  }

  // Weights
  const weightSafety = 0.45;
  const weightRating = 0.30;
  const weightDistance = 0.25;

  // Normalized scores
  const scoreSafety = driver.driverDetails.safetyScore / 5.0; // scale 0-1
  const scoreRating = driver.driverDetails.rating / 5.0; // scale 0-1
  
  // Proximity: higher score for closer distance (cap distance max at 10km)
  const scoreDistance = Math.max(0, (10 - distanceToPickup) / 10);

  const totalScore = (
    scoreSafety * weightSafety +
    scoreRating * weightRating +
    scoreDistance * weightDistance
  ) * 100;

  return Math.round(totalScore);
}

/**
 * Simulated Exponentially Weighted Moving Average (EWMA) updater
 * Updates Safety Score by blending old safety score with the new rating.
 * New Score = (Alpha * New Rating) + ((1 - Alpha) * Old Score)
 * Alpha = 2 / (N + 1) where N represents window.
 * For a window of ~180 days or last ~50 rides, let's use alpha = 0.15 for immediate visual update
 */
export function updateEWMA(oldScore: number, newRideSafetyScore: number): number {
  const alpha = 0.15; // weight for the newest rating
  const updated = (alpha * newRideSafetyScore) + ((1 - alpha) * oldScore);
  // Round to 1 decimal place
  return Math.round(updated * 10) / 10;
}
