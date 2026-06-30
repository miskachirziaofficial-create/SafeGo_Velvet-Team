import React, { useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { User } from '../types';

interface GoogleLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  registeredUsers: User[];
  onLoginSuccess: (user: User) => void;
  onUnregisteredSelect: () => void;
}

export const GoogleLoginModal: React.FC<GoogleLoginModalProps> = ({
  isOpen,
  onClose,
  registeredUsers,
  onLoginSuccess,
  onUnregisteredSelect,
}) => {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loadingEmail, setLoadingEmail] = useState<string | null>(null);

  if (!isOpen) return null;

  // Mock list of Google accounts previously logged-in on this device
  const googleAccounts = [
    {
      name: 'Siti Rahma',
      email: 'siti@safego.com',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      isRegistered: true,
    },
    {
      name: 'Budi Santoso',
      email: 'budi@safego.com',
      avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&q=80',
      isRegistered: true,
    },
    {
      name: 'Reza Mahendra',
      email: 'reza.mahendra@gmail.com',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
      isRegistered: false, // Not registered in SafeGo yet
    },
  ];

  const handleAccountClick = (account: typeof googleAccounts[0]) => {
    setLoadingEmail(account.email);
    setErrorMsg(null);

    setTimeout(() => {
      setLoadingEmail(null);
      if (account.isRegistered) {
        // Find user in registered list
        const found = registeredUsers.find(u => u.email.toLowerCase() === account.email.toLowerCase());
        if (found) {
          onLoginSuccess(found);
          onClose();
        } else {
          setErrorMsg('Galat: Akun tidak ditemukan di database lokal.');
        }
      } else {
        // Show "Akun belum terdaftar" warning
        setErrorMsg('Akun Google ini belum terdaftar di SafeGo. Silakan lakukan pendaftaran terlebih dahulu.');
        setTimeout(() => {
          onUnregisteredSelect();
          onClose();
        }, 3000);
      }
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 flex flex-col p-6 animate-in fade-in-50 zoom-in-95 duration-200">
        
        {/* Google Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            {/* Custom Google G Logo SVG */}
            <svg className="w-5 h-5" viewBox="0 0 24 24">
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
            <span className="font-display font-semibold text-slate-800 text-sm">Masuk dengan Google</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-slate-100 text-slate-400 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="py-6">
          <div className="text-center mb-6">
            <h3 className="font-display font-bold text-[#1A1245] text-lg">Pilih salah satu Akun</h3>
            <p className="text-xs text-slate-500 mt-1">untuk melanjutkan perjalanan dengan aplikasi SafeGo</p>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-100 rounded-xl flex items-start gap-2 text-rose-700 text-xs animate-shake">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Akun Belum Terdaftar</p>
                <p className="mt-0.5">{errorMsg}</p>
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            {googleAccounts.map((account) => {
              const isLoading = loadingEmail === account.email;
              return (
                <button
                  key={account.email}
                  onClick={() => !loadingEmail && handleAccountClick(account)}
                  disabled={!!loadingEmail}
                  className="w-full flex items-center justify-between p-3.5 border border-slate-100 hover:border-[#6B4BB5]/40 hover:bg-[#6B4BB5]/5 rounded-2xl text-left transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#6B4BB5]/20 group"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={account.avatar}
                      alt={account.name}
                      className="w-10 h-10 rounded-full object-cover border border-slate-200"
                    />
                    <div>
                      <h4 className="font-semibold text-[#1A1245] text-sm group-hover:text-[#6B4BB5] transition-colors">
                        {account.name}
                      </h4>
                      <p className="text-xs text-slate-400 font-mono">{account.email}</p>
                    </div>
                  </div>
                  
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-[#6B4BB5] border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      account.isRegistered 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                        : 'bg-amber-50 text-amber-700 border border-amber-100'
                    }`}>
                      {account.isRegistered ? 'Terdaftar' : 'Baru'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer info */}
        <div className="text-[10px] text-center text-slate-400 border-t border-slate-100 pt-4">
          Data simulasi Google Auth. SafeGo menjaga keamanan data pribadi Anda melalui penyamaran nomor telepon dan verifikasi berjenjang.
        </div>
      </div>
    </div>
  );
};
