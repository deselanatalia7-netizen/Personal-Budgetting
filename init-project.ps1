# Skrip Inisialisasi Proyek: Amana Budget Multi-Tenant SaaS
# Jalankan skrip ini untuk menginstal dependensi dan memverifikasi lingkungan pengembangan.

$ErrorActionPreference = "Stop"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "    Amana Budget - Inisialisasi Proyek Multi-Tenant SaaS   " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Memeriksa Instalasi Node.js & NPM
Write-Host "[1/3] Memeriksa instalasi Node.js dan NPM..." -ForegroundColor Yellow
try {
    $nodeVersion = node -v
    $npmVersion = npm -v
    Write-Host "✔ Node.js terdeteksi: $nodeVersion" -ForegroundColor Green
    Write-Host "✔ NPM terdeteksi: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Error: Node.js atau NPM tidak ditemukan di lingkungan PATH sistem Anda." -ForegroundColor Red
    Write-Host "   Aplikasi ini memerlukan Node.js versi 18 ke atas." -ForegroundColor Yellow
    Write-Host "   Silakan unduh dan instal Node.js terlebih dahulu dari: https://nodejs.org/" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "   Catatan: Struktur folder proyek dan berkas awal sudah berhasil dibuat oleh Antigravity." -ForegroundColor Cyan
    Exit 1
}

# 2. Menginstal Dependensi NPM
Write-Host ""
Write-Host "[2/3] Menginstal dependensi proyek..." -ForegroundColor Yellow
try {
    npm install
    Write-Host "✔ Semua dependensi berhasil diinstal!" -ForegroundColor Green
} catch {
    Write-Host "❌ Gagal menginstal dependensi menggunakan 'npm install'." -ForegroundColor Red
    Write-Host "   Kemungkinan ada masalah jaringan atau masalah izin akses berkas." -ForegroundColor Yellow
    Exit 1
}

# 3. Panduan Langkah Berikutnya
Write-Host ""
Write-Host "[3/3] Menyiapkan lingkungan pengembangan..." -ForegroundColor Yellow
if (-not (Test-Path ".env.local")) {
    Copy-Item ".env.example" ".env.local"
    Write-Host "✔ Membuat file konfigurasi .env.local baru dari template .env.example." -ForegroundColor Green
} else {
    Write-Host "✔ File .env.local sudah tersedia." -ForegroundColor Green
}

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Green
Write-Host " 🎉 Proyek Berhasil Diinisialisasi!                        " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host ""
Write-Host "Langkah-langkah untuk menjalankan aplikasi:" -ForegroundColor Cyan
Write-Host "1. Konfigurasi kredensial Supabase Anda di file '.env.local':" -ForegroundColor White
Write-Host "   - VITE_SUPABASE_URL=https://[ref-proyek-anda].supabase.co" -ForegroundColor Gray
Write-Host "   - VITE_SUPABASE_ANON_KEY=[anon-key-anda]" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Jalankan server pengembangan lokal:" -ForegroundColor White
Write-Host "   npm run dev" -ForegroundColor Yellow
Write-Host ""
Write-Host "3. Akses aplikasi melalui browser di: http://localhost:3000" -ForegroundColor White
Write-Host ""
Write-Host "Terima kasih! Selamat coding. - Senior Cloud Engineer" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Green
