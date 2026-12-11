# Proyek StokKu

## Ringkasan dan tujuan

StokKu adalah prototipe SaaS inventaris UMKM untuk tugas akhir Komputasi Awan. Satu toko adalah satu tenant dengan owner, staf, kategori, produk, stok, dan konfigurasi tampilan sendiri.

Fokus penilaian yang disampaikan adalah **arsitektur dan multitenancy**; fitur bisnis cukup CRUD. Dokumen ini mencatat kondisi proyek, bukan menyatakan seluruh kebutuhan selesai.

Repository: <https://github.com/karolinajocelyn/stokku> | Branch utama: `master`

- Panduan menjalankan: [README.md](README.md).
- Desain/batas teknis: [ARCHITECTURE.md](ARCHITECTURE.md).
- Anggota: maksimum 5 sesuai tugas; nama/NIM dan pembagian aktual belum diisi.
- Provider, URL deployment, dan tenggat resmi belum dicatat; cocokkan dengan informasi kelas.

## Kebutuhan tugas

| Kebutuhan | Kondisi dan bukti akhir |
| --- | --- |
| SaaS sederhana dengan database | Kode PostgreSQL/Compose tersedia; perlu aplikasi berhasil didemokan |
| Berjalan di cloud | Target satu VM; perlu URL dan informasi deployment aktual |
| Arsitektur, fitur, penjelasan | Dokumentasi tersedia; diagram akhir harus sesuai deployment |
| Screenshot | Belum disertakan; ambil dari aplikasi yang benar-benar berjalan |
| Teknologi dan alasan | Ada di ARCHITECTURE.md; sesuaikan implementasi akhir |
| Multitenancy | JWT, filter, RLS inventaris, FK komposit, cache; perlu demo dua tenant dan hasil uji |

## Cakupan implementasi

| Area | Fitur tersedia di kode |
| --- | --- |
| Provisioning | Membuat toko dan owner dalam transaksi |
| Autentikasi | JWT satu jam, password bcrypt |
| Kategori/produk | CRUD, SKU per tenant, pencarian/pagination produk |
| Stok | Masuk/keluar, riwayat, penolakan saldo negatif |
| Dashboard | Ringkasan produk/kategori, nilai stok, transaksi hari ini, stok menipis |
| Staf | UI tambah/hapus; endpoint ubah user ada, UI edit staf belum ada |
| Konfigurasi | Nama, URL logo, warna per toko |
| Paket | Free 50 produk/3 user; Pro tanpa batas aplikasi; kuota paralel belum andal |
| Superadmin | Daftar tenant, paket, suspend/aktifkan |

Pembayaran, upload foto/object storage, reset password, satu akun di banyak toko, autoscaling, dan deployment multi-VM belum diimplementasikan.

## Known issues

Masalah review awal berikut **belum diperbaiki**. Penambahan dokumentasi dan publikasi Git tidak mengubah statusnya.

| ID | Prioritas | Masalah | Bukti/lokasi |
| --- | --- | --- | --- |
| K-01 | Tinggi | Token staf terhapus masih bisa membaca/menambah produk sampai kedaluwarsa | Direproduksi pada harness review; middleware kedua service belum mengecek pencabutan sesi/keberadaan user untuk setiap akses |
| K-02 | Tinggi | Tenant suspend kembali diterima jika key status Redis hilang | Direproduksi dengan Redis simulasi dikosongkan; middleware hanya menolak `suspended`, rehidrasi DB hanya saat startup auth-service |
| K-03 | Sedang | Tambah staf paralel melewati batas Free | Direproduksi mencapai 4 user; count-lalu-insert tanpa penguncian kuota atomik di `auth-service/src/routes/users.js` |
| K-04 | Sedang | Kuota produk berpola count-lalu-insert tanpa penguncian per tenant | Temuan kode `inventory-service/src/routes/products.js`; bypass produk belum diuji dengan transaksi paralel |
| K-05 | Sedang | Form stok hanya memuat 100 produk pertama | `frontend/src/pages/Stock.jsx` hanya mengambil `/products?limit=100` tanpa halaman lain |

### Keterbatasan lain

- RLS hanya pada tiga tabel inventaris; `auth_db` bergantung pada filter aplikasi/role.
- Kedua service memakai role database sama, tanpa pembatasan kuat antar-service.
- Password role aplikasi masih literal pada init SQL; jangan commit kredensial deployment asli.
- HTTPS bawaan, persistence Redis, migrasi otomatis, dan pencabutan JWT belum ada.
- Error Redis sesudah commit dapat terjadi meski database sudah berubah.
- Kode awal belum menyertakan `package-lock.json`; `npm install` pada Dockerfile bisa menghasilkan resolusi dependency berbeda antar-build.
- Menghapus produk ikut menghapus riwayat stok; riwayat belum menjadi audit permanen.
- Dua replika inventory berbagi VM/gateway/database/Redis; belum high availability seluruh sistem.

## Status pengujian

Review awal pada 28 November 2026 menggunakan salinan pengujian dan kode route asli. File implementasi hasil ekstraksi tetap identik dengan ZIP pada akhir review tersebut.

| Pemeriksaan | Hasil dan batas |
| --- | --- |
| Sintaks | 24 file backend/script lolos `node --check` |
| Build frontend | `npm run build` berhasil pada salinan pengujian |
| Script isolasi bawaan | 10 PASS, 0 FAIL pada harness PGlite + Redis simulasi |
| SQL RLS langsung | Tanpa tenant tidak melihat produk; A hanya melihat A; insert lintas tenant ditolak; konteks dibersihkan setelah transaksi |
| Uji tambahan | K-01, K-02, K-03 berhasil direproduksi |
| Docker, PostgreSQL 16, Redis asli, Nginx | Belum diuji; Docker tidak tersedia pada lingkungan review |
| Cloud, HTTPS, load balancing/failover aktual | Belum diverifikasi |

Harness sementara sudah dibersihkan dan tidak termasuk repository. Ini catatan review awal, bukan hasil CI atau bukti deployment lulus. Script isolasi yang lolos tidak membuktikan known issues sudah aman.

## Checklist sebelum pengumpulan

- [ ] Isi nama/NIM dan kontribusi anggota.
- [ ] Sepakati penanganan known issues, lalu uji ulang sesudah perbaikan.
- [ ] Jalankan stack Docker dari volume kosong pada lingkungan pengembangan.
- [ ] Periksa CRUD, stok, role, kuota, konfigurasi, dan suspend.
- [ ] Uji isolasi memakai PostgreSQL/Redis asli dan simpan hasilnya.
- [ ] Deploy cloud; catat provider, spesifikasi, URL, jaringan aktual.
- [ ] Uji dari perangkat lain dan dua profil browser untuk dua tenant.
- [ ] Ambil screenshot dan bukti query RLS dari versi yang berjalan.
- [ ] Sesuaikan diagram/fitur/teknologi dengan implementasi akhir.
- [ ] Periksa akses link aplikasi/repository untuk pengumpulan.
- [ ] Jika video diwajibkan pengumuman kelas, cek ketentuan dan siapkan demo.

## Skenario demo

1. Daftarkan Toko A dan B dengan owner masing-masing.
2. Buat SKU sama dengan isi berbeda; tunjukkan isolasi daftar produk.
3. Dengan token B, baca/ubah/hapus/stok produk A: harus ditolak tanpa membocorkan data A.
4. Kirim body `tenant_id` A dengan token B: produk harus tetap milik B.
5. Gunakan kategori A untuk produk B: relasi lintas tenant harus ditolak.
6. Tunjukkan SQL RLS tanpa filter tenant eksplisit sebagai `app_user`.
7. Tunjukkan branding berbeda dan otorisasi Owner/Staff/Superadmin.
8. Sesudah bug terkait ditangani, tunjukkan pencabutan akses staf, suspend sesudah pemulihan Redis, dan kuota paralel.
9. Jika mengklaim load balancing, tampilkan dua hostname dan hasil saat satu replika berhenti.

## Bahan laporan akhir

| Bagian | Isi |
| --- | --- |
| Identitas/pendahuluan | Anggota, masalah UMKM, tujuan, batasan |
| Aplikasi | Peran, fitur aktual, alur pengguna |
| Arsitektur | Diagram deployment, service, satu PostgreSQL dengan dua database logis |
| Multitenancy | Provisioning, JWT, filter, RLS, FK komposit, cache |
| Teknologi | Pilihan, alasan, trade-off |
| Implementasi | Screenshot UI dan cloud dengan caption |
| Pengujian | Skenario, hasil aktual, penolakan lintas tenant, batas pengujian |
| Kesimpulan | Capaian, keterbatasan, pengembangan lanjut |

Screenshot disarankan: daftar/login, dashboard A, produk A/B, form produk, stok, staf, branding berbeda, superadmin, respons API lintas tenant, SQL RLS, daftar container, console VM.

Referensi slide, maturity level, tenggat, dan durasi video harus diverifikasi terhadap materi/pengumuman dosen. Jumlah replika saja tidak cukup menetapkan level SaaS maturity.
