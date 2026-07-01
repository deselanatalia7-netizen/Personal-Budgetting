import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthForm } from './features/auth/AuthForm';
import { FinancialDashboard } from './features/dashboard/FinancialDashboard';
import { TransactionManager } from './features/transactions/TransactionManager';
import { CategoryManager } from './features/categories/CategoryManager';
import { 
  LayoutDashboard, Receipt, FolderTree, LogOut, User 
} from 'lucide-react';

type Tab = 'dashboard' | 'transactions' | 'categories';

// Aplikasi Terautentikasi (Setelah Tenant Login)
const AuthenticatedApp: React.FC = () => {
  const { user, signOut, isGuestMode } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-primary)' }}>
      {/* Navigation Bar */}
      <header style={{ 
        borderBottom: '1px solid var(--border-color)', 
        backdropFilter: 'blur(12px)',
        position: 'sticky',
        top: 0,
        zIndex: 10,
        backgroundColor: 'rgba(11, 15, 25, 0.8)'
      }}>
        <div className="container" style={{ height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          
          {/* Logo & Brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }} onClick={() => setActiveTab('dashboard')}>
            <img src="/src/assets/logo.svg" alt="Amana Budget Logo" style={{ width: '32px', height: '32px' }} />
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.25rem', letterSpacing: '-0.02em' }}>
              AMANA BUDGET
            </span>
          </div>

          {/* Menu Tab */}
          <nav style={{ display: 'flex', gap: '0.5rem' }}>
            <button 
              className={`btn ${activeTab === 'dashboard' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveTab('dashboard')}
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
            >
              <LayoutDashboard size={16} />
              <span className="hide-mobile" style={{ marginLeft: '4px' }}>Dashboard</span>
            </button>
            <button 
              className={`btn ${activeTab === 'transactions' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveTab('transactions')}
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
            >
              <Receipt size={16} />
              <span className="hide-mobile" style={{ marginLeft: '4px' }}>Transaksi</span>
            </button>
            <button 
              className={`btn ${activeTab === 'categories' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveTab('categories')}
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
            >
              <FolderTree size={16} />
              <span className="hide-mobile" style={{ marginLeft: '4px' }}>Kategori</span>
            </button>
          </nav>

          {/* Tenant Status & Logout */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div className="hide-mobile" style={{ 
              fontSize: '0.75rem', 
              padding: '6px 12px', 
              borderRadius: '99px', 
              backgroundColor: isGuestMode ? 'var(--warning-glow)' : 'var(--primary-glow)', 
              color: isGuestMode ? 'var(--warning)' : 'var(--text-primary)', 
              fontWeight: 500,
              border: isGuestMode ? '1px solid rgba(245, 158, 11, 0.2)' : '1px solid rgba(99, 102, 241, 0.2)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              <User size={13} style={{ color: isGuestMode ? 'var(--warning)' : 'var(--primary)' }} />
              <span>{isGuestMode ? 'Mode Demo (Penyimpanan Lokal)' : user?.email}</span>
            </div>
            
            <button 
              className="btn btn-secondary" 
              onClick={signOut}
              style={{ padding: '0.5rem 0.85rem', fontSize: '0.85rem', gap: '0.35rem' }}
              title="Keluar Sesi"
            >
              <LogOut size={15} />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container animate-fade-in" style={{ flex: 1, padding: '2rem 0' }}>
        {activeTab === 'dashboard' && <FinancialDashboard />}
        {activeTab === 'transactions' && <TransactionManager />}
        {activeTab === 'categories' && <CategoryManager />}
      </main>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--border-color)', padding: '2rem 0', marginTop: '3rem', backgroundColor: 'var(--bg-secondary)' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>&copy; 2026 Amana Budget SaaS. Hak Cipta Dilindungi.</div>
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            <a href="#terms" onClick={(e) => { e.preventDefault(); alert('Syarat & Ketentuan Layanan MVP'); }}>Syarat Ketentuan</a>
            <a href="#privacy" onClick={(e) => { e.preventDefault(); alert('Kebijakan Privasi Data Tenant'); }}>Kebijakan Privasi</a>
            <a href="#docs" onClick={(e) => { e.preventDefault(); alert('Dokumentasi Isolasi RLS Database'); }}>Keamanan Data</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

// Halaman Landing / Selamat Datang (Sebelum Login)
const WelcomePage: React.FC = () => {
  const { signInAsGuest } = useAuth();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-primary)' }}>
      {/* Navigation Bar */}
      <header style={{ 
        borderBottom: '1px solid var(--border-color)', 
        backdropFilter: 'blur(12px)',
        position: 'sticky',
        top: 0,
        zIndex: 10,
        backgroundColor: 'rgba(11, 15, 25, 0.8)'
      }}>
        <div className="container" style={{ height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <img src="/src/assets/logo.svg" alt="Amana Budget Logo" style={{ width: '32px', height: '32px' }} />
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.25rem', letterSpacing: '-0.02em' }}>
              AMANA BUDGET
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ 
              fontSize: '0.75rem', 
              padding: '4px 10px', 
              borderRadius: '99px', 
              backgroundColor: 'rgba(16, 185, 129, 0.1)', 
              color: 'var(--success)', 
              fontWeight: 600,
              border: '1px solid rgba(16, 185, 129, 0.2)',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--success)' }}></span>
              <span>Supabase RLS Aktif</span>
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3rem 0' }}>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '3.5rem', width: '100%', alignItems: 'center' }}>
          
          {/* Kolom Info Bisnis */}
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'var(--primary-glow)', padding: '0.5rem 1rem', borderRadius: '99px', border: '1px solid rgba(99, 102, 241, 0.3)', marginBottom: '1.5rem' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--primary)' }}></span>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Fase Siap Implementasi</span>
            </div>
            
            <h1 style={{ fontSize: '3rem', fontFamily: 'var(--font-display)', marginBottom: '1.5rem', lineHeight: '1.15' }}>
              Amana Budget <br />
              <span style={{ background: 'linear-gradient(to right, #6366f1, #10b981)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                Multi-Tenant SaaS
              </span>
            </h1>
            
            <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', marginBottom: '2.5rem', lineHeight: '1.7' }}>
              Aplikasi pencatatan keuangan pribadi modern dengan jaminan isolasi keamanan data secara mutlak. Menggunakan kebijakan <strong>PostgreSQL Row Level Security (RLS)</strong> langsung di database terdalam untuk melindungi privasi finansial Anda.
            </p>

            <div className="glass-card" style={{ padding: '1.25rem' }}>
              <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem', fontFamily: 'var(--font-display)' }}>Fitur Unggulan Arsitektur:</h3>
              <ul style={{ listStyle: 'none', paddingLeft: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <li>🔒 **Isolasi RLS Database**: Data terenkripsi dan tersekat absolut antar-tenant.</li>
                <li>⚡ **React + Vite**: Respon kilat dan transisi antarmuka tanpa reload halaman.</li>
                <li>📊 **Visualisasi Grafik**: Grafik area & komparasi anggaran interaktif dari Recharts.</li>
                <li>⚠️ **Batas Anggaran**: Indikator batas pengeluaran bulanan dinamis dengan peringatan.</li>
              </ul>
            </div>

            <div style={{ marginTop: '2rem' }}>
              <button 
                className="btn btn-primary animate-pulse"
                onClick={signInAsGuest}
                style={{ 
                  width: '100%',
                  padding: '0.85rem 1.5rem', 
                  fontSize: '1rem', 
                  fontWeight: 600,
                  background: 'linear-gradient(to right, var(--primary), #10b981)',
                  border: 'none',
                  boxShadow: '0 4px 15px rgba(99, 102, 241, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  cursor: 'pointer'
                }}
              >
                <span>Masuk dengan Mode Demo (Guest)</span>
              </button>
            </div>
          </div>

          {/* Kolom Form Autentikasi */}
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <AuthForm />
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--border-color)', padding: '2rem 0', backgroundColor: 'var(--bg-secondary)' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>&copy; 2026 Amana Budget SaaS. Hak Cipta Dilindungi.</div>
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            <a href="#terms" onClick={(e) => { e.preventDefault(); alert('Syarat & Ketentuan Layanan MVP'); }}>Syarat Ketentuan</a>
            <a href="#privacy" onClick={(e) => { e.preventDefault(); alert('Kebijakan Privasi Data Tenant'); }}>Kebijakan Privasi</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

// Komponen Pembungkus Utama untuk Menyediakan Context
const AppContent: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex-center" style={{ height: '100vh', flexDirection: 'column', gap: '1rem', backgroundColor: 'var(--bg-primary)' }}>
        <div className="spinner" style={{ width: '40px', height: '40px', borderWidth: '3px' }}></div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontFamily: 'var(--font-body)' }}>Mengecek sesi autentikasi...</p>
      </div>
    );
  }

  return user ? <AuthenticatedApp /> : <WelcomePage />;
};

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
