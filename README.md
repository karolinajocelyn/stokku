# StokKu

Prototipe Software as a Service (SaaS) pencatatan produk dan stok UMKM untuk tugas akhir Komputasi Awan. **Satu toko adalah satu tenant.** Banyak toko berbagi aplikasi; inventaris dipisahkan melalui `tenant_id` dan PostgreSQL Row-Level Security (RLS).

Repository: <https://github.com/karolinajocelyn/stokku> | Branch utama: `master`

> Status: prototipe pengembangan. Masalah sesi staf, suspend tenant, dan kuota sudah ditemukan tetapi belum diperbaiki. Lihat [known issues](PROJECT.md#known-issues). Deployment cloud belum diverifikasi.

## Dokumentasi

| Dokumen | Isi |
| --- | --- |
| [README.md](README.md) | Instalasi, menjalankan, pengujian, operasional, dan Git |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Komponen, database, request, isolasi tenant, dan batas arsitektur |
| [PROJECT.md](PROJECT.md) | Tujuan tugas, fitur, status, known issues, dan bahan laporan |

## Fitur dan peran

| Peran | Fitur |
| --- | --- |
| Pengunjung | Mendaftarkan toko beserta owner; login |
| Owner | Fitur staf, tambah/hapus staf, pengaturan nama/logo/warna toko |
| Staff | CRUD kategori/produk, stok masuk/keluar, dashboard |
| Superadmin | Daftar tenant, ganti paket Free/Pro, suspend/aktifkan |

Free membatasi 50 produk dan 3 pengguna per toko (termasuk owner). Pro tidak menerapkan batas tersebut di aplikasi. Pembayaran belum tersedia. Stok produk baru adalah 0 dan diubah melalui transaksi stok.

## Arsitektur singkat

```text
Browser -> Nginx :80 (React statis, API gateway, load balancer)
              |-- /api/auth, /api/users, /api/tenant, /api/admin
              |       `-- auth-service -----------------> auth_db
              `-- API inventaris
                      `-- inventory-service x2 ---------> inventory_db + RLS

Kedua service -> Redis (dashboard per tenant, status dan paket tenant)
auth_db dan inventory_db berada pada satu server PostgreSQL
Target: seluruh container berjalan pada satu VM cloud
```

Database dipisahkan berdasarkan service, bukan toko. Semua toko berbagi tabel dalam masing-masing database.

## Struktur repository

```text
stokku/
|-- auth-service/        # Identitas, provisioning, staf, settings, admin
|-- inventory-service/   # Kategori, produk, stok, dashboard, transaksi RLS
|-- frontend/            # React + Vite
|-- gateway/             # Nginx dan Dockerfile frontend
|-- db/init/             # Database, role, tabel, constraint, RLS
|-- scripts/             # Uji isolasi, demo RLS/load balancing, backup
|-- docker-compose.yml
|-- .env.example
|-- ARCHITECTURE.md
|-- PROJECT.md
`-- README.md
```

## Prasyarat

- Git dan Docker Engine/Docker Desktop aktif dengan Compose v2 dan Linux containers.
- Port 80 tersedia.
- Node.js 20+ untuk script uji dan pengembangan frontend lokal. Aplikasi Docker tidak memerlukan Node.js pada host.
- Git Bash/WSL/Linux untuk script `.sh`.

```bash
docker version
docker compose version
```

## Menjalankan lokal

### 1. Clone

```bash
git clone https://github.com/karolinajocelyn/stokku.git
cd stokku
git switch master
```

Jika folder repository sudah ada, buka terminal di dalamnya.

### 2. Konfigurasi

PowerShell:

```powershell
Copy-Item .env.example .env
```

Git Bash/Linux/macOS:

```bash
cp .env.example .env
```

Edit `.env` sebelum menjalankan container:

| Variabel | Ketentuan |
| --- | --- |
| `POSTGRES_PASSWORD` | Password administrator PostgreSQL; buat nilai acak |
| `DB_HOST` | Tetap `db` untuk jaringan Compose bawaan |
| `DB_USER` | Tetap `app_user`; jangan memakai `postgres` karena melewati RLS |
| `DB_PASSWORD` | Password acak untuk role aplikasi `app_user`; Compose memberikannya ke skrip init PostgreSQL |
| `REDIS_URL` | Tetap `redis://redis:6379` untuk Compose bawaan |
| `JWT_SECRET` | Rahasia acak yang sama untuk kedua service |
| `SUPERADMIN_EMAIL` | Email akun provider yang dibuat seed |
| `SUPERADMIN_PASSWORD` | Password acak akun superadmin |

Compose mengatur `DB_NAME` menjadi `auth_db` untuk auth dan `inventory_db` untuk inventory. Isi kolom rahasia di `.env` dengan nilai acak; contoh membuat nilai memakai Git Bash/OpenSSL:

```bash
openssl rand -hex 32
```

Jalankan perintah itu beberapa kali untuk `POSTGRES_PASSWORD`, `DB_PASSWORD`, `JWT_SECRET`, dan `SUPERADMIN_PASSWORD`. Gunakan hasil yang berbeda untuk tiap variabel. `SUPERADMIN_EMAIL` adalah email login superadmin, bukan rahasia.

`DB_PASSWORD` tidak ditulis di SQL repository. Skrip init membacanya dari environment ketika volume PostgreSQL masih kosong. Untuk deployment baru, buat `.env` langsung di VM dan jangan commit atau kirim file itu. Mengganti variabel pada `.env` tidak mengubah password pada volume database yang sudah ada; ubah role database secara eksplisit jika perlu merotasi kredensial pada database aktif. Jangan hapus volume berisi data untuk menerapkan perubahan init.

### 3. Jalankan dan buat superadmin

```bash
docker compose up -d --build
docker compose ps
docker compose logs --tail=100 auth inventory gateway
docker compose exec auth node src/seed.js
```

Pastikan dua replika inventory muncul pada `docker compose ps`. SQL inisialisasi hanya otomatis dijalankan pada volume database kosong. Seed tidak mengganti password jika email superadmin sudah ada.

### 4. Buka aplikasi

Buka <http://localhost>. Pilih **Daftarkan Toko** untuk membuat tenant dan owner, atau login sebagai superadmin. Untuk demo, gunakan dua profil browser untuk dua toko, buat SKU sama dengan isi berbeda, lalu periksa isolasinya.

## Pengembangan frontend

Backend dan gateway Docker tetap berjalan. Di terminal lain:

```bash
cd frontend
npm install
npm run dev
```

Buka URL Vite, biasanya <http://localhost:5173>. Proxy `/api` menuju `http://localhost`. Jika port gateway diubah, sesuaikan `frontend/vite.config.js`. Untuk build, jalankan `npm run build` dari folder `frontend/` setelah instalasi dependency.

## Pengujian dan demo

Dari root repository setelah stack aktif:

```bash
node scripts/test-isolation.mjs http://localhost
```

Script membuat dua tenant baru dan meninggalkan data uji. Cakupannya: SKU lintas toko, daftar produk, penolakan baca/ubah/hapus/stok lintas tenant, pengabaian `tenant_id` body, FK komposit, dan akses tanpa hak. Script belum mencakup semua known issues.

Demo load balancing pada lingkungan pengembangan:

```bash
bash scripts/demo-loadbalance.sh http://localhost
```

Script menghentikan sementara satu container inventory, lalu menyalakannya kembali. Bandingkan hostname respons; dua replika tidak membuktikan high availability seluruh sistem.

Untuk demo RLS, ganti `<ID_TOKO_A>` dalam `scripts/rls-demo.sql` dengan UUID tenant valid. Git Bash/Linux:

```bash
docker compose exec -T db psql -U app_user -d inventory_db < scripts/rls-demo.sql
```

PowerShell:

```powershell
Get-Content scripts/rls-demo.sql | docker compose exec -T db psql -U app_user -d inventory_db
```

Tanpa konteks tenant, query seharusnya melihat 0 produk; dalam transaksi dengan konteks A, hanya produk A yang terlihat.

## Deployment cloud dan operasional

Target: satu VM Linux dengan Docker Compose. Provider/ukuran VM dipilih sesuai anggaran dan belum ditetapkan.

1. Siapkan VM, SSH terbatas untuk pengelola, dan Docker Compose v2.
2. Clone, siapkan konfigurasi deployment, lalu build dan seed seperti di atas.
3. Buka akses ke gateway. Bawaan hanya HTTP port 80; penggunaan kredensial nyata lewat internet memerlukan HTTPS, domain, dan sertifikat tambahan.
4. Uji dari perangkat lain dan dua tenant, termasuk known issues.
5. Catat provider, spesifikasi, URL, diagram aktual, screenshot, dan hasil uji untuk laporan.

Perintah rutin:

```bash
docker compose logs -f auth inventory
docker compose down
docker compose up -d
```

`down` mempertahankan volume PostgreSQL. **Opsi `-v` menghapus volume dan data database**, jadi jangan dipakai sebagai troubleshooting rutin. Mengubah init SQL tidak memigrasikan database lama; perubahan skema/password memerlukan migrasi atau SQL tersendiri.

Backup melalui Git Bash/Linux:

```bash
bash scripts/backup.sh
```

Backup kedua database disimpan dalam `backups/`; file `.sql` di sana yang lebih tua dari tujuh hari dihapus script. Jadwal otomatis dan pengujian restore belum tersedia.

## Alur kerja Git kelompok

Gunakan branch fitur dan pull request ke `master`:

```bash
git switch master
git pull --ff-only origin master
git switch -c docs/nama-perubahan
# edit dan periksa perubahan
git add README.md ARCHITECTURE.md PROJECT.md
git commit -m "docs: jelaskan perubahan"
git push -u origin docs/nama-perubahan
```

Untuk kode, gunakan `feat/...` atau `fix/...` dan stage file terkait. Jangan commit `.env`, kredensial cloud, backup database, atau private key.

## Troubleshooting

| Gejala | Pemeriksaan |
| --- | --- |
| Docker tidak terhubung | Pastikan daemon aktif dan Linux containers tersedia |
| Port 80 dipakai | Ubah mapping ke `8080:80`, gunakan `http://localhost:8080`, sesuaikan proxy Vite |
| Password PostgreSQL gagal | Cocokkan `.env` dengan password role tersimpan; edit init SQL tidak mengubah volume lama |
| Gateway gagal menemukan upstream | Periksa `docker compose ps` dan log service |
| API selalu 401 | Periksa rahasia JWT kedua service dan login ulang |
| Inventaris kosong | Periksa tenant token, `app_user`, dan transaksi RLS |
| Script shell gagal di Windows | Gunakan Git Bash/WSL dan line ending LF untuk `.sh` |

Lihat [PROJECT.md](PROJECT.md) untuk status pengujian dan pekerjaan terbuka.
