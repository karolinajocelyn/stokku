# Arsitektur StokKu

Dokumen ini menjelaskan kode prototipe saat ini. Deployment cloud masih perlu dibuktikan. Tujuan/status ada di [PROJECT.md](PROJECT.md), panduan menjalankan di [README.md](README.md).

## Model layanan dan tenancy

StokKu adalah SaaS bagi toko: pengguna mengakses browser, pengelola mengurus aplikasi dan database. Target deployment memakai VM cloud (IaaS), dengan OS dan aplikasi dikelola tim.

**Satu toko = satu tenant.** Semua toko berbagi aplikasi dan tabel dengan kolom `tenant_id`. Satu server PostgreSQL memuat **dua database logis berdasarkan service**, `auth_db` dan `inventory_db`. Tidak ada database terpisah untuk setiap toko.

Model ini menghemat resource dan memungkinkan provisioning cukup dengan membuat tenant dan owner. Konsekuensinya, isolasi logis harus benar dan resource dipakai bersama. Model aplikasi/database terpisah juga dapat dipakai pada SaaS; pemilihan model adalah trade-off.

## Diagram komponen

```mermaid
flowchart TB
    browser[Browser: Owner / Staff / Superadmin]
    subgraph vm[Target: satu VM cloud dengan Docker Compose]
        gateway[Nginx :80 + frontend React statis]
        auth[auth-service]
        inv1[inventory-service replika 1]
        inv2[inventory-service replika 2]
        redis[(Redis: cache, status, paket)]
        subgraph postgres[Satu server PostgreSQL]
            authdb[(auth_db)]
            invdb[(inventory_db + RLS)]
        end
        volume[Volume pgdata]
        gateway -->|auth, users, tenant, admin| auth
        gateway -->|API inventaris| inv1
        gateway -->|API inventaris| inv2
        auth --> authdb
        inv1 --> invdb
        inv2 --> invdb
        auth --> redis
        inv1 --> redis
        inv2 --> redis
        postgres --- volume
    end
    browser -->|HTTP pada konfigurasi bawaan| gateway
```

Diagram menunjukkan koneksi yang digunakan kode. Kedua service memakai role database yang sama, sehingga pemisahan database belum menjadi pembatas hak akses yang kuat antar-service.

## Komponen dan alasan teknologi

| Komponen | Tanggung jawab | Alasan |
| --- | --- | --- |
| React + Vite | Halaman, form, navigasi berdasarkan role | UI browser dan build aset statis sederhana |
| Nginx | Frontend statis, routing API, rate limit, load balancing | Satu alamat akses dan reverse proxy |
| Node.js + Express 5 | REST identitas/tenant dan inventaris | Satu bahasa dengan frontend, route JSON/async mudah diikuti |
| PostgreSQL 16 | Data relasional, transaksi, constraint, RLS | Relasi produk-kategori-stok dan isolasi baris |
| Redis 7 | Dashboard, distribusi status/paket tenant | Dapat dibaca kedua service/replika |
| JWT + bcryptjs | Token identitas bertanda tangan, hash password | Verifikasi lintas service; password bukan plaintext |
| Docker Compose | Menjalankan seluruh container | Konfigurasi lokal dan VM dapat dibagikan tim |

Dua service memisahkan fungsi platform dan bisnis. Untuk CRUD kecil, monolith juga layak; microservices bukan syarat SaaS.

## Routing dan jaringan

| Jalur | Tujuan |
| --- | --- |
| `/` dan halaman SPA | React statis, fallback `index.html` |
| `/api/auth`, `/api/users`, `/api/tenant`, `/api/admin` | `auth:3000` |
| `/api/` lainnya | `inventory:3000` |
| `/api/ping` | Inventory; hostname untuk demo |

Hanya gateway memublikasikan port host (`80:80`). PostgreSQL dan Redis ada di jaringan internal Compose. Setiap service mempunyai `/health` internal pada port 3000; endpoint ini tidak dipetakan sebagai health publik tersendiri oleh Nginx.

Rate limit adalah 20 request/detik per IP dengan burst 40. Ini belum menjamin pembagian CPU/memori/throughput yang adil per tenant. Reverse proxy tambahan memerlukan penyesuaian penentuan IP klien tepercaya.

## Provisioning dan login

1. `POST /api/auth/register-tenant` menerima data toko dan owner.
2. Auth-service membuat tenant dan owner dalam satu transaksi `auth_db`.
3. Password di-hash bcrypt. Status/paket ditulis ke Redis setelah commit.
4. Profil publik dan JWT dikembalikan; penambahan staf memakai endpoint berbeda.
5. Login memeriksa email/password serta status tenant di `auth_db`, lalu menandatangani JWT satu jam.

JWT memuat `sub` (ID user), `tenant_id`, `role`, dan `plan`. Superadmin memiliki tenant NULL. Email unik global; satu akun belum mendukung keanggotaan di banyak toko.

## Alur membaca produk

```mermaid
sequenceDiagram
    participant B as Browser
    participant G as Nginx
    participant I as Inventory service
    participant R as Redis
    participant D as inventory_db
    B->>G: GET /api/products + Bearer JWT
    G->>I: Teruskan ke upstream
    I->>I: Verifikasi JWT, ambil tenant_id
    I->>R: Baca status dan paket
    R-->>I: Nilai atau key tidak ditemukan
    Note over I: Key status kosong belum ditolak (known issue)
    I->>D: BEGIN dan set_config('app.tenant_id', tenantId, true)
    I->>D: SELECT dengan filter tenant
    Note over D: RLS turut membatasi baris
    D-->>I: Produk tenant terkait
    I->>D: COMMIT
    I-->>B: JSON melalui gateway
```

`withTenant()` memakai satu koneksi pool selama transaksi. `set_config(..., true)` membuat konteks tenant lokal untuk transaksi tersebut. Error memicu rollback, lalu koneksi dikembalikan ke pool.

## Isolasi tenant

| Mekanisme | Implementasi dan batas |
| --- | --- |
| Tenant dari JWT | Middleware memverifikasi tanda tangan dan mengisi `req.tenantId`; token staf terhapus belum dicabut |
| Filter aplikasi | Tenant berasal dari middleware, bukan body; tabel identitas mengandalkan filter dan otorisasi ini |
| PostgreSQL RLS | `USING`/`WITH CHECK` pada categories, products, stock_movements; tidak ada RLS pada `auth_db` |
| Role database | `app_user` bukan superuser/pemilik tabel; koneksi superuser dapat melewati RLS |
| FK komposit | Relasi kategori/produk mencakup `tenant_id` dan `id`, mencegah referensi lintas toko |
| Cache per tenant | Dashboard memakai `tenant:{tenantId}:dashboard`; pemulihan cache-miss status/paket belum andal |

Policy RLS membandingkan kolom tenant dengan `NULLIF(current_setting('app.tenant_id', true), '')::uuid`. Tanpa konteks, SELECT tidak melihat baris; INSERT lintas tenant ditolak.

RLS melindungi dari kesalahan query jika role dan konteks transaksi benar. RLS tidak melindungi dari backend yang diambil alih, pemegang kredensial database yang mengganti konteks tenant, atau superuser.

Upload foto/object storage belum ada. Logo hanya berupa URL; isolasi folder upload belum dapat diklaim.

## Model data

### auth_db

| Tabel | Isi dan aturan |
| --- | --- |
| `tenants` | UUID, nama, slug unik, paket free/pro, status active/suspended, URL logo, warna |
| `users` | UUID, tenant, nama, email unik global, hash password, role |

Satu tenant memiliki banyak user. Constraint memastikan hanya superadmin memiliki tenant NULL. RLS belum aktif pada kedua tabel; query staf/settings memakai filter tenant dan pemeriksaan role aplikasi.

### inventory_db

```mermaid
erDiagram
    CATEGORIES |o--o{ PRODUCTS : "tenant_id + category_id"
    PRODUCTS ||--o{ STOCK_MOVEMENTS : "tenant_id + product_id"
    CATEGORIES {
        uuid id PK
        uuid tenant_id
        text name
    }
    PRODUCTS {
        uuid id PK
        uuid tenant_id
        uuid category_id FK
        text sku
        text name
        numeric price
        int stock
    }
    STOCK_MOVEMENTS {
        uuid id PK
        uuid tenant_id
        uuid product_id FK
        text type
        int qty
        uuid created_by
    }
```

Kategori produk boleh NULL. Nama kategori dan SKU unik per tenant, bukan global. Harga/stok tidak boleh negatif; qty movement harus positif. Tidak ada FK lintas database dari tenant/created_by inventory ke `auth_db`. Menghapus produk ikut menghapus riwayat stok (`ON DELETE CASCADE`).

## Stok, cache, dan konsistensi

Transaksi stok memakai `SELECT ... FOR UPDATE` untuk mengunci produk, memeriksa saldo, memperbarui stok, dan mencatat movement dalam satu transaksi. Perubahan paralel pada stok produk yang sama tidak saling menimpa.

Dashboard di-cache 60 detik per tenant. Cache dihapus setelah perubahan produk/stok serta tambah/hapus kategori. Status/paket memakai key berbeda, ditulis saat provisioning, perubahan admin, dan startup auth-service.

PostgreSQL/Redis tidak berada dalam satu transaksi terdistribusi. Jika Redis gagal setelah commit, respons bisa gagal meski database sudah berubah. Redis belum memiliki volume persisten. Pemulihan status/paket hilang ketika auth-service tetap berjalan belum andal; lihat known issues.

## Permukaan API

| API | Akses/fungsi |
| --- | --- |
| `POST /api/auth/register-tenant`, `POST /api/auth/login` | Publik: provisioning/login |
| `GET /api/auth/me` | Login: profil sesi |
| `GET/POST /api/users`, `PUT/DELETE /api/users/:id` | Owner: user tenant; DELETE khusus staf |
| `GET /api/tenant/settings` | Pengguna tenant: baca konfigurasi |
| `PUT /api/tenant/settings` | Owner: ubah konfigurasi |
| `GET /api/admin/tenants`, `PATCH /api/admin/tenants/:id` | Superadmin: administrasi tenant |
| `GET/POST /api/categories`, `PUT/DELETE /api/categories/:id` | Pengguna tenant: kategori |
| `GET/POST /api/products`, `GET/PUT/DELETE /api/products/:id` | Pengguna tenant: produk, pencarian, pagination |
| `GET/POST /api/stock-movements` | Pengguna tenant: transaksi/riwayat |
| `GET /api/dashboard` | Pengguna tenant: ringkasan |

## Ketersediaan dan batas deployment

Compose meminta dua replika inventory, dengan upstream Nginx `inventory:3000`. Distribusi harus dibuktikan lewat hostname pada deployment aktual. Tanpa resolusi DNS dinamis, Nginx tidak otomatis mengikuti seluruh perubahan IP container; setelah recreate/scale, periksa upstream dan reload/restart gateway bila diperlukan.

Dua replika memberi redundansi inventory saja. VM, gateway, auth-service, PostgreSQL, Redis masih titik kegagalan tunggal. Healthcheck HTTP menunjukkan proses merespons, bukan kesehatan lengkap database/Redis. Belum ada autoscaling atau bukti SLA.

Volume `pgdata` mempertahankan data saat container diganti, tetapi bukan backup. Script backup tersedia; restore teruji, replikasi, observability per tenant, dan pemulihan bencana belum tersedia. HTTPS bawaan belum ada.

Konfigurasi per tenant dan shared tenancy sudah tampak. Klaim SaaS maturity harus mengikuti definisi materi kuliah dan bukti, bukan hanya jumlah replika.
