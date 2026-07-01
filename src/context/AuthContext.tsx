import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabaseClient';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signOut: () => Promise<void>;
  signInAsGuest: () => void;
  isGuestMode: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const isGuestMode = user?.id === 'guest-tenant-id';

  const signInAsGuest = () => {
    setLoading(true);
    localStorage.setItem('is_guest', 'true');
    const guestUser = {
      id: 'guest-tenant-id',
      email: 'guest@amanabudget.local',
      app_metadata: {},
      user_metadata: {},
      aud: 'authenticated',
      created_at: new Date().toISOString()
    } as User;
    const guestSession = {
      access_token: 'guest-token',
      token_type: 'bearer',
      expires_in: 3600,
      user: guestUser
    } as Session;
    setSession(guestSession);
    setUser(guestUser);
    setLoading(false);
  };

  const GUEST_USER: User = {
    id: 'guest-tenant-id',
    email: 'guest@amanabudget.local',
    app_metadata: {},
    user_metadata: {},
    aud: 'authenticated',
    created_at: new Date().toISOString()
  } as User;

  const GUEST_SESSION: Session = {
    access_token: 'guest-token',
    token_type: 'bearer',
    expires_in: 3600,
    refresh_token: '',
    user: GUEST_USER
  } as Session;

  useEffect(() => {
    // Cek mode guest TERLEBIH DAHULU secara sinkron (tanpa network)
    const isGuestFlag = localStorage.getItem('is_guest');
    
    // Default: jika belum pernah atur is_guest, langsung masuk sebagai guest
    if (isGuestFlag !== 'false') {
      localStorage.setItem('is_guest', 'true');
      setSession(GUEST_SESSION);
      setUser(GUEST_USER);
      setLoading(false);
      return; // Skip Supabase check entirely
    }

    // Jika is_guest = 'false', pengguna sudah pernah logout dan pilih login Supabase
    // Coba ambil sesi Supabase yang aktif
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    if (!supabaseUrl) {
      // Supabase tidak dikonfigurasi, kembali ke mode guest
      localStorage.setItem('is_guest', 'true');
      setSession(GUEST_SESSION);
      setUser(GUEST_USER);
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setSession(session);
        setUser(session.user);
      } else {
        setSession(null);
        setUser(null);
      }
      setLoading(false);
    }).catch(() => {
      setLoading(false);
    });

    // Dengarkan perubahan status autentikasi (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        localStorage.setItem('is_guest', 'false');
        setSession(session);
        setUser(session.user);
      } else {
        setSession(null);
        setUser(null);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);


  const signOut = async () => {
    setLoading(true);
    try {
      localStorage.setItem('is_guest', 'false');
      if (session && session.access_token !== 'guest-token') {
        await supabase.auth.signOut();
      }
      setSession(null);
      setUser(null);
    } catch (error) {
      console.error('Gagal keluar dari sesi:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signOut, signInAsGuest, isGuestMode }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth harus digunakan di dalam komponen AuthProvider');
  }
  return context;
};
