/**
 * Memvalidasi apakah alamat email valid secara format.
 * 
 * @param email - Alamat email yang diuji
 * @returns True jika email valid
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Memvalidasi panjang sandi (minimal 6 karakter untuk Supabase Auth).
 * 
 * @param password - Kata sandi
 * @returns True jika valid
 */
export const isValidPassword = (password: string): boolean => {
  return password.length >= 6;
};

/**
 * Memvalidasi apakah nominal input transaksi valid (angka positif).
 * 
 * @param amount - Nominal
 * @returns True jika valid
 */
export const isValidAmount = (amount: number): boolean => {
  return !isNaN(amount) && amount > 0;
};
