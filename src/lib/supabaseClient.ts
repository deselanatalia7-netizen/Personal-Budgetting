import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  // Selama inisialisasi awal, berikan log peringatan yang informatif alih-alih melempar error keras,
  // sehingga aplikasi tetap dapat dirender meskipun kredensial belum diisi.
  console.warn(
    'Peringatan: VITE_SUPABASE_URL atau VITE_SUPABASE_ANON_KEY belum dikonfigurasi di file .env.local Anda. Koneksi Supabase akan gagal.'
  );
}

// Inisialisasi client
export const supabase = createClient(
  supabaseUrl || 'https://placeholder-project.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key'
);
