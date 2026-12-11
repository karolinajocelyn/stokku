const express = require('express');
const { withTenant } = require('../db');
const httpError = require('../httpError');
const { auth, requireTenant } = require('../middleware/auth');
const { clearDashboardCache } = require('../cache');

const router = express.Router();
router.use(auth, requireTenant);

router.get('/', async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const result = await withTenant(req.tenantId, async (db) => {
    const { total } = (await db.query(
      'SELECT count(*)::int AS total FROM stock_movements WHERE tenant_id = $1',
      [req.tenantId],
    )).rows[0];
    const data = (await db.query(
      `SELECT m.id, m.type, m.qty, m.note, m.created_at, p.sku, p.name AS product_name
       FROM stock_movements m
       JOIN products p ON p.id = m.product_id AND p.tenant_id = m.tenant_id
       WHERE m.tenant_id = $1
       ORDER BY m.created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.tenantId, limit, (page - 1) * limit],
    )).rows;
    return { data, total, page, limit };
  });
  res.json(result);
});

// Stok masuk/keluar: catat riwayat + ubah stok dalam SATU transaksi
router.post('/', async (req, res) => {
  const { product_id: productId, type, note } = req.body || {};
  const qty = Number(req.body?.qty);
  if (!productId) throw httpError(400, 'Produk wajib dipilih');
  if (!['IN', 'OUT'].includes(type)) throw httpError(400, 'Jenis harus IN atau OUT');
  if (!Number.isInteger(qty) || qty <= 0) throw httpError(400, 'Jumlah harus bilangan bulat lebih dari 0');

  const result = await withTenant(req.tenantId, async (db) => {
    // FOR UPDATE mengunci baris produk, supaya 2 transaksi bersamaan tidak saling menimpa stok
    const product = (await db.query(
      'SELECT id, name, stock FROM products WHERE id = $1 AND tenant_id = $2 FOR UPDATE',
      [productId, req.tenantId],
    )).rows[0];
    if (!product) throw httpError(404, 'Produk tidak ditemukan');

    const newStock = type === 'IN' ? product.stock + qty : product.stock - qty;
    if (newStock < 0) throw httpError(400, `Stok tidak cukup (stok ${product.name} sekarang ${product.stock})`);

    await db.query(
      'UPDATE products SET stock = $1, updated_at = now() WHERE id = $2 AND tenant_id = $3',
      [newStock, product.id, req.tenantId],
    );
    const movement = (await db.query(
      `INSERT INTO stock_movements (tenant_id, product_id, type, qty, note, created_by)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [req.tenantId, product.id, type, qty, note || null, req.user.sub],
    )).rows[0];
    return { movement, stock: newStock };
  });
  await clearDashboardCache(req.tenantId);
  res.status(201).json(result);
});

module.exports = router;
