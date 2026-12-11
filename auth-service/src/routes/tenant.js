const express = require('express');
const { pool } = require('../db');
const httpError = require('../httpError');
const { auth, requireRole, requireTenant } = require('../middleware/auth');
const { publicTenant } = require('../helpers');

const router = express.Router();
router.use(auth, requireTenant);

// Pengaturan per tenant (nama, logo, warna) = bukti "configurable per tenant" (SaaS Maturity Model)
router.get('/settings', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM tenants WHERE id = $1', [req.tenantId]);
  res.json(publicTenant(rows[0]));
});

router.put('/settings', requireRole('owner'), async (req, res) => {
  const { name, logo_url, primary_color } = req.body || {};
  if (primary_color && !/^#[0-9a-fA-F]{6}$/.test(primary_color)) {
    throw httpError(400, 'Format warna harus #RRGGBB');
  }
  const { rows } = await pool.query(
    `UPDATE tenants SET name = COALESCE($1, name), logo_url = $2,
            primary_color = COALESCE($3, primary_color)
     WHERE id = $4 RETURNING *`,
    [name ? name.trim() : null, logo_url || null, primary_color || null, req.tenantId],
  );
  res.json(publicTenant(rows[0]));
});

module.exports = router;
