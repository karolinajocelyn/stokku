# StokKu

## Deskripsi aplikasi

StokKu adalah prototipe aplikasi SaaS untuk membantu usaha kecil dan menengah mengelola inventaris toko. Aplikasi menyediakan pencatatan produk, kategori, jumlah stok, dan pergerakan barang melalui antarmuka web.

StokKu menggunakan model **multi-tenant**: beberapa toko menggunakan satu aplikasi dan basis data yang sama, sementara data setiap toko dipisahkan berdasarkan identitas tenant. Setiap toko memiliki akun owner dan dapat memiliki akun staf dengan hak akses sesuai perannya.

## Fitur utama

- Pendaftaran toko dan akun owner.
- Login dengan autentikasi berbasis token.
- Pengelolaan kategori dan produk, termasuk pencarian produk.
- Pencatatan stok masuk dan keluar beserta riwayat pergerakannya.
- Dashboard ringkasan inventaris dan informasi stok menipis.
- Pengelolaan akun staf dan pengaturan tampilan toko.
- Konsol superadmin untuk melihat dan mengelola tenant serta status paket.

## Arsitektur

Aplikasi terdiri dari frontend web, gateway, layanan autentikasi, layanan inventaris, PostgreSQL, dan Redis. Gateway menjadi pintu masuk aplikasi dan meneruskan permintaan ke layanan yang sesuai. Layanan autentikasi menangani akun, login, dan tenant; layanan inventaris menangani kategori, produk, dan transaksi stok.

Frontend berkomunikasi dengan layanan backend melalui gateway. PostgreSQL menyimpan data akun dan inventaris, sedangkan Redis digunakan untuk data sesi atau cache yang diperlukan layanan. Layanan dan basis data dijalankan sebagai container menggunakan Docker Compose.

## SaaS dan pemisahan data

Setiap toko merupakan tenant yang memiliki data dan pengaturan sendiri. Backend mengaitkan permintaan terautentikasi dengan tenant pengguna dan membatasi akses data sesuai tenant tersebut. Pemisahan diterapkan melalui pemeriksaan tenant pada layanan inventaris dan kebijakan PostgreSQL Row-Level Security pada tabel inventaris tertentu.

Model ini memungkinkan banyak toko memakai satu deployment aplikasi dan basis data, tanpa memerlukan instalasi aplikasi terpisah untuk setiap toko.

## Teknologi

- **Frontend:** React.
- **Backend:** Node.js dan Express, dipisah menjadi layanan autentikasi dan inventaris.
- **Database:** PostgreSQL.
- **Cache dan data sesi:** Redis.
- **Container dan orkestrasi lokal:** Docker dan Docker Compose.

## Cakupan prototipe

StokKu berfokus pada alur dasar pengelolaan inventaris dan demonstrasi arsitektur SaaS multi-tenant. Fitur seperti pembayaran paket, unggah berkas ke object storage, pemulihan kata sandi, serta penskalaan dan ketersediaan tinggi belum termasuk dalam cakupan prototipe.

Untuk demonstrasi cloud, aplikasi dapat dijalankan pada VM AWS Academy dan diakses melalui subdomain DuckDNS. Pada konfigurasi demonstrasi tersebut, sesi Learner Lab memiliki batas waktu dan alamat IP publik dapat berubah setelah VM dimulai kembali. HTTPS belum dikonfigurasi, sehingga akses domain menggunakan HTTP.
