import React, { useState, useEffect, useCallback } from 'react';
import { useSupabase } from '../../hooks/useSupabase';
import { Database } from '../../types/database.types';
import { formatRupiah, formatDate } from '../../utils/formatters';
import { 
  Plus, Edit2, Trash2, Calendar, FileText, DollarSign, Tag, 
  Search, SlidersHorizontal, Check, AlertCircle, X, ChevronDown
} from 'lucide-react';

type Transaction = Database['public']['Tables']['transactions']['Row'] & {
  categories: {
    id: string;
    name: string;
    type: 'INCOME' | 'EXPENSE';
  } | null;
};
type Category = Database['public']['Tables']['categories']['Row'];

export const TransactionManager: React.FC = () => {
  const { supabase, tenantId } = useSupabase();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  
  // States untuk Formulir (Tambah & Ubah)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().substring(0, 10));
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  
  // Filter & Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL');
  const [filterCategory, setFilterCategory] = useState('ALL');

  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Ambil daftar kategori milik tenant
  const fetchCategories = useCallback(async () => {
    if (!tenantId) return;
    try {
      const { data, error: catErr } = await supabase
        .from('categories')
        .select('*')
        .order('name', { ascending: true });
      if (catErr) throw catErr;
      setCategories(data || []);
      if (data && data.length > 0) {
        setCategoryId(data[0].id); // Set default category in form
      }
    } catch (err) {
      console.error('Gagal memuat kategori:', err);
    }
  }, [supabase, tenantId]);

  // Ambil daftar transaksi milik tenant
  const fetchTransactions = useCallback(async () => {
    if (!tenantId) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error: txErr } = await supabase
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
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false });

      if (txErr) throw txErr;
      setTransactions((data as any) || []);
    } catch (err: any) {
      console.error('Gagal mengambil transaksi:', err);
      setError(err.message || 'Gagal memuat daftar transaksi keuangan.');
    } finally {
      setLoading(false);
    }
  }, [supabase, tenantId]);

  useEffect(() => {
    fetchCategories();
    fetchTransactions();
  }, [fetchCategories, fetchTransactions]);

  // Tambah / Ubah transaksi
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Jumlah nominal transaksi harus lebih besar dari 0.');
      return;
    }
    if (!categoryId) {
      setError('Silakan pilih kategori terlebih dahulu.');
      return;
    }
    if (!tenantId) return;

    setActionLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const payload = {
        user_id: tenantId,
        category_id: categoryId,
        amount: parsedAmount,
        transaction_date: new Date(date).toISOString(),
        description: description.trim() || null,
      };

      if (editingId) {
        // Ubah Transaksi
        const { error: updateErr } = await supabase
          .from('transactions')
          .update(payload)
          .eq('id', editingId);

        if (updateErr) throw updateErr;
        setSuccess('Transaksi berhasil diperbarui!');
        setEditingId(null);
      } else {
        // Tambah Transaksi
        const { error: insertErr } = await supabase
          .from('transactions')
          .insert(payload);

        if (insertErr) throw insertErr;
        setSuccess('Transaksi baru berhasil dicatat!');
      }

      // Reset form
      setAmount('');
      setDescription('');
      setDate(new Date().toISOString().substring(0, 10));
      if (categories.length > 0) setCategoryId(categories[0].id);

      fetchTransactions();
    } catch (err: any) {
      console.error('Eror transaksi:', err);
      setError(err.message || 'Gagal menyimpan transaksi.');
    } finally {
      setActionLoading(false);
    }
  };

  // Mulai mode edit transaksi
  const startEdit = (tx: Transaction) => {
    setEditingId(tx.id);
    setAmount(tx.amount.toString());
    setDate(new Date(tx.transaction_date).toISOString().substring(0, 10));
    setDescription(tx.description || '');
    setCategoryId(tx.category_id);
    setError(null);
    setSuccess(null);
  };

  // Batalkan edit transaksi
  const cancelEdit = () => {
    setEditingId(null);
    setAmount('');
    setDescription('');
    setDate(new Date().toISOString().substring(0, 10));
    if (categories.length > 0) setCategoryId(categories[0].id);
    setError(null);
  };

  // Hapus transaksi
  const handleDelete = async (id: string) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus catatan transaksi ini?')) return;

    setError(null);
    setSuccess(null);

    try {
      const { error: deleteErr } = await supabase
        .from('transactions')
        .delete()
        .eq('id', id);

      if (deleteErr) throw deleteErr;
      setSuccess('Transaksi berhasil dihapus.');
      fetchTransactions();
    } catch (err: any) {
      console.error('Gagal menghapus transaksi:', err);
      setError(err.message || 'Gagal menghapus transaksi.');
    }
  };

  // Filter & Search Logic
  const filteredTransactions = transactions.filter(tx => {
    const matchesSearch = tx.description?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          tx.categories?.name.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesType = filterType === 'ALL' || tx.categories?.type === filterType;
    
    const matchesCategory = filterCategory === 'ALL' || tx.category_id === filterCategory;

    return matchesSearch && matchesType && matchesCategory;
  });

  return (
    <div className="animate-fade-in" style={{ padding: '2rem 0' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.8rem', fontFamily: 'var(--font-display)', marginBottom: '0.25rem' }}>Pencatatan Transaksi Keuangan</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Catat pemasukan dan pengeluaran secara teratur. Seluruh data transaksi diisolasi ketat menggunakan Supabase RLS.
        </p>
      </div>

      {error && (
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '0.75rem', 
          backgroundColor: 'var(--danger-glow)', 
          border: '1px solid rgba(244, 63, 94, 0.2)', 
          padding: '1rem', 
          borderRadius: '8px', 
          color: 'var(--danger)', 
          fontSize: '0.9rem', 
          marginBottom: '1.5rem' 
        }}>
          <AlertCircle size={20} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '0.75rem', 
          backgroundColor: 'var(--success-glow)', 
          border: '1px solid rgba(16, 185, 129, 0.2)', 
          padding: '1rem', 
          borderRadius: '8px', 
          color: 'var(--success)', 
          fontSize: '0.9rem', 
          marginBottom: '1.5rem' 
        }}>
          <Check size={20} style={{ flexShrink: 0 }} />
          <span>{success}</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: '2rem', alignItems: 'start' }}>
        
        {/* Form Transaksi */}
        <div className="glass-card">
          <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontFamily: 'var(--font-display)' }}>
            <SlidersHorizontal size={20} style={{ color: 'var(--primary)' }} />
            {editingId ? 'Edit Catatan Transaksi' : 'Catat Transaksi Baru'}
          </h3>

          {categories.length === 0 ? (
            <div style={{ 
              backgroundColor: 'var(--warning-glow)', 
              border: '1px solid rgba(245, 158, 11, 0.2)', 
              padding: '1rem', 
              borderRadius: '8px', 
              color: 'var(--warning)', 
              fontSize: '0.85rem' 
            }}>
              ⚠️ Anda harus membuat minimal satu kategori di tab <strong>Kategori</strong> sebelum mencatat transaksi.
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="tx-amount">Nominal Jumlah (Rupiah)</label>
                <div style={{ position: 'relative' }}>
                  <DollarSign size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    id="tx-amount"
                    type="number"
                    className="form-control"
                    placeholder="Contoh: 500000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    style={{ paddingLeft: '2.5rem' }}
                    required
                    disabled={actionLoading}
                    min="1"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="tx-category">Kategori Transaksi</label>
                <div style={{ position: 'relative' }}>
                  <Tag size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', zIndex: 1 }} />
                  <select
                    id="tx-category"
                    className="form-control"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    style={{ paddingLeft: '2.5rem', appearance: 'none', cursor: 'pointer' }}
                    required
                    disabled={actionLoading}
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.type === 'INCOME' ? '🟢' : '🔴'} {cat.name} ({cat.type === 'INCOME' ? 'Pemasukan' : 'Pengeluaran'})
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="tx-date">Tanggal Transaksi</label>
                <div style={{ position: 'relative' }}>
                  <Calendar size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    id="tx-date"
                    type="date"
                    className="form-control"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    style={{ paddingLeft: '2.5rem' }}
                    required
                    disabled={actionLoading}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '2rem' }}>
                <label htmlFor="tx-description">Deskripsi / Keterangan</label>
                <div style={{ position: 'relative' }}>
                  <FileText size={18} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
                  <textarea
                    id="tx-description"
                    className="form-control"
                    placeholder="Contoh: Makan siang nasi padang, Gaji paruh waktu"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    style={{ paddingLeft: '2.5rem', minHeight: '80px', resize: 'vertical' }}
                    disabled={actionLoading}
                    maxLength={200}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                {editingId && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ flex: 1 }}
                    onClick={cancelEdit}
                    disabled={actionLoading}
                  >
                    <X size={18} />
                    <span>Batal</span>
                  </button>
                )}
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ flex: 2, justifyContent: 'center' }}
                  disabled={actionLoading || !amount || !categoryId}
                >
                  {actionLoading ? (
                    <div className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px' }}></div>
                  ) : (
                    <>
                      {editingId ? <Check size={18} /> : <Plus size={18} />}
                      <span>{editingId ? 'Simpan Perubahan' : 'Catat Transaksi'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Tabel List Transaksi */}
        <div className="glass-card" style={{ display: 'grid', gap: '1.25rem' }}>
          
          {/* Header & Filter */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <h3 style={{ fontSize: '1.25rem', fontFamily: 'var(--font-display)' }}>Daftar Transaksi</h3>
            
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {/* Type Filter Buttons */}
              <button 
                onClick={() => setFilterType('ALL')}
                style={{
                  fontSize: '0.75rem',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: filterType === 'ALL' ? 'var(--primary)' : 'var(--bg-secondary)',
                  color: '#ffffff',
                  cursor: 'pointer'
                }}
              >
                Semua
              </button>
              <button 
                onClick={() => setFilterType('INCOME')}
                style={{
                  fontSize: '0.75rem',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: filterType === 'INCOME' ? 'var(--success)' : 'var(--bg-secondary)',
                  color: '#ffffff',
                  cursor: 'pointer'
                }}
              >
                Pemasukan
              </button>
              <button 
                onClick={() => setFilterType('EXPENSE')}
                style={{
                  fontSize: '0.75rem',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: filterType === 'EXPENSE' ? 'var(--danger)' : 'var(--bg-secondary)',
                  color: '#ffffff',
                  cursor: 'pointer'
                }}
              >
                Pengeluaran
              </button>
            </div>
          </div>

          {/* Search Bar & Category Filter Select */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr', gap: '0.75rem' }}>
            <div style={{ position: 'relative' }}>
              <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Cari deskripsi atau kategori..."
                className="form-control"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ padding: '0.5rem 1rem 0.5rem 2.25rem', fontSize: '0.85rem' }}
              />
            </div>

            <div style={{ position: 'relative' }}>
              <select
                className="form-control"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                style={{ padding: '0.5rem 2rem 0.5rem 1rem', fontSize: '0.85rem', appearance: 'none', cursor: 'pointer' }}
              >
                <option value="ALL">Semua Kategori</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <ChevronDown size={14} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
            </div>
          </div>

          {/* Table Container */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '0.75rem' }}>Tanggal</th>
                  <th style={{ padding: '0.75rem' }}>Kategori</th>
                  <th style={{ padding: '0.75rem' }}>Deskripsi</th>
                  <th style={{ padding: '0.75rem', textAlign: 'right' }}>Jumlah</th>
                  <th style={{ padding: '0.75rem', textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loading && transactions.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '3rem' }}>
                      <div className="spinner" style={{ margin: '0 auto' }}></div>
                      <span style={{ color: 'var(--text-secondary)', display: 'block', marginTop: '0.5rem' }}>Memuat transaksi...</span>
                    </td>
                  </tr>
                ) : filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                      Tidak ada catatan transaksi ditemukan.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => {
                    const isIncome = tx.categories?.type === 'INCOME';
                    return (
                      <tr key={tx.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', transition: 'background var(--transition-fast)' }}>
                        <td style={{ padding: '0.75rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                          {formatDate(tx.transaction_date)}
                        </td>
                        <td style={{ padding: '0.75rem' }}>
                          <span style={{ 
                            padding: '2px 8px', 
                            borderRadius: '4px', 
                            fontSize: '0.75rem', 
                            backgroundColor: isIncome ? 'var(--success-glow)' : 'var(--danger-glow)',
                            color: isIncome ? 'var(--success)' : 'var(--danger)',
                            fontWeight: 600
                          }}>
                            {tx.categories?.name || 'Tanpa Kategori'}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem', color: 'var(--text-primary)', wordBreak: 'break-word' }}>
                          {tx.description || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Tidak ada keterangan</span>}
                        </td>
                        <td style={{ 
                          padding: '0.75rem', 
                          textAlign: 'right', 
                          fontWeight: 600, 
                          color: isIncome ? 'var(--success)' : 'var(--danger)',
                          whiteSpace: 'nowrap'
                        }}>
                          {isIncome ? '+' : '-'} {formatRupiah(Number(tx.amount))}
                        </td>
                        <td style={{ padding: '0.75rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'center' }}>
                            <button
                              onClick={() => startEdit(tx)}
                              style={{ 
                                background: 'none', 
                                border: 'none', 
                                color: 'var(--text-muted)', 
                                cursor: 'pointer',
                                padding: '6px',
                                borderRadius: '4px'
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary)'}
                              onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                              title="Edit Transaksi"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => handleDelete(tx.id)}
                              style={{ 
                                background: 'none', 
                                border: 'none', 
                                color: 'var(--text-muted)', 
                                cursor: 'pointer',
                                padding: '6px',
                                borderRadius: '4px'
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.color = 'var(--danger)'}
                              onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                              title="Hapus Transaksi"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Aggregasi Ringkas Filter */}
          {filteredTransactions.length > 0 && (
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              backgroundColor: 'rgba(255,255,255,0.01)', 
              padding: '0.75rem 1rem', 
              borderRadius: '8px', 
              border: '1px solid var(--border-color)',
              fontSize: '0.8rem',
              color: 'var(--text-secondary)'
            }}>
              <span>Menampilkan {filteredTransactions.length} dari {transactions.length} transaksi</span>
              <span>
                Total Terfilter:{' '}
                <strong style={{ color: 'var(--text-primary)' }}>
                  {formatRupiah(filteredTransactions.reduce((acc, tx) => {
                    const factor = tx.categories?.type === 'INCOME' ? 1 : -1;
                    return acc + (Number(tx.amount) * factor);
                  }, 0))}
                </strong>
              </span>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
