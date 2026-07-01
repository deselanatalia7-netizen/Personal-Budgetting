-- ====================================================================
-- SKEMA DATABASE: SaaS Personal Budgeting Multi-Tenant MVP
-- Jalankan skrip ini di SQL Editor Supabase Anda
-- ====================================================================

-- 1. Buat Tabel Profiles (terkait auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id uuid REFERENCES auth.users ON DELETE CASCADE NOT NULL PRIMARY KEY,
    email text NOT NULL UNIQUE,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

-- 2. Buat Tabel Categories (Kategori Finansial)
CREATE TABLE IF NOT EXISTS public.categories (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    type text NOT NULL CHECK (type IN ('INCOME', 'EXPENSE')),
    name text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    UNIQUE (user_id, name, type) -- Mencegah kategori duplikat untuk tenant yang sama
);

-- 3. Buat Tabel Transactions (Pemasukan/Pengeluaran)
CREATE TABLE IF NOT EXISTS public.transactions (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    category_id uuid REFERENCES public.categories(id) ON DELETE RESTRICT NOT NULL,
    amount numeric(15,2) NOT NULL CHECK (amount > 0),
    transaction_date timestamp with time zone NOT NULL,
    description text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

-- 4. Trigger Otomatis: Sinkronisasi auth.users ke public.profiles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
    INSERT INTO public.profiles (id, email)
    VALUES (new.id, new.email)
    ON CONFLICT (id) DO UPDATE 
    SET email = excluded.email;
    
    -- Sisipkan kategori bawaan (default categories) untuk user baru
    INSERT INTO public.categories (user_id, type, name) VALUES
    (new.id, 'INCOME', 'Gaji Utama'),
    (new.id, 'INCOME', 'Investasi'),
    (new.id, 'EXPENSE', 'Makanan & Minuman'),
    (new.id, 'EXPENSE', 'Kopi & Hiburan'),
    (new.id, 'EXPENSE', 'Transportasi'),
    (new.id, 'EXPENSE', 'Tagihan & Utilitas')
    ON CONFLICT (user_id, name, type) DO NOTHING;
    
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Buat atau ganti trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 5. Aktifkan Row Level Security (RLS) untuk semua tabel
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- 6. Kebijakan Keamanan (Security Policies) untuk Profiles
DROP POLICY IF EXISTS "Pengguna dapat melihat profil mereka sendiri" ON public.profiles;
CREATE POLICY "Pengguna dapat melihat profil mereka sendiri" 
ON public.profiles FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Pengguna dapat memperbarui profil mereka sendiri" ON public.profiles;
CREATE POLICY "Pengguna dapat memperbarui profil mereka sendiri" 
ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- 7. Kebijakan Keamanan (Security Policies) untuk Categories
DROP POLICY IF EXISTS "Tenant hanya bisa melihat kategorinya sendiri" ON public.categories;
CREATE POLICY "Tenant hanya bisa melihat kategorinya sendiri" 
ON public.categories FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Tenant hanya bisa membuat kategori miliknya" ON public.categories;
CREATE POLICY "Tenant hanya bisa membuat kategori miliknya" 
ON public.categories FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Tenant hanya bisa memperbarui kategorinya sendiri" ON public.categories;
CREATE POLICY "Tenant hanya bisa memperbarui kategorinya sendiri" 
ON public.categories FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Tenant hanya bisa menghapus kategorinya sendiri" ON public.categories;
CREATE POLICY "Tenant hanya bisa menghapus kategorinya sendiri" 
ON public.categories FOR DELETE USING (auth.uid() = user_id);

-- 8. Kebijakan Keamanan (Security Policies) untuk Transactions
DROP POLICY IF EXISTS "Tenant hanya bisa melihat transaksinya sendiri" ON public.transactions;
CREATE POLICY "Tenant hanya bisa melihat transaksinya sendiri" 
ON public.transactions FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Tenant hanya bisa memasukkan data miliknya" ON public.transactions;
CREATE POLICY "Tenant hanya bisa memasukkan data miliknya" 
ON public.transactions FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Tenant hanya bisa mengubah transaksinya sendiri" ON public.transactions;
CREATE POLICY "Tenant hanya bisa mengubah transaksinya sendiri" 
ON public.transactions FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Tenant hanya bisa menghapus transaksinya sendiri" ON public.transactions;
CREATE POLICY "Tenant hanya bisa menghapus transaksinya sendiri" 
ON public.transactions FOR DELETE USING (auth.uid() = user_id);
