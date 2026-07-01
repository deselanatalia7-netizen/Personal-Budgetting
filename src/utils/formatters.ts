/**
 * Memformat angka menjadi format Rupiah (IDR).
 * 
 * @param amount - Angka yang akan diformat
 * @returns String terformat Rupiah
 */
export const formatRupiah = (amount: number): string => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
};

/**
 * Memformat tanggal ISO menjadi tanggal lokal Indonesia yang mudah dibaca.
 * Contoh: "2026-06-03" -> "3 Juni 2026"
 * 
 * @param dateStr - String tanggal ISO
 * @returns Tanggal lokal Indonesia
 */
export const formatDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
};

/**
 * Memformat persentase batas anggaran.
 * 
 * @param part - Bagian terpakai
 * @param total - Batas total anggaran
 * @returns Persentase terformat (0-100)
 */
export const calculatePercentage = (part: number, total: number): number => {
  if (!total || total <= 0) return 0;
  return Math.min(Math.round((part / total) * 100), 100);
};
