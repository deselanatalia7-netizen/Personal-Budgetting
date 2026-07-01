import React, { useState } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { Mail, Lock, UserPlus, LogIn, AlertCircle, CheckCircle2 } from 'lucide-react';

interface AuthFormProps {
  onSuccess?: () => void;
}

export const AuthForm: React.FC<AuthFormProps> = ({ onSuccess }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      if (isSignUp) {
        // Pendaftaran
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
        });

        if (signUpError) throw signUpError;

        // Jika berhasil, Supabase mengirim email konfirmasi jika dikonfigurasi,
        // jika tidak, pengguna mungkin langsung log in atau disuruh cek email
        if (data.session) {
          setSuccessMsg('Pendaftaran berhasil! Sesi telah dibuat.');
          if (onSuccess) onSuccess();
        } else {
          setSuccessMsg('Pendaftaran berhasil! Silakan cek email Anda untuk konfirmasi (jika diaktifkan) atau silakan login.');
          setIsSignUp(false); // Arahkan ke login form
        }
      } else {
        // Masuk sesi
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (signInError) throw signInError;

        setSuccessMsg('Masuk sesi berhasil!');
        if (onSuccess) onSuccess();
      }
    } catch (err: any) {
      console.error('Eror autentikasi:', err);
      setError(err.message || 'Terjadi kesalahan sistem saat autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-card animate-fade-in" style={{ maxWidth: '450px', width: '100%', margin: '0 auto', padding: '2.5rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <div style={{ 
          display: 'inline-flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          width: '56px', 
          height: '56px', 
          borderRadius: '16px', 
          backgroundColor: 'var(--primary-glow)', 
          border: '1px solid rgba(99, 102, 241, 0.2)',
          marginBottom: '1rem',
          color: 'var(--primary)'
        }}>
          {isSignUp ? <UserPlus size={28} /> : <LogIn size={28} />}
        </div>
        <h2 style={{ fontSize: '1.75rem', fontFamily: 'var(--font-display)', marginBottom: '0.5rem' }}>
          {isSignUp ? 'Buat Akun Baru' : 'Masuk Workspace'}
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
          {isSignUp 
            ? 'Daftarkan email Anda untuk mulai mengelola keuangan pribadi secara aman.' 
            : 'Masukkan kredensial tenant untuk masuk ke ruang finansial Anda.'}
        </p>
      </div>

      {error && (
        <div style={{ 
          display: 'flex', 
          alignItems: 'flex-start', 
          gap: '0.75rem', 
          backgroundColor: 'var(--danger-glow)', 
          border: '1px solid rgba(244, 63, 94, 0.2)', 
          padding: '0.875rem 1rem', 
          borderRadius: '8px', 
          color: 'var(--danger)', 
          fontSize: '0.85rem', 
          marginBottom: '1.5rem' 
        }}>
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div style={{ 
          display: 'flex', 
          alignItems: 'flex-start', 
          gap: '0.75rem', 
          backgroundColor: 'var(--success-glow)', 
          border: '1px solid rgba(16, 185, 129, 0.2)', 
          padding: '0.875rem 1rem', 
          borderRadius: '8px', 
          color: 'var(--success)', 
          fontSize: '0.85rem', 
          marginBottom: '1.5rem' 
        }}>
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="auth-email">Email Pengguna</label>
          <div style={{ position: 'relative' }}>
            <Mail 
              size={18} 
              style={{ 
                position: 'absolute', 
                left: '12px', 
                top: '50%', 
                transform: 'translateY(-50%)', 
                color: 'var(--text-muted)' 
              }} 
            />
            <input 
              id="auth-email"
              type="email" 
              className="form-control" 
              placeholder="nama@email.com" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ paddingLeft: '2.5rem' }}
              disabled={loading}
              required
            />
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <label htmlFor="auth-password" style={{ margin: 0 }}>Kata Sandi</label>
            {!isSignUp && (
              <a href="#reset" style={{ fontSize: '0.8rem', color: 'var(--primary)' }} onClick={(e) => { e.preventDefault(); alert('Hubungi administrator untuk penyetelan ulang sandi.'); }}>
                Lupa sandi?
              </a>
            )}
          </div>
          <div style={{ position: 'relative' }}>
            <Lock 
              size={18} 
              style={{ 
                position: 'absolute', 
                left: '12px', 
                top: '50%', 
                transform: 'translateY(-50%)', 
                color: 'var(--text-muted)' 
              }} 
            />
            <input 
              id="auth-password"
              type="password" 
              className="form-control" 
              placeholder="••••••••" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ paddingLeft: '2.5rem' }}
              disabled={loading}
              required
            />
          </div>
        </div>

        <button 
          type="submit" 
          className="btn btn-primary" 
          style={{ width: '100%', justifyContent: 'center' }}
          disabled={loading}
        >
          {loading ? (
            <>
              <div className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px' }}></div>
              <span>Memproses...</span>
            </>
          ) : (
            <span>{isSignUp ? 'Daftar Tenant Baru' : 'Masuk ke Workspace'}</span>
          )}
        </button>
      </form>

      <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.85rem' }}>
        <span style={{ color: 'var(--text-secondary)' }}>
          {isSignUp ? 'Sudah memiliki akun?' : 'Belum terdaftar sebagai tenant?'}
        </span>{' '}
        <button 
          type="button"
          onClick={() => {
            setIsSignUp(!isSignUp);
            setError(null);
            setSuccessMsg(null);
          }}
          style={{ 
            background: 'none', 
            border: 'none', 
            color: 'var(--primary)', 
            fontWeight: 600, 
            cursor: 'pointer',
            padding: 0,
            textDecoration: 'underline'
          }}
          disabled={loading}
        >
          {isSignUp ? 'Masuk di Sini' : 'Daftar di Sini'}
        </button>
      </div>
    </div>
  );
};
