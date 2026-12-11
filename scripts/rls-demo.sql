-- Bukti Row-Level Security. Jalankan:
--   docker compose exec -T db psql -U app_user -d inventory_db < scripts/rls-demo.sql
-- Ganti <ID_TOKO_A> dengan id tenant toko A (lihat di konsol Super Admin / output test-isolation).

\echo '1) Tanpa tenant di-set: harus 0 baris'
SELECT count(*) AS jumlah_produk_terlihat FROM products;

\echo '2) Dengan tenant A di-set: hanya produk toko A'
BEGIN;
SELECT set_config('app.tenant_id', '<ID_TOKO_A>', true);
SELECT tenant_id, sku, name FROM products;
COMMIT;
