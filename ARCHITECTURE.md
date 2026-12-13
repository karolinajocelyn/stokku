# Arsitektur StokKu

StokKu adalah aplikasi SaaS inventaris dengan model **shared application, shared database**. Banyak toko menggunakan satu deployment; setiap toko menjadi tenant dan data inventarisnya dibatasi menggunakan identitas tenant. Dokumen ini menjelaskan arsitektur aplikasi dan batas sumber daya deployment demonstrasi.

## Alamat dan deployment

- Alamat cloud demonstrasi: [http://stokku.duckdns.org](http://stokku.duckdns.org)
- Alamat lokal melalui Docker Compose: [http://localhost](http://localhost)
- Server pengembangan frontend Vite: [http://localhost:5173](http://localhost:5173)

Alamat DuckDNS menunjuk ke IP publik VM AWS Academy. Jika IP berubah setelah VM dinyalakan kembali, catatan DuckDNS harus diperbarui. Akses cloud saat ini memakai HTTP tanpa sertifikat HTTPS.

## Diagram komponen

```mermaid
flowchart LR
    browser[Browser]
    subgraph vm[VM AWS Academy: Docker Compose]
        gateway[Nginx gateway :80\nFrontend React statis]
        auth[Auth service\nNode.js + Express]
        inv[Inventory service\nNode.js + Express, 2 replika]
        pg[(PostgreSQL 16\nauth_db + inventory_db)]
        redis[(Redis 7)]
        gateway -->|API akun dan tenant| auth
        gateway -->|API inventaris| inv
        auth --> pg
        inv --> pg
        auth --> redis
        inv --> redis
    end
    browser -->|HTTP| gateway
```

Nginx menyajikan hasil build React dan menjadi satu-satunya port aplikasi yang dipublikasikan ke host, yaitu port 80. Nginx meneruskan API akun dan tenant ke auth service serta API inventaris ke inventory service. Permintaan inventaris dibagikan ke dua replika service. PostgreSQL dan Redis berada di jaringan internal Compose, tanpa port host yang dipublikasikan.

## Komponen

| Komponen | Fungsi |
| --- | --- |
| React + Vite | Antarmuka toko, dashboard, formulir, dan navigasi berdasarkan peran pengguna. Vite menyediakan server frontend lokal untuk pengembangan. |
| Nginx | Menyajikan frontend, merutekan API, membatasi laju permintaan per IP, dan membagi permintaan inventaris. |
| Auth service | Pendaftaran toko, login, akun staf, pengaturan tenant, dan administrasi superadmin. |
| Inventory service | Kategori, produk, ringkasan dashboard, transaksi stok, dan riwayat stok. Terdiri dari dua replika Compose. |
| PostgreSQL 16 | Menyimpan data relasional pada database logis `auth_db` dan `inventory_db`. |
| Redis 7 | Cache dashboard dan data tenant yang digunakan layanan. |
| Docker Compose | Menjalankan layanan sebagai container pada lingkungan lokal atau VM. |

## Alur permintaan

1. Pengguna membuka aplikasi melalui browser dan Nginx.
2. Untuk pendaftaran atau login, Nginx meneruskan permintaan ke auth service.
3. Auth service memeriksa atau menyimpan akun dan tenant di `auth_db`, lalu mengembalikan token JWT.
4. Browser menyertakan JWT pada permintaan API berikutnya.
5. Untuk data inventaris, inventory service memverifikasi token, mengambil `tenant_id`, lalu mengakses `inventory_db` dengan konteks tenant.
6. PostgreSQL menerapkan filter RLS pada tabel inventaris yang dilindungi. Redis dipakai untuk cache yang relevan.
7. Respons kembali melalui Nginx ke browser.

## SaaS dan pemisahan tenant

Satu toko adalah satu tenant. Semua toko berbagi layanan dan tabel database; tidak dibuat deployment atau database terpisah untuk setiap toko. Informasi tenant pada sesi pengguna menjadi dasar pembatasan data.

Pada `inventory_db`, tabel kategori, produk, dan pergerakan stok memiliki `tenant_id` dan kebijakan PostgreSQL Row-Level Security (RLS). Layanan mengatur konteks tenant dalam transaksi database, sedangkan constraint dan foreign key komposit menjaga relasi kategori, produk, dan pergerakan stok tetap berada di tenant yang sama. Role aplikasi PostgreSQL bukan superuser sehingga RLS dapat berlaku pada akses aplikasi.

`auth_db` menyimpan tenant dan pengguna. Akses pada database ini dibatasi melalui logika layanan dan pemeriksaan peran; RLS tidak diterapkan pada tabel identitas. Dengan demikian, perlindungan data akun dan tenant bergantung pada otorisasi auth service.

## Data dan fitur yang dicakup

| Data/fitur | Penyimpanan atau perilaku |
| --- | --- |
| Tenant dan pengguna | `auth_db`; password disimpan dalam bentuk hash bcrypt. |
| Kategori dan produk | `inventory_db`; nama kategori dan SKU unik di dalam tenant. |
| Stok | Saldo produk serta riwayat pergerakan barang; saldo tidak boleh negatif. |
| Dashboard | Ringkasan inventaris, dengan cache per tenant di Redis. |
| Paket dan status toko | Informasi tenant pada layanan autentikasi; paket Free dan Pro tersedia sebagai pengaturan aplikasi. |
| Branding toko | Nama, URL logo, dan warna utama disimpan sebagai konfigurasi tenant. |

## Batas sumber daya dan operasional

Deployment demonstrasi menggunakan AWS Academy Learner Lab dengan sesi sekitar empat jam. Ketika sesi berakhir, VM dapat berhenti dan aplikasi tidak tersedia sampai VM serta container dijalankan kembali. IP publik VM dapat berubah setelah restart, sehingga alamat DuckDNS perlu diperbarui dengan IP terbaru.

Semua container berjalan pada satu VM: gateway, kedua replika inventory service, auth service, PostgreSQL, dan Redis berbagi CPU, memori, jaringan, serta penyimpanan VM. Dua replika membantu membagi permintaan inventory selama VM beroperasi, tetapi tidak memberikan high availability jika VM atau gateway gagal. Tidak ada autoscaling.

Database menggunakan volume Docker pada VM. Volume mempertahankan data saat container database diganti selama volume dan VM tetap tersedia, tetapi tidak menggantikan backup eksternal atau pemulihan bencana. Batas waktu lab dan masa hidup resource AWS Academy juga membatasi ketersediaan aplikasi.

Subdomain `stokku.duckdns.org` menyediakan nama teks untuk alamat VM. Konfigurasi sekarang menggunakan HTTP; lalu lintas web belum dienkripsi dengan HTTPS. Karena itu, deployment ini ditujukan untuk prototipe dan demonstrasi, bukan layanan produksi untuk data sensitif.
