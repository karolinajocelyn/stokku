const express = require('express');
const { withTenant } = require('../db');
const redis = require('../redis');
const { auth, requireTenant } = require('../middleware/auth');
const { dashboardKey } = require('../cache');

const router = express.Router();
router.use(auth, requireTenant);

router.get('/', async (req, res) => {
  const key = dashboardKey(req.tenantId);

  // Cek cache dulu (Performance: caching dengan Redis)
  const cached = await redis.get(key);
  if (cached) return res.json({ ...JSON.parse(cached), cached: true });

  const t = req.tenantId;
  const data = await withTenant(t, async (db) => {
    const summary = (await db.query(
      `SELECT count(*)::int AS total_products, COALESCE(sum(price * stock), 0)::float AS total_value
       FROM products WHERE tenant_id = $1`,
      [t],
    )).rows[0];
    const categories = (await db.query(
      'SELECT count(*)::int AS n FROM categories WHERE tenant_id = $1',
      [t],
    )).rows[0].n;
    const today = (await db.query(
      "SELECT count(*)::int AS n FROM stock_movements WHERE tenant_id = $1 AND created_at >= date_trunc('day', now())",
      [t],
    )).rows[0].n;
    const lowStock = (await db.query(
      'SELECT id, sku, name, stock FROM products WHERE tenant_id = $1 AND stock <= 5 ORDER BY stock, name LIMIT 10',
      [t],
    )).rows;
    return {
      totalProducts: summary.total_products,
      totalCategories: categories,
      totalStockValue: summary.total_value,
      movementsToday: today,
      lowStock,
    };
  });

  await redis.set(key, JSON.stringify(data), { EX: 60 }); // simpan 60 detik
  res.json({ ...data, cached: false });
});

module.exports = router;
