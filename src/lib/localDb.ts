import { Database } from '../types/database.types';

type Category = Database['public']['Tables']['categories']['Row'];
type Transaction = Database['public']['Tables']['transactions']['Row'];

const STORAGE_KEYS = {
  CATEGORIES: 'amana_budget_categories',
  TRANSACTIONS: 'amana_budget_transactions',
};

const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-1', user_id: 'guest-tenant-id', name: 'Gaji Utama', type: 'INCOME', created_at: new Date().toISOString() },
  { id: 'cat-2', user_id: 'guest-tenant-id', name: 'Investasi', type: 'INCOME', created_at: new Date().toISOString() },
  { id: 'cat-3', user_id: 'guest-tenant-id', name: 'Makanan & Minuman', type: 'EXPENSE', created_at: new Date().toISOString() },
  { id: 'cat-4', user_id: 'guest-tenant-id', name: 'Kopi & Hiburan', type: 'EXPENSE', created_at: new Date().toISOString() },
  { id: 'cat-5', user_id: 'guest-tenant-id', name: 'Transportasi', type: 'EXPENSE', created_at: new Date().toISOString() },
  { id: 'cat-6', user_id: 'guest-tenant-id', name: 'Tagihan & Utilitas', type: 'EXPENSE', created_at: new Date().toISOString() },
];

const DEFAULT_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    user_id: 'guest-tenant-id',
    category_id: 'cat-1',
    amount: 8500000,
    transaction_date: new Date(new Date().setDate(new Date().getDate() - 15)).toISOString().split('T')[0],
    description: 'Gaji Bulanan Utama',
    created_at: new Date().toISOString(),
  },
  {
    id: 'tx-2',
    user_id: 'guest-tenant-id',
    category_id: 'cat-2',
    amount: 1500000,
    transaction_date: new Date(new Date().setDate(new Date().getDate() - 12)).toISOString().split('T')[0],
    description: 'Hasil Dividen Saham',
    created_at: new Date().toISOString(),
  },
  {
    id: 'tx-3',
    user_id: 'guest-tenant-id',
    category_id: 'cat-3',
    amount: 250000,
    transaction_date: new Date(new Date().setDate(new Date().getDate() - 10)).toISOString().split('T')[0],
    description: 'Belanja Bulanan Carrefour',
    created_at: new Date().toISOString(),
  },
  {
    id: 'tx-4',
    user_id: 'guest-tenant-id',
    category_id: 'cat-4',
    amount: 45000,
    transaction_date: new Date(new Date().setDate(new Date().getDate() - 8)).toISOString().split('T')[0],
    description: 'Kopi Susu Senja',
    created_at: new Date().toISOString(),
  },
  {
    id: 'tx-5',
    user_id: 'guest-tenant-id',
    category_id: 'cat-5',
    amount: 120000,
    transaction_date: new Date(new Date().setDate(new Date().getDate() - 5)).toISOString().split('T')[0],
    description: 'Isi Saldo e-Toll',
    created_at: new Date().toISOString(),
  },
  {
    id: 'tx-6',
    user_id: 'guest-tenant-id',
    category_id: 'cat-6',
    amount: 850000,
    transaction_date: new Date(new Date().setDate(new Date().getDate() - 2)).toISOString().split('T')[0],
    description: 'Listrik & Wifi Indihome',
    created_at: new Date().toISOString(),
  },
  {
    id: 'tx-7',
    user_id: 'guest-tenant-id',
    category_id: 'cat-3',
    amount: 75000,
    transaction_date: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString().split('T')[0],
    description: 'Makan Siang Sederhana',
    created_at: new Date().toISOString(),
  }
];

// Helper to generate a random UUID
const generateId = () => {
  return 'local_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

export const localDb = {
  getCategories(): Category[] {
    const data = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    if (!data) {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
      return DEFAULT_CATEGORIES;
    }
    return JSON.parse(data);
  },

  saveCategories(categories: Category[]): void {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
  },

  addCategory(name: string, type: 'INCOME' | 'EXPENSE', userId: string): Category {
    const categories = this.getCategories();
    
    // Check duplication
    const exists = categories.some(
      c => c.name.toLowerCase() === name.toLowerCase() && c.type === type && c.user_id === userId
    );
    if (exists) {
      throw { code: '23505', message: `Kategori '${name}' untuk tipe ${type === 'INCOME' ? 'Pemasukan' : 'Pengeluaran'} sudah ada.` };
    }

    const newCat: Category = {
      id: generateId(),
      user_id: userId,
      name,
      type,
      created_at: new Date().toISOString(),
    };

    categories.push(newCat);
    this.saveCategories(categories);
    return newCat;
  },

  deleteCategory(id: string): void {
    const transactions = this.getTransactions();
    const isUsed = transactions.some(t => t.category_id === id);
    if (isUsed) {
      throw { code: '23503', message: 'Kategori tidak bisa dihapus karena masih digunakan oleh beberapa transaksi finansial.' };
    }

    const categories = this.getCategories();
    const filtered = categories.filter(c => c.id !== id);
    this.saveCategories(filtered);
  },

  getTransactions(): Transaction[] {
    const data = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    if (!data) {
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(DEFAULT_TRANSACTIONS));
      return DEFAULT_TRANSACTIONS;
    }
    return JSON.parse(data);
  },

  saveTransactions(transactions: Transaction[]): void {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  },

  addTransaction(payload: Omit<Transaction, 'id' | 'created_at'>): Transaction {
    const transactions = this.getTransactions();
    const newTx: Transaction = {
      ...payload,
      id: generateId(),
      created_at: new Date().toISOString(),
    };
    transactions.push(newTx);
    this.saveTransactions(transactions);
    return newTx;
  },

  updateTransaction(id: string, payload: Partial<Omit<Transaction, 'id' | 'created_at'>>): Transaction {
    const transactions = this.getTransactions();
    const index = transactions.findIndex(t => t.id === id);
    if (index === -1) {
      throw new Error('Transaksi tidak ditemukan.');
    }
    const updatedTx = {
      ...transactions[index],
      ...payload,
    };
    transactions[index] = updatedTx;
    this.saveTransactions(transactions);
    return updatedTx;
  },

  deleteTransaction(id: string): void {
    const transactions = this.getTransactions();
    const filtered = transactions.filter(t => t.id !== id);
    this.saveTransactions(filtered);
  },
  
  resetDatabase(): void {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(DEFAULT_TRANSACTIONS));
  }
};
