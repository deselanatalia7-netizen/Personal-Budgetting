import React, { useState, useEffect, useCallback } from 'react';
import { useSupabase } from '../../hooks/useSupabase';
import { Database } from '../../types/database.types';
import { Plus, Trash2, FolderPlus, Info, Check, AlertCircle } from 'lucide-react';

type Category = Database['public']['Tables']['categories']['Row'];

export const CategoryManager: React.FC = () => {
  const { supabase, tenantId } = useSupabase();
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [type, setType] = useState<'INCOME' | 'EXPENSE'>('EXPENSE');
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Ambil daftar kategori milik tenant
  const fetchCategories = useCallback(async () => {
    if (!tenantId) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchErr } = await supabase
        .from('categories')
        .select('*')
        .order('type', { ascending: false })
        .order('name', { ascending: true });

      if (fetchErr) throw fetchErr;
      setCategories(data || []);
    } catch (err: any) {
      console.error('Gagal mengambil kategori:', err);
      setError(err.message || 'Gagal memuat daftar kategori.');
    } finally {
      setLoading(false);
    }
  }, [supabase, tenantId]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // Tambah kategori baru
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !tenantId) return;

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const { error: insertErr } = await supabase
        .from('categories')
        .insert({
          name: name.trim(),
          type,
          user_id: tenantId,
        })
        .select();

      if (insertErr) {
        if (insertErr.code === '23505') {
          throw new Error(`Kategori '${name.trim()}' untuk tipe ${type === 'INCOME' ? 'Pemasukan' : 'Pengeluaran'} sudah ada.`);
        }
        throw insertErr;
      }

      setSuccess(`Kategori '${name.trim()}' berhasil ditambahkan!`);
      setName('');
      fetchCategories();
    } catch (err: any) {
      console.error('Gagal menambah kategori:', err);
      setError(err.message || 'Gagal menambahkan kategori.');
    } finally {
      setLoading(false);
    }
  };

  // Hapus kategori
  const handleDeleteCategory = async (id: string, catName: string) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus kategori "${catName}"?`)) return;

    setActionLoading(id);
    setError(null);
    setSuccess(null);

    try {
      const { error: deleteErr } = await supabase
        .from('categories')
        .delete()
        .eq('id', id);

      if (deleteErr) {
        if (deleteErr.code === '23503') {
          throw new Error(`Kategori "${catName}" tidak bisa dihapus karena masih digunakan oleh beberapa transaksi finansial.`);
        }
        throw deleteErr;
      }

      setSuccess(`Kategori "${catName}" berhasil dihapus.`);
      fetchCategories();
    } catch (err: any) {
      console.error('Gagal menghapus kategori:', err);
      setError(err.message || 'Gagal menghapus kategori.');
    } finally {
      setActionLoading(null);
    }
  };

  // Filter kategori berdasarkan tipe untuk visualisasi di UI
  const incomeCategories = categories.filter(c => c.type === 'INCOME');
  const expenseCategories = categories.filter(c => c.type === 'EXPENSE');

  return (
    <div className="animate-fade-in" style={{ padding: '2rem 0' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.8rem', fontFamily: 'var(--font-display)', marginBottom: '0.25rem' }}>Manajemen Kategori Kustom</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Kelola kategori transaksi finansial Anda secara eksklusif. Data kategori diisolasi penuh antar-tenant.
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
        
        {/* Formulir Tambah Kategori */}
        <div className="glass-card">
          <h3 style={{ fontSize: '1.25rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontFamily: 'var(--font-display)' }}>
            <FolderPlus size={20} style={{ color: 'var(--primary)' }} />
            Buat Kategori Kustom
          </h3>

          <form onSubmit={handleAddCategory}>
            <div className="form-group">
              <label htmlFor="category-name">Nama Kategori</label>
              <input
                id="category-name"
                type="text"
                className="form-control"
                placeholder="Contoh: Belanja Bulanan, Investasi Emas"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={50}
                required
                disabled={loading}
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label>Jenis Arus Kas</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setType('EXPENSE')}
                  className={`btn ${type === 'EXPENSE' ? 'btn-danger' : 'btn-secondary'}`}
                  style={{ padding: '0.6rem 1rem', fontSize: '0.85rem' }}
                  disabled={loading}
                >
                  Pengeluaran (Expense)
                </button>
                <button
                  type="button"
                  onClick={() => setType('INCOME')}
                  className={`btn ${type === 'INCOME' ? 'btn-success' : 'btn-secondary'}`}
                  style={{ padding: '0.6rem 1rem', fontSize: '0.85rem' }}
                  disabled={loading}
                >
                  Pemasukan (Income)
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center', padding: '0.75rem' }}
              disabled={loading || !name.trim()}
            >
              {loading && !actionLoading ? (
                <>
                  <div className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px' }}></div>
                  <span>Menambahkan...</span>
                </>
              ) : (
                <>
                  <Plus size={18} />
                  <span>Tambahkan Kategori</span>
                </>
              )}
            </button>
          </form>

          <div style={{ 
            marginTop: '1.5rem', 
            display: 'flex', 
            gap: '0.5rem', 
            fontSize: '0.75rem', 
            color: 'var(--text-muted)', 
            backgroundColor: 'rgba(255, 255, 255, 0.01)', 
            padding: '0.75rem', 
            borderRadius: '6px',
            border: '1px solid var(--border-color)'
          }}>
            <Info size={16} style={{ flexShrink: 0, color: 'var(--primary)' }} />
            <span>Kategori baru akan terdaftar secara permanen pada workspace unik tenant Anda.</span>
          </div>
        </div>

        {/* Daftar Kategori Aktif */}
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          
          {/* Daftar Kategori Pengeluaran */}
          <div className="glass-card">
            <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--danger)', fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Kategori Pengeluaran (Expense)</span>
              <span style={{ fontSize: '0.8rem', backgroundColor: 'var(--danger-glow)', color: 'var(--danger)', padding: '2px 8px', borderRadius: '12px' }}>
                {expenseCategories.length} Kategori
              </span>
            </h3>

            {loading && categories.length === 0 ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
                <div className="spinner"></div>
              </div>
            ) : expenseCategories.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '2rem 0' }}>
                Belum ada kategori pengeluaran.
              </p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.75rem' }}>
                {expenseCategories.map((cat) => (
                  <div 
                    key={cat.id} 
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between', 
                      backgroundColor: 'rgba(244, 63, 94, 0.03)', 
                      border: '1px solid rgba(244, 63, 94, 0.1)', 
                      padding: '0.75rem 1rem', 
                      borderRadius: '8px',
                      transition: 'border-color var(--transition-fast)'
                    }}
                  >
                    <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-primary)' }}>{cat.name}</span>
                    <button
                      onClick={() => handleDeleteCategory(cat.id, cat.name)}
                      style={{ 
                        background: 'none', 
                        border: 'none', 
                        color: 'var(--text-muted)', 
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '4px',
                        borderRadius: '4px',
                        transition: 'all var(--transition-fast)'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.color = 'var(--danger)'}
                      onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                      disabled={actionLoading !== null}
                    >
                      {actionLoading === cat.id ? (
                        <div className="spinner" style={{ width: '12px', height: '12px', borderWidth: '2px' }}></div>
                      ) : (
                        <Trash2 size={15} />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Daftar Kategori Pemasukan */}
          <div className="glass-card">
            <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--success)', fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Kategori Pemasukan (Income)</span>
              <span style={{ fontSize: '0.8rem', backgroundColor: 'var(--success-glow)', color: 'var(--success)', padding: '2px 8px', borderRadius: '12px' }}>
                {incomeCategories.length} Kategori
              </span>
            </h3>

            {loading && categories.length === 0 ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
                <div className="spinner"></div>
              </div>
            ) : incomeCategories.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '2rem 0' }}>
                Belum ada kategori pemasukan.
              </p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.75rem' }}>
                {incomeCategories.map((cat) => (
                  <div 
                    key={cat.id} 
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between', 
                      backgroundColor: 'rgba(16, 185, 129, 0.03)', 
                      border: '1px solid rgba(16, 185, 129, 0.1)', 
                      padding: '0.75rem 1rem', 
                      borderRadius: '8px',
                      transition: 'border-color var(--transition-fast)'
                    }}
                  >
                    <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-primary)' }}>{cat.name}</span>
                    <button
                      onClick={() => handleDeleteCategory(cat.id, cat.name)}
                      style={{ 
                        background: 'none', 
                        border: 'none', 
                        color: 'var(--text-muted)', 
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '4px',
                        borderRadius: '4px',
                        transition: 'all var(--transition-fast)'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.color = 'var(--danger)'}
                      onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                      disabled={actionLoading !== null}
                    >
                      {actionLoading === cat.id ? (
                        <div className="spinner" style={{ width: '12px', height: '12px', borderWidth: '2px' }}></div>
                      ) : (
                        <Trash2 size={15} />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};
