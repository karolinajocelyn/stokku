const express = require('express');
const { withTenant } = require('../db');
const httpError = require('../httpError');
const { auth, requireTenant } = require('../middleware/auth');
const { clearDashboardCache } = require('../cache');

const router = express.Router();
router.use(auth, requireTenant);

// Semua query lewat withTenant (RLS aktif) DAN tetap menulis "tenant_id = $1" (lapis pertama)
router.get('/', async (req, res) => {
  const rows = await withTenant(req.tenantId, async (db) => (await db.query(
    `SELECT c.id, c.name, count(p.id)::int AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id AND p.tenant_id = c.tenant_id
     WHERE c.tenant_id = $1
     GROUP BY c.id
     ORDER BY c.name`,
    [req.tenantId],
  )).rows);
  res.json(rows);
});

router.post('/', async (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name) throw httpError(400, 'Nama kategori wajib diisi');
  const row = await withTenant(req.tenantId, async (db) => (await db.query(
    'INSERT INTO categories (tenant_id, name) VALUES ($1, $2) RETURNING id, name',
    [req.tenantId, name],
  )).rows[0]);
  await clearDashboardCache(req.tenantId);
  res.status(201).json(row);
});

router.put('/:id', async (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name) throw httpError(400, 'Nama kategori wajib diisi');
  const row = await withTenant(req.tenantId, async (db) => (await db.query(
    'UPDATE categories SET name = $1 WHERE id = $2 AND tenant_id = $3 RETURNING id, name',
    [name, req.params.id, req.tenantId],
  )).rows[0]);
  if (!row) throw httpError(404, 'Kategori tidak ditemukan');
  res.json(row);
});

router.delete('/:id', async (req, res) => {
  await withTenant(req.tenantId, async (db) => {
    const { n } = (await db.query(
      'SELECT count(*)::int AS n FROM products WHERE category_id = $1 AND tenant_id = $2',
      [req.params.id, req.tenantId],
    )).rows[0];
    if (n > 0) throw httpError(409, `Kategori masih dipakai ${n} produk`);
    const { rowCount } = await db.query(
      'DELETE FROM categories WHERE id = $1 AND tenant_id = $2',
      [req.params.id, req.tenantId],
    );
    if (!rowCount) throw httpError(404, 'Kategori tidak ditemukan');
  });
  await clearDashboardCache(req.tenantId);
  res.status(204).end();
});

module.exports = router;
