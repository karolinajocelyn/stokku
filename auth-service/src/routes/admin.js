const express = require('express');
const { pool } = require('../db');
const redis = require('../redis');
const httpError = require('../httpError');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth, requireRole('superadmin')); // konsol milik SaaS provider (kalian)

router.get('/tenants', async (req, res) => {
  const { rows } = await pool.query(`
    SELECT t.id, t.name, t.slug, t.plan, t.status, t.created_at, count(u.id)::int AS user_count
    FROM tenants t LEFT JOIN users u ON u.tenant_id = t.id
    GROUP BY t.id
    ORDER BY t.created_at DESC`);
  res.json(rows);
});

router.patch('/tenants/:id', async (req, res) => {
  const { status, plan } = req.body || {};
  if (status && !['active', 'suspended'].includes(status)) throw httpError(400, 'Status tidak valid');
  if (plan && !['free', 'pro'].includes(plan)) throw httpError(400, 'Paket tidak valid');

  const { rows } = await pool.query(
    `UPDATE tenants SET status = COALESCE($1, status), plan = COALESCE($2, plan)
     WHERE id = $3 RETURNING id, name, slug, plan, status, created_at`,
    [status || null, plan || null, req.params.id],
  );
  if (!rows[0]) throw httpError(404, 'Tenant tidak ditemukan');

  // Tulis ke Redis -> kedua service langsung menolak/menerima toko ini tanpa menunggu login ulang
  await redis.set(`tenant_status:${rows[0].id}`, rows[0].status);
  await redis.set(`tenant_plan:${rows[0].id}`, rows[0].plan);
  res.json(rows[0]);
});

module.exports = router;
