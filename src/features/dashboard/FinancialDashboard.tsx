import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSupabase } from '../../hooks/useSupabase';
import { Database } from '../../types/database.types';
import { formatRupiah } from '../../utils/formatters';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, 
  CartesianGrid, Tooltip, BarChart, Bar, Legend 
} from 'recharts';
import { 
  TrendingUp, TrendingDown, Wallet, Calendar, AlertTriangle, 
  Settings, Check, RefreshCw 
} from 'lucide-react';

type Transaction = Database['public']['Tables']['transactions']['Row'] & {
  categories: {
    id: string;
    name: string;
    type: 'INCOME' | 'EXPENSE';
  } | null;
};

export const FinancialDashboard: React.FC = () => {
  const { supabase, tenantId } = useSupabase();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Budget Limit states (tersimpan di localStorage spesifik per tenant)
  const [budgetLimit, setBudgetLimit] = useState<number>(() => {
    if (tenantId) {
      const saved = localStorage.getItem(`budget_limit_${tenantId}`);
      return saved ? parseFloat(saved) : 5000000; // 5 Juta Default
    }
    return 5000000;
  });
  const [isEditingLimit, setIsEditingLimit] = useState(false);
  const [limitInput, setLimitInput] = useState(budgetLimit.toString());

  // Ambil daftar transaksi milik tenant
  const fetchTransactions = useCallback(async () => {
    if (!tenantId) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select(`
          id,
          user_id,
          category_id,
          amount,
          transaction_date,
          description,
          created_at,
          categories (
            id,
            name,
            type
          )
        `)
        .order('transaction_date', { ascending: true }); // Mengurutkan dari terlama untuk grafik tren

      if (error) throw error;
      setTransactions((data as any) || []);
    } catch (err) {
      console.error('Gagal mengambil data transaksi untuk dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, [supabase, tenantId]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // Set ulang input budgetLimit saat tenantId berganti atau budgetLimit berganti
  useEffect(() => {
    if (tenantId) {
      const saved = localStorage.getItem(`budget_limit_${tenantId}`);
      const val = saved ? parseFloat(saved) : 5000000;
      setBudgetLimit(val);
      setLimitInput(val.toString());
    }
  }, [tenantId]);

  // Simpan limit anggaran baru ke localStorage
  const handleSaveLimit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(limitInput);
    if (!isNaN(val) && val > 0) {
      setBudgetLimit(val);
      if (tenantId) {
        localStorage.setItem(`budget_limit_${tenantId}`, val.toString());
      }
      setIsEditingLimit(false);
    } else {
      alert('Masukkan batas anggaran yang valid dan lebih dari 0.');
    }
  };

  // Kalkulasi Finansial (KPI) menggunakan useMemo
  const kpis = useMemo(() => {
    let income = 0;
    let expense = 0;
    
    transactions.forEach(tx => {
      const amt = Number(tx.amount);
      if (tx.categories?.type === 'INCOME') {
        income += amt;
      } else if (tx.categories?.type === 'EXPENSE') {
        expense += amt;
      }
    });

    return {
      totalIncome: income,
      totalExpense: expense,
      netBalance: income - expense,
      percentageUsed: budgetLimit > 0 ? Math.min((expense / budgetLimit) * 100, 100) : 0,
      rawPercentageUsed: budgetLimit > 0 ? (expense / budgetLimit) * 100 : 0
    };
  }, [transactions, budgetLimit]);

  // Mendapatkan warna progress bar berdasarkan persentase
  const getProgressColor = (percent: number) => {
    if (percent >= 90) return 'var(--danger)';
    if (percent >= 75) return 'var(--warning)';
    return 'var(--success)';
  };

  // Agregasi Data untuk Grafik Bulanan (Recharts)
  const chartData = useMemo(() => {
    // Kelompokkan transaksi berdasarkan bulan dan tahun (YYYY-MM)
    const groups: { [key: string]: { dateLabel: string; Pemasukan: number; Pengeluaran: number } } = {};
    
    // Inisialisasi bulan aktif jika transaksi kosong
    if (transactions.length === 0) {
      const today = new Date();
      const monthLabel = today.toLocaleString('id-ID', { month: 'short', year: '2-digit' });
      return [{ dateLabel: monthLabel, Pemasukan: 0, Pengeluaran: 0 }];
    }

    transactions.forEach(tx => {
      const d = new Date(tx.transaction_date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('id-ID', { month: 'short', year: '2-digit' });
      const amt = Number(tx.amount);

      if (!groups[key]) {
        groups[key] = {
          dateLabel: label,
          Pemasukan: 0,
          Pengeluaran: 0
        };
      }

      if (tx.categories?.type === 'INCOME') {
        groups[key].Pemasukan += amt;
      } else if (tx.categories?.type === 'EXPENSE') {
        groups[key].Pengeluaran += amt;
      }
    });

    // Urutkan berdasarkan kunci tahun-bulan (YYYY-MM)
    return Object.keys(groups)
      .sort()
      .map(key => groups[key]);
  }, [transactions]);

  // Format angka besar untuk label grafik agar lebih pendek (misal: 1jt, 500k)
  const formatChartYAxis = (value: number) => {
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}jt`;
    if (value >= 1000) return `${(value / 1000).toFixed(0)}k`;
    return value.toString();
  };

  // Custom Tooltip untuk Recharts
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass-card" style={{ padding: '0.75rem 1rem', border: '1px solid var(--border-color)', fontSize: '0.85rem' }}>
          <p style={{ fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>{label}</p>
          {payload.map((p: any, idx: number) => (
            <p key={idx} style={{ color: p.color, display: 'flex', justifyContent: 'space-between', gap: '1.5rem', margin: '2px 0' }}>
              <span>{p.name}:</span>
              <span style={{ fontWeight: 600 }}>{formatRupiah(p.value)}</span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="animate-fade-in" style={{ padding: '2rem 0' }}>
      
      {/* Header Dashboard */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.8rem', fontFamily: 'var(--font-display)', marginBottom: '0.25rem' }}>Ringkasan Dashboard Finansial</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Pantau arus kas bulanan dan kendalikan anggaran Anda dengan visualisasi grafik interaktif.
          </p>
        </div>
        <button 
          className="btn btn-secondary" 
          onClick={fetchTransactions} 
          disabled={loading}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.2rem', fontSize: '0.85rem' }}
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          <span>Muat Ulang Data</span>
        </button>
      </div>

      {/* 3 Kolom Kartu KPI */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
        
        {/* Net Balance */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase' }}>Saldo Bersih (Net Balance)</span>
              <div style={{ backgroundColor: 'var(--primary-glow)', color: 'var(--primary)', padding: '6px', borderRadius: '8px' }}>
                <Wallet size={18} />
              </div>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 700, fontFamily: 'var(--font-display)', color: kpis.netBalance >= 0 ? 'var(--text-primary)' : 'var(--danger)' }}>
              {formatRupiah(kpis.netBalance)}
            </div>
          </div>
          <div style={{ fontSize: '0.8rem', color: kpis.netBalance >= 0 ? 'var(--success)' : 'var(--danger)', marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <span>{kpis.netBalance >= 0 ? '✓ Arus kas positif' : '⚠️ Defisit anggaran'}</span>
          </div>
        </div>

        {/* Income */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase' }}>Total Pemasukan (Income)</span>
              <div style={{ backgroundColor: 'var(--success-glow)', color: 'var(--success)', padding: '6px', borderRadius: '8px' }}>
                <TrendingUp size={18} />
              </div>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--success)' }}>
              {formatRupiah(kpis.totalIncome)}
            </div>
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '1rem' }}>
            Jumlah akumulasi pemasukan dari seluruh transaksi
          </div>
        </div>

        {/* Expense */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase' }}>Total Pengeluaran (Expense)</span>
              <div style={{ backgroundColor: 'var(--danger-glow)', color: 'var(--danger)', padding: '6px', borderRadius: '8px' }}>
                <TrendingDown size={18} />
              </div>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--danger)' }}>
              {formatRupiah(kpis.totalExpense)}
            </div>
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '1rem' }}>
            Jumlah akumulasi pengeluaran dari seluruh transaksi
          </div>
        </div>

      </div>

      {/* Widget Indikator Batas Anggaran */}
      <div className="glass-card" style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>Pengawasan Batas Anggaran Bulanan</span>
              {kpis.rawPercentageUsed >= 90 && (
                <span style={{ 
                  color: 'var(--danger)', 
                  backgroundColor: 'var(--danger-glow)', 
                  fontSize: '0.75rem', 
                  padding: '2px 8px', 
                  borderRadius: '12px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}>
                  <AlertTriangle size={12} /> Kritis
                </span>
              )}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
              Batas toleransi maksimal pengeluaran berjalan untuk tenant aktif.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            {isEditingLimit ? (
              <form onSubmit={handleSaveLimit} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Rp</span>
                  <input
                    type="number"
                    className="form-control"
                    value={limitInput}
                    onChange={(e) => setLimitInput(e.target.value)}
                    style={{ padding: '0.4rem 0.75rem 0.4rem 2rem', fontSize: '0.85rem', width: '130px' }}
                    min="1"
                    required
                  />
                </div>
                <button type="submit" className="btn btn-success" style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem' }}>
                  <Check size={14} />
                </button>
                <button type="button" className="btn btn-secondary" style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem' }} onClick={() => { setIsEditingLimit(false); setLimitInput(budgetLimit.toString()); }}>
                  Batal
                </button>
              </form>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Batas Anggaran saat ini:</div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatRupiah(budgetLimit)}</div>
                </div>
                <button 
                  className="btn btn-secondary" 
                  style={{ padding: '0.4rem 0.6rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }} 
                  onClick={() => setIsEditingLimit(true)}
                  title="Ubah Batas Anggaran"
                >
                  <Settings size={15} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Progress Bar Anggaran */}
        <div style={{ width: '100%', height: '12px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '99px', overflow: 'hidden', marginBottom: '1rem' }}>
          <div style={{ 
            width: `${kpis.percentageUsed}%`, 
            height: '100%', 
            backgroundColor: getProgressColor(kpis.rawPercentageUsed), 
            transition: 'width 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
            boxShadow: `0 0 10px ${getProgressColor(kpis.rawPercentageUsed)}`
          }} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Terpakai: <strong style={{ color: getProgressColor(kpis.rawPercentageUsed) }}>{formatRupiah(kpis.totalExpense)}</strong> ({kpis.rawPercentageUsed.toFixed(1)}%)
          </span>
          
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Sisa Kuota: <strong style={{ color: budgetLimit - kpis.totalExpense >= 0 ? 'var(--success)' : 'var(--danger)' }}>
              {formatRupiah(budgetLimit - kpis.totalExpense)}
            </strong>
          </span>
        </div>

        {/* Alur Peringatan */}
        {kpis.rawPercentageUsed >= 90 && (
          <div style={{ 
            marginTop: '1.25rem', 
            backgroundColor: 'rgba(244, 63, 94, 0.05)', 
            border: '1px solid rgba(244, 63, 94, 0.15)', 
            padding: '0.75rem 1rem', 
            borderRadius: '8px', 
            color: 'var(--danger)', 
            fontSize: '0.85rem',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <AlertTriangle size={18} style={{ animation: 'pulse 1.5s infinite' }} />
            <span>Peringatan: Total pengeluaran bulanan Anda telah melampaui atau mendekati 90% batas anggaran maksimal! Pertimbangkan untuk membatasi pengeluaran non-primer.</span>
          </div>
        )}

        {kpis.rawPercentageUsed >= 75 && kpis.rawPercentageUsed < 90 && (
          <div style={{ 
            marginTop: '1.25rem', 
            backgroundColor: 'rgba(245, 158, 11, 0.05)', 
            border: '1px solid rgba(245, 158, 11, 0.15)', 
            padding: '0.75rem 1rem', 
            borderRadius: '8px', 
            color: 'var(--warning)', 
            fontSize: '0.85rem',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <AlertTriangle size={18} />
            <span>Perhatian: Pengeluaran bulanan Anda sudah melebihi 75% batas aman. Berhati-hatilah agar tidak melampaui batas anggaran Anda.</span>
          </div>
        )}
      </div>

      {/* Grid Grafik Recharts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '2rem', alignItems: 'stretch' }}>
        
        {/* Grafik Tren Arus Kas Bulanan */}
        <div className="glass-card" style={{ minHeight: '380px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '1.5rem', fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={18} style={{ color: 'var(--primary)' }} />
            Grafik Tren Pemasukan & Pengeluaran
          </h3>

          <div style={{ flex: 1, width: '100%', minHeight: '260px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--success)" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="var(--success)" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--danger)" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="var(--danger)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="dateLabel" stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                <YAxis 
                  stroke="var(--text-muted)" 
                  fontSize={11} 
                  tickLine={false} 
                  tickFormatter={formatChartYAxis}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Area 
                  type="monotone" 
                  dataKey="Pemasukan" 
                  stroke="var(--success)" 
                  fillOpacity={1} 
                  fill="url(#colorIncome)" 
                  strokeWidth={2}
                />
                <Area 
                  type="monotone" 
                  dataKey="Pengeluaran" 
                  stroke="var(--danger)" 
                  fillOpacity={1} 
                  fill="url(#colorExpense)" 
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Grafik Batas Perbandingan (BarChart) */}
        <div className="glass-card" style={{ minHeight: '380px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '1.5rem', fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingUp size={18} style={{ color: 'var(--primary)' }} />
            Perbandingan Anggaran Bulanan
          </h3>

          <div style={{ flex: 1, width: '100%', minHeight: '260px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[{
                  name: 'Anggaran',
                  'Total Pengeluaran': kpis.totalExpense,
                  'Batas Anggaran': budgetLimit
                }]}
                margin={{ top: 20, right: 10, left: -10, bottom: 0 }}
                barSize={50}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                <YAxis 
                  stroke="var(--text-muted)" 
                  fontSize={11} 
                  tickLine={false} 
                  tickFormatter={formatChartYAxis}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="rect" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="Total Pengeluaran" fill="var(--danger)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Batas Anggaran" fill="var(--bg-tertiary)" stroke="var(--border-color)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

    </div>
  );
};
