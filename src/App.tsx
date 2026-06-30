import React, { useState, useEffect } from 'react';
import { 
  User, 
  RideOrder, 
  DriverBid, 
  HistoricalRide, 
  Complaint 
} from './types';
import { 
  INITIAL_USERS, 
  INITIAL_HISTORY, 
  INITIAL_COMPLAINTS, 
  AVATARS 
} from './data';
import { GoogleLoginModal } from './components/GoogleLoginModal';
import { PassengerDashboard } from './components/PassengerDashboard';
import { DriverDashboard } from './components/DriverDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { Shield, Sparkles, UserCheck, Smartphone, Settings } from 'lucide-react';

export default function App() {
  // Session States
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentRole, setCurrentRole] = useState<'penumpang' | 'driver' | 'admin' | null>(null);
  
  // Navigation: 'login' | 'signup' | 'app'
  const [screen, setScreen] = useState<'login' | 'signup' | 'app'>('login');

  // Shared application states (Simulated Database)
  const [usersList, setUsersList] = useState<User[]>(() => {
    const saved = localStorage.getItem('safego_users');
    return saved ? JSON.parse(saved) : INITIAL_USERS;
  });

  const [historicalRides, setHistoricalRides] = useState<HistoricalRide[]>(() => {
    const saved = localStorage.getItem('safego_history');
    return saved ? JSON.parse(saved) : INITIAL_HISTORY;
  });

  const [complaints, setComplaints] = useState<Complaint[]>(() => {
    const saved = localStorage.getItem('safego_complaints');
    return saved ? JSON.parse(saved) : INITIAL_COMPLAINTS;
  });

  // Active negotiation states
  const [activeOrder, setActiveOrder] = useState<RideOrder | null>(null);
  const [activeBids, setActiveBids] = useState<DriverBid[]>([]);

  // Modals state
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState<boolean>(false);

  // Form states for login/signup
  const [loginEmail, setLoginEmail] = useState<string>('');
  const [loginPassword, setLoginPassword] = useState<string>('');
  const [loginError, setLoginError] = useState<string>('');

  // Signup fields
  const [signupName, setSignupName] = useState<string>('');
  const [signupPhone, setSignupPhone] = useState<string>('');
  const [signupEmail, setSignupEmail] = useState<string>('');
  const [signupGender, setSignupGender] = useState<'Pria' | 'Wanita'>('Wanita');
  const [signupPassword, setSignupPassword] = useState<string>('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState<string>('');
  const [signupAvatar, setSignupAvatar] = useState<string>(AVATARS[0]);
  const [signupRole, setSignupRole] = useState<'penumpang' | 'driver'>('penumpang');

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('safego_users', JSON.stringify(usersList));
  }, [usersList]);

  useEffect(() => {
    localStorage.setItem('safego_history', JSON.stringify(historicalRides));
  }, [historicalRides]);

  useEffect(() => {
    localStorage.setItem('safego_complaints', JSON.stringify(complaints));
  }, [complaints]);

  // LOGIN VALIDATION
  const handleRegularLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    const emailClean = loginEmail.trim().toLowerCase();
    const passwordClean = loginPassword.trim();

    let found: User | null = null;

    if (emailClean === 'miska@gmail.com' && passwordClean === 'miska123') {
      found = usersList.find(u => u.id === 'user_3') || null;
    } else if (emailClean === 'dewi@gmail.com' && passwordClean === 'dewi123') {
      found = usersList.find(u => u.id === 'driver_2') || null;
    } else if (emailClean === 'budi@gmail.com' && passwordClean === 'budi123') {
      found = usersList.find(u => u.id === 'driver_1') || null;
    } else if (emailClean === 'admin@gmail.com' && passwordClean === 'admin123') {
      // Admin mock login
      const mockAdmin: User = {
        id: 'admin_sys',
        name: 'System Admin SafeGo',
        email: 'admin@gmail.com',
        phone: '0812-9999-9999',
        gender: 'Pria',
        avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80',
        role: 'admin',
        status: 'active',
        createdAt: new Date().toISOString()
      };
      setCurrentUser(mockAdmin);
      setCurrentRole('admin');
      setScreen('app');
      return;
    } else {
      // Fallback matching for other users or demo accounts
      found = usersList.find(
        u => u.email.toLowerCase() === emailClean && passwordClean === 'password'
      ) || null;
    }

    if (found) {
      if (found.status === 'suspended') {
        setLoginError(`Your account is currently suspended by Admin until ${found.suspendedUntil?.split('T')[0]} due to safety standard violations.`);
        return;
      }
      if (found.status === 'blacklisted') {
        setLoginError(`Your account has been permanently blacklisted from SafeGo due to severe security violations.`);
        return;
      }
      
      setCurrentUser(found);
      setCurrentRole(found.role);
      setScreen('app');
    } else {
      setLoginError('Invalid email or password. Please try again.');
    }
  };

  // GOOGLE LOGIN ACTIONS
  const handleGoogleLoginSuccess = (user: User) => {
    if (user.status === 'suspended') {
      setLoginError(`Akun Anda sedang dibekukan oleh Admin hingga ${user.suspendedUntil?.split('T')[0]}.`);
      return;
    }
    if (user.status === 'blacklisted') {
      setLoginError(`Akun Anda telah di-blacklist permanen dari SafeGo.`);
      return;
    }

    setCurrentUser(user);
    setCurrentRole(user.role);
    setScreen('app');
  };

  const handleGoogleUnregisteredSelect = () => {
    // Automatically fill and switch to Sign Up
    setSignupEmail('reza.mahendra@gmail.com');
    setSignupName('Reza Mahendra');
    setScreen('signup');
  };

  // SIGN UP VALIDATION & PROFILE SETUP
  const isSignupFormValid = () => {
    return (
      signupName.trim() !== '' &&
      signupPhone.trim() !== '' &&
      signupEmail.trim() !== '' &&
      signupPassword !== '' &&
      signupPassword === signupConfirmPassword &&
      signupAvatar !== ''
    );
  };

  const handleRegularSignup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignupFormValid()) return;

    // Check if email already registered
    if (usersList.some(u => u.email.toLowerCase() === signupEmail.toLowerCase())) {
      alert('Email ini sudah terdaftar di SafeGo. Silakan masuk.');
      return;
    }

    const newUser: User = {
      id: `user_${Date.now()}`,
      name: signupName,
      email: signupEmail,
      phone: signupPhone,
      gender: signupGender,
      avatarUrl: signupAvatar,
      role: signupRole,
      status: 'active',
      createdAt: new Date().toISOString()
    };

    if (signupRole === 'driver') {
      newUser.driverDetails = {
        vehiclePlate: 'B ' + Math.floor(Math.random() * 8999 + 1000) + ' SGO',
        vehicleModel: 'Honda Beat (Hitam)',
        vehicleType: 'motor',
        safetyScore: 5.0,
        rating: 5.0,
        totalRides: 0,
        isOnline: false,
        verificationStatus: 'pending', // Wait for admin or upload SIM/KTP
      };
    }

    const updatedUsers = [...usersList, newUser];
    setUsersList(updatedUsers);
    
    // Automatically login
    setCurrentUser(newUser);
    setCurrentRole(newUser.role);
    setScreen('app');

    // Reset forms
    setSignupName('');
    setSignupPhone('');
    setSignupEmail('');
    setSignupPassword('');
    setSignupConfirmPassword('');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentRole(null);
    setScreen('login');
    setActiveOrder(null);
    setActiveBids([]);
  };

  // Shared lists update handlers
  const handleUpdateUsers = (updatedUsers: User[]) => {
    setUsersList(updatedUsers);
    // update current session if relevant
    if (currentUser) {
      const match = updatedUsers.find(u => u.id === currentUser.id);
      if (match) setCurrentUser(match);
    }
  };

  const handleAddHistoricalRide = (newRide: HistoricalRide) => {
    setHistoricalRides(prev => [...prev, newRide]);
  };

  const handleAddComplaint = (newComp: Complaint) => {
    setComplaints(prev => [...prev, newComp]);
  };

  return (
    <div className="relative min-h-screen bg-[#FAFAFC] text-slate-800">
      
      {/* 1. LOGIN SCREEN */}
      {screen === 'login' && (
        <div className="min-h-screen flex items-center justify-center px-4 py-12 relative overflow-hidden">
          {/* Subtle geometric circles in brand colors */}
          <div className="absolute -left-12 -top-12 w-64 h-64 rounded-full bg-[#6B4BB5]/5"></div>
          <div className="absolute -right-12 -bottom-12 w-80 h-80 rounded-full bg-[#1A1245]/5"></div>

          <div className="relative w-full max-w-md bg-white rounded-3xl p-8 border border-slate-100 shadow-2xl flex flex-col space-y-6 animate-in fade-in duration-200">
            
            {/* Logo Wordmark */}
            <div className="text-center">
              <div className="w-12 h-12 bg-[#1A1245] text-amber-400 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-md">
                <Shield className="w-6 h-6 fill-amber-400" />
              </div>
              <h2 className="font-display font-extrabold text-[#1A1245] text-2xl tracking-tight">SafeGo</h2>
              <p className="text-xs text-slate-400 mt-1">Ride-sharing focused on safety, security & comfort</p>
            </div>

            {loginError && (
              <div className="p-3.5 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 text-xs font-semibold leading-relaxed animate-shake">
                {loginError}
              </div>
            )}

            {/* Login form */}
            <form onSubmit={handleRegularLogin} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1.5 uppercase">Email Address</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full bg-[#F3F2F8] border border-transparent focus:border-[#6B4BB5] rounded-xl p-3 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#6B4BB5]/20"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase">Password</label>
                  <button
                    type="button"
                    onClick={() => setLoginError('Instructions to reset your password have been sent to your email address (Simulated).')}
                    className="text-[10px] text-[#6B4BB5] hover:underline font-semibold"
                  >
                    Forgot your password?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-[#F3F2F8] border border-transparent focus:border-[#6B4BB5] rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#6B4BB5]/20"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#1A1245] hover:bg-[#6B4BB5] text-white font-display font-bold py-3.5 rounded-xl transition-all shadow-md shadow-indigo-950/15"
              >
                Log in
              </button>
            </form>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-100"></div>
              <span className="flex-shrink mx-4 text-slate-400 text-[10px] uppercase font-bold tracking-wider">or</span>
              <div className="flex-grow border-t border-slate-100"></div>
            </div>

            {/* Google Authentication Bypass Button */}
            <button
              type="button"
              onClick={() => setIsGoogleModalOpen(true)}
              className="w-full flex items-center justify-center gap-2.5 border border-slate-100 hover:bg-slate-50 py-3 rounded-xl font-display text-slate-700 text-xs font-bold shadow-sm transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.69c-.29 1.5-.1.14-.1 2.07 1.52.42 2.05-1.52 1.52c.29-.65.45-1.37.45-2.07"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.97-1.08 7.96-2.91l-3.86-3c-1.08.72-2.45 1.16-4.1 1.16-3.14 0-5.8-2.12-6.75-4.97H1.31v3.1A12 12 0 0 0 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.25 14.28a7.2 7.2 0 0 1 0-4.56V6.62H1.31a11.96 11.96 0 0 0 0 10.76z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.23 2.67 1.31 6.62l3.94 3.1c.95-2.85 3.61-4.97 6.75-4.97z"
                />
              </svg>
              Continue with Google
            </button>

            {/* Account Sign Up link */}
            <p className="text-xs text-center text-slate-500">
              Don't have an account?{' '}
              <button
                onClick={() => setScreen('signup')}
                className="text-[#6B4BB5] hover:text-[#5B3FA0] font-bold underline cursor-pointer"
              >
                Sign in / Register
              </button>
            </p>
          </div>
        </div>
      )}

      {/* 2. SIGN UP SCREEN */}
      {screen === 'signup' && (
        <div className="min-h-screen flex items-center justify-center px-4 py-12 relative overflow-hidden">
          <div className="absolute -left-12 -top-12 w-64 h-64 rounded-full bg-[#6B4BB5]/5"></div>
          <div className="absolute -right-12 -bottom-12 w-80 h-80 rounded-full bg-[#1A1245]/5"></div>

          <div className="relative w-full max-w-xl bg-white rounded-3xl p-8 border border-slate-100 shadow-2xl space-y-6 animate-in fade-in duration-200">
            <div className="text-center">
              <h2 className="font-display font-extrabold text-[#1A1245] text-2xl">Daftar Akun SafeGo</h2>
              <p className="text-xs text-slate-400 mt-1">Gabung bersama ekosistem ojek online teraman & terpercaya</p>
            </div>

            <form onSubmit={handleRegularSignup} className="space-y-4">
              
              {/* Core fields Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    placeholder="Nama lengkap Anda..."
                    className="w-full bg-[#F3F2F8] border border-transparent focus:border-[#6B4BB5] rounded-xl p-2.5 text-xs focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Nomor HP</label>
                  <input
                    type="text"
                    required
                    value={signupPhone}
                    onChange={(e) => setSignupPhone(e.target.value)}
                    placeholder="Contoh: 0812-3456-7890"
                    className="w-full bg-[#F3F2F8] border border-transparent focus:border-[#6B4BB5] rounded-xl p-2.5 text-xs focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Email</label>
                  <input
                    type="email"
                    required
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="email@anda.com"
                    className="w-full bg-[#F3F2F8] border border-transparent focus:border-[#6B4BB5] rounded-xl p-2.5 text-xs focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Jenis Kelamin</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['Pria', 'Wanita'].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setSignupGender(g as any)}
                        className={`py-2 px-3 rounded-xl border text-center text-xs font-bold transition-all ${
                          signupGender === g
                            ? 'bg-[#1A1245] text-white border-[#1A1245]'
                            : 'bg-white border-slate-100 hover:border-slate-300 text-slate-600'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Kata Sandi</label>
                  <input
                    type="password"
                    required
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="Tentukan sandi..."
                    className="w-full bg-[#F3F2F8] border border-transparent focus:border-[#6B4BB5] rounded-xl p-2.5 text-xs focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Konfirmasi Kata Sandi</label>
                  <input
                    type="password"
                    required
                    value={signupConfirmPassword}
                    onChange={(e) => setSignupConfirmPassword(e.target.value)}
                    placeholder="Ketik ulang sandi..."
                    className="w-full bg-[#F3F2F8] border border-transparent focus:border-[#6B4BB5] rounded-xl p-2.5 text-xs focus:outline-none"
                  />
                  {signupPassword !== signupConfirmPassword && signupConfirmPassword !== '' && (
                    <p className="text-[9px] text-rose-500 mt-1 font-semibold">❌ Konfirmasi kata sandi tidak cocok.</p>
                  )}
                </div>
              </div>

              {/* Role Selection */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase">Mendaftar Sebagai Peran</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSignupRole('penumpang')}
                    className={`p-3.5 rounded-xl border text-center transition-all ${
                      signupRole === 'penumpang'
                        ? 'bg-[#6B4BB5]/10 border-[#6B4BB5] text-[#6B4BB5] font-bold'
                        : 'bg-white border-slate-100 hover:border-slate-300 text-slate-500'
                    }`}
                  >
                    <p className="text-xs">Penumpang</p>
                    <p className="text-[8px] opacity-70 mt-0.5">Mencari tumpangan aman</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSignupRole('driver')}
                    className={`p-3.5 rounded-xl border text-center transition-all ${
                      signupRole === 'driver'
                        ? 'bg-[#6B4BB5]/10 border-[#6B4BB5] text-[#6B4BB5] font-bold'
                        : 'bg-white border-slate-100 hover:border-slate-300 text-slate-500'
                    }`}
                  >
                    <p className="text-xs">Mitra Driver</p>
                    <p className="text-[8px] opacity-70 mt-0.5">Memulai pekerjaan mengemudi</p>
                  </button>
                </div>
              </div>

              {/* Avatar Selector - Minimum 6 options */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase">Pilih Avatar Profil Anda (Minimal 6 Galeri)</label>
                <div className="grid grid-cols-6 gap-2">
                  {AVATARS.map((url, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSignupAvatar(url)}
                      className={`relative aspect-square rounded-full overflow-hidden border-2 transition-all ${
                        signupAvatar === url 
                          ? 'border-[#6B4BB5] scale-105 shadow-md' 
                          : 'border-transparent hover:border-slate-300'
                      }`}
                    >
                      <img src={url} alt={`Avatar ${idx}`} className="w-full h-full object-cover" />
                      {signupAvatar === url && (
                        <div className="absolute inset-0 bg-[#6B4BB5]/10 flex items-center justify-center">
                          <UserCheck className="w-4 h-4 text-[#6B4BB5] fill-white" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={!isSignupFormValid() || signupPassword !== signupConfirmPassword}
                  className={`w-full py-3.5 font-display font-bold text-xs rounded-xl shadow-lg transition-all ${
                    !isSignupFormValid() || signupPassword !== signupConfirmPassword
                      ? 'bg-slate-100 text-slate-400 shadow-none cursor-not-allowed'
                      : 'bg-[#6B4BB5] hover:bg-[#5B3FA0] text-white hover:scale-[1.01] shadow-[#6B4BB5]/10'
                  }`}
                >
                  Registrasi Akun Baru
                </button>
              </div>
            </form>

            <p className="text-xs text-center text-slate-500 border-t border-slate-100 pt-3">
              Sudah memiliki akun?{' '}
              <button
                onClick={() => setScreen('login')}
                className="text-[#6B4BB5] hover:text-[#5B3FA0] font-bold underline"
              >
                Kembali ke Login
              </button>
            </p>
          </div>
        </div>
      )}

      {/* 3. DOCK COMPONENT BASED ON CURRENT SESSION ROLE */}
      {screen === 'app' && currentUser && currentRole && (
        <div className="pb-24">
          
          {currentRole === 'penumpang' && (
            <PassengerDashboard
              currentUser={currentUser}
              usersList={usersList}
              onUpdateUsers={handleUpdateUsers}
              historicalRides={historicalRides}
              onAddHistoricalRide={handleAddHistoricalRide}
              complaints={complaints}
              onAddComplaint={handleAddComplaint}
              activeOrder={activeOrder}
              onSetActiveOrder={setActiveOrder}
              activeBids={activeBids}
              onSetActiveBids={setActiveBids}
              onLogout={handleLogout}
            />
          )}

          {currentRole === 'driver' && (
            <DriverDashboard
              currentUser={currentUser}
              onUpdateCurrentUser={setCurrentUser}
              usersList={usersList}
              onUpdateUsers={handleUpdateUsers}
              historicalRides={historicalRides}
              activeOrder={activeOrder}
              onSetActiveOrder={setActiveOrder}
              activeBids={activeBids}
              onSetActiveBids={setActiveBids}
              onLogout={handleLogout}
            />
          )}

          {currentRole === 'admin' && (
            <AdminDashboard
              currentUser={currentUser}
              usersList={usersList}
              onUpdateUsers={handleUpdateUsers}
              historicalRides={historicalRides}
              complaints={complaints}
              onUpdateComplaints={setComplaints}
              onLogout={handleLogout}
            />
          )}

        </div>
      )}

      {/* 4. GOOGLE AUTH POPUP SIMULATION MODAL */}
      <GoogleLoginModal
        isOpen={isGoogleModalOpen}
        onClose={() => setIsGoogleModalOpen(false)}
        registeredUsers={usersList}
        onLoginSuccess={handleGoogleLoginSuccess}
        onUnregisteredSelect={handleGoogleUnregisteredSelect}
      />



    </div>
  );
}
