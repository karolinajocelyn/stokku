const express = require('express');
const { withTenant } = require('../db');
const httpError = require('../httpError');
const { auth, requireTenant } = require('../middleware/auth');
const { clearDashboardCache } = require('../cache');

const router = express.Router();
router.use(auth, requireTenant);

const SELECT_PRODUCT = `
  SELECT p.id, p.sku, p.name, p.price::float AS price, p.stock, p.category_id,
         c.name AS category_name, p.created_at, p.updated_at
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id AND c.tenant_id = p.tenant_id`;

// Validasi input. PERHATIKAN: tenant_id dari body sengaja TIDAK dibaca sama sekali.
// Stok juga tidak bisa diubah di sini, hanya lewat /api/stock-movements.
function readProduct(body) {
  const name = String(body?.name || '').trim();
  const sku = String(body?.sku || '').trim();
  const price = Number(body?.price);
  if (!name || !sku) throw httpError(400, 'Nama dan SKU wajib diisi');
  if (!Number.isFinite(price) || price < 0) throw httpError(400, 'Harga harus angka 0 atau lebih');
  return { name, sku, price, categoryId: body?.category_id || null };
}

router.get('/', async (req, res) => {
  const search = String(req.query.search || '').trim();
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

  const result = await withTenant(req.tenantId, async (db) => {
    const where = 'p.tenant_id = $1 AND (p.name ILIKE $2 OR p.sku ILIKE $2)';
    const params = [req.tenantId, `%${search}%`];
    const { total } = (await db.query(
      `SELECT count(*)::int AS total FROM products p WHERE ${where}`,
      params,
    )).rows[0];
    const data = (await db.query(
      `${SELECT_PRODUCT} WHERE ${where} ORDER BY p.created_at DESC LIMIT $3 OFFSET $4`,
      [...params, limit, (page - 1) * limit],
    )).rows;
    return { data, total, page, limit };
  });
  res.json(result);
});

router.get('/:id', async (req, res) => {
  const row = await withTenant(req.tenantId, async (db) => (await db.query(
    `${SELECT_PRODUCT} WHERE p.id = $1 AND p.tenant_id = $2`,
    [req.params.id, req.tenantId],
  )).rows[0]);
  if (!row) throw httpError(404, 'Produk tidak ditemukan'); // termasuk produk milik toko lain
  res.json(row);
});

router.post('/', async (req, res) => {
  const p = readProduct(req.body);
  const row = await withTenant(req.tenantId, async (db) => {
    // Kuota paket Free: maksimal 50 produk per toko
    if (req.plan === 'free') {
      const { n } = (await db.query(
        'SELECT count(*)::int AS n FROM products WHERE tenant_id = $1',
        [req.tenantId],
      )).rows[0];
      if (n >= 50) throw httpError(402, 'Kuota paket Free habis (maks 50 produk). Upgrade ke Pro.');
    }
    return (await db.query(
      `INSERT INTO products (tenant_id, sku, name, price, category_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, tenant_id, sku, name, price::float AS price, stock, category_id`,
      [req.tenantId, p.sku, p.name, p.price, p.categoryId],
    )).rows[0];
  });
  await clearDashboardCache(req.tenantId);
  res.status(201).json(row);
});

router.put('/:id', async (req, res) => {
  const p = readProduct(req.body);
  const row = await withTenant(req.tenantId, async (db) => (await db.query(
    `UPDATE products SET sku = $1, name = $2, price = $3, category_id = $4, updated_at = now()
     WHERE id = $5 AND tenant_id = $6
     RETURNING id, sku, name, price::float AS price, stock, category_id`,
    [p.sku, p.name, p.price, p.categoryId, req.params.id, req.tenantId],
  )).rows[0]);
  if (!row) throw httpError(404, 'Produk tidak ditemukan');
  await clearDashboardCache(req.tenantId);
  res.json(row);
});

router.delete('/:id', async (req, res) => {
  const { rowCount } = await withTenant(req.tenantId, (db) => db.query(
    'DELETE FROM products WHERE id = $1 AND tenant_id = $2',
    [req.params.id, req.tenantId],
  ));
  if (!rowCount) throw httpError(404, 'Produk tidak ditemukan');
  await clearDashboardCache(req.tenantId);
  res.status(204).end();
});

module.exports = router;
