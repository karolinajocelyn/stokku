# StokKu

StokKu adalah prototipe aplikasi **Software as a Service (SaaS)** untuk membantu UMKM mengelola inventaris toko. Beberapa toko menggunakan aplikasi dan infrastruktur yang sama, dengan data inventaris dipisahkan berdasarkan tenant.

## Anggota Kelompok

**Kelompok: Berawan**

Karolina Jocelyn &mdash; 2306221762  
Micheline Wijaya Limbergh &mdash; 2306207013  
Nisrina Annaisha Sarnadi &mdash; 2306275960  
Rizqya Az Zahra Putri &mdash; 2306244936  
Vincent Davis Leonard Tjoeng &mdash; 2306275014

## Alamat aplikasi

- **Cloud:** [http://stokku.duckdns.org](http://stokku.duckdns.org)
- **Lokal:** [http://localhost](http://localhost)

> Alamat cloud menggunakan subdomain DuckDNS. Aplikasi hanya dapat diakses saat VM AWS Academy dan sesi Learner Lab aktif.  Akses cloud saat ini menggunakan HTTP dan belum dilindungi HTTPS.

## Fitur

- Pendaftaran toko dan akun owner serta login.
- Pengelolaan produk dan kategori, termasuk pencarian produk.
- Pencatatan stok masuk dan keluar beserta riwayatnya.
- Dashboard ringkasan produk, nilai stok, transaksi, dan stok menipis.
- Pengelolaan staf dan pengaturan tampilan toko.
- Konsol superadmin untuk melihat tenant, mengatur paket, dan status toko.

## Teknologi dan arsitektur ringkas

- React untuk antarmuka web.
- Node.js dan Express untuk layanan autentikasi dan inventaris.
- PostgreSQL untuk data akun, tenant, produk, kategori, dan pergerakan stok.
- Redis untuk cache dan data tenant yang dibagikan antar layanan.
- Nginx sebagai gateway, penyaji frontend, dan pembagi permintaan inventaris.
- Docker Compose untuk menjalankan container aplikasi.

Satu toko mewakili satu tenant. Banyak tenant berbagi tabel; `tenant_id`, pemeriksaan pada layanan, dan PostgreSQL Row-Level Security (RLS) membatasi akses data inventaris berdasarkan toko. PostgreSQL memiliki database logis `auth_db` dan `inventory_db`. Penjelasan komponen dan alur permintaan tersedia di [ARCHITECTURE.md](ARCHITECTURE.md). Gambaran produk dan cakupannya tersedia di [PROJECT.md](PROJECT.md).

## Menjalankan secara lokal

Prasyarat: Docker Desktop atau Docker Engine dengan Docker Compose v2. Salin `.env.example` menjadi `.env`, lalu isi password database, rahasia JWT, serta kredensial superadmin dengan nilai lokal. Jangan commit `.env` atau membagikan kredensial.

PowerShell:

```powershell
Copy-Item .env.example .env
docker compose up -d --build
docker compose exec auth node src/seed.js
```

Git Bash/Linux/macOS:

```bash
cp .env.example .env
docker compose up -d --build
docker compose exec auth node src/seed.js
```

Buka [http://localhost](http://localhost). Pendaftaran toko membuat tenant dan akun owner. Database dan Redis tidak membuka port ke host; permintaan browser masuk melalui gateway pada port 80.

Untuk melihat perubahan frontend secara langsung saat pengembangan, jalankan `npm install` lalu `npm run dev` dari direktori `frontend`. Vite biasanya tersedia di [http://localhost:5173](http://localhost:5173); alamat ini untuk pengembangan lokal. Build Docker menyajikan frontend melalui gateway di `http://localhost`.

## Keterbatasan sumber daya

Deployment demonstrasi menggunakan AWS Academy Learner Lab, yang sesi aktifnya dibatasi sekitar empat jam. Saat sesi berakhir, VM dapat berhenti sehingga aplikasi tidak dapat diakses sampai VM dan container dijalankan kembali. IP publik dapat berubah setelah VM dimulai ulang; DuckDNS mempertahankan nama `stokku.duckdns.org`, tetapi catatan IP-nya harus mengikuti IP VM terbaru.

Konfigurasi cloud menggunakan satu VM bersama untuk gateway, layanan aplikasi, PostgreSQL, dan Redis. Dua replika layanan inventaris berjalan pada VM yang sama, sehingga tidak menyediakan redundansi terhadap kegagalan VM dan memakai CPU/memori yang sama. Penyimpanan database menggunakan volume VM; ketersediaan dan persistensinya bergantung pada masa hidup serta konfigurasi VM. HTTPS, autoscaling, dan high availability belum dikonfigurasi.

## Dokumentasi

- [PROJECT.md](PROJECT.md): deskripsi, fitur, dan cakupan prototipe.
- [ARCHITECTURE.md](ARCHITECTURE.md): komponen, alur data, multitenancy, dan keterbatasan arsitektur.
