const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../db');
const httpError = require('../httpError');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(auth, requireRole('owner')); // hanya owner yang boleh kelola staf

const COLUMNS = 'id, name, email, role, created_at';

// Setiap query WAJIB memakai "tenant_id = req.tenantId" -> owner hanya melihat user tokonya sendiri
router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM users WHERE tenant_id = $1 ORDER BY created_at`,
    [req.tenantId],
  );
  res.json(rows);
});

router.post('/', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) throw httpError(400, 'Nama, email, dan password wajib diisi');
  if (password.length < 8) throw httpError(400, 'Password minimal 8 karakter');

  // Kuota paket Free: maksimal 3 user per toko (owner ikut dihitung)
  const { plan } = (await pool.query('SELECT plan FROM tenants WHERE id = $1', [req.tenantId])).rows[0];
  if (plan === 'free') {
    const { n } = (await pool.query(
      'SELECT count(*)::int AS n FROM users WHERE tenant_id = $1',
      [req.tenantId],
    )).rows[0];
    if (n >= 3) throw httpError(402, 'Kuota paket Free habis (maks 3 user). Upgrade ke Pro.');
  }

  const hash = await bcrypt.hash(password, 10);
  const { rows } = await pool.query(
    `INSERT INTO users (tenant_id, name, email, password_hash, role)
     VALUES ($1, $2, $3, $4, 'staff') RETURNING ${COLUMNS}`,
    [req.tenantId, name.trim(), email.trim().toLowerCase(), hash],
  );
  res.status(201).json(rows[0]);
});

router.put('/:id', async (req, res) => {
  const { name, password } = req.body || {};
  if (password && password.length < 8) throw httpError(400, 'Password minimal 8 karakter');
  const hash = password ? await bcrypt.hash(password, 10) : null;
  const { rows } = await pool.query(
    `UPDATE users SET name = COALESCE($1, name), password_hash = COALESCE($2, password_hash)
     WHERE id = $3 AND tenant_id = $4 RETURNING ${COLUMNS}`,
    [name ? name.trim() : null, hash, req.params.id, req.tenantId],
  );
  if (!rows[0]) throw httpError(404, 'User tidak ditemukan');
  res.json(rows[0]);
});

router.delete('/:id', async (req, res) => {
  if (req.params.id === req.user.sub) throw httpError(400, 'Tidak bisa menghapus akun sendiri');
  const { rowCount } = await pool.query(
    "DELETE FROM users WHERE id = $1 AND tenant_id = $2 AND role = 'staff'",
    [req.params.id, req.tenantId],
  );
  if (!rowCount) throw httpError(404, 'User tidak ditemukan');
  res.status(204).end();
});

module.exports = router;
