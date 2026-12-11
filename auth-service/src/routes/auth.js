const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../db');
const redis = require('../redis');
const httpError = require('../httpError');
const { auth } = require('../middleware/auth');
const { signToken, publicUser, publicTenant } = require('../helpers');

const router = express.Router();

// TENANT PROVISIONING: toko baru mendaftar sendiri (self-service sign-up)
router.post('/register-tenant', async (req, res) => {
  const { storeName, slug, ownerName, email, password } = req.body || {};
  if (!storeName || !slug || !ownerName || !email || !password) {
    throw httpError(400, 'Semua field wajib diisi');
  }
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) {
    throw httpError(400, 'Alamat toko hanya boleh huruf kecil, angka, dan tanda strip (3-40 karakter)');
  }
  if (password.length < 8) throw httpError(400, 'Password minimal 8 karakter');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // 1 baris di tabel tenants = 1 toko (tenant) baru
    const tenant = (await client.query(
      'INSERT INTO tenants (name, slug) VALUES ($1, $2) RETURNING *',
      [storeName.trim(), slug],
    )).rows[0];
    const hash = await bcrypt.hash(password, 10); // password tidak pernah disimpan apa adanya
    const user = (await client.query(
      `INSERT INTO users (tenant_id, name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, 'owner') RETURNING *`,
      [tenant.id, ownerName.trim(), email.trim().toLowerCase(), hash],
    )).rows[0];
    await client.query('COMMIT');

    await redis.set(`tenant_status:${tenant.id}`, tenant.status);
    await redis.set(`tenant_plan:${tenant.id}`, tenant.plan);
    res.status(201).json({ token: signToken(user, tenant), user: publicUser(user), tenant: publicTenant(tenant) });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) throw httpError(400, 'Email dan password wajib diisi');

  const user = (await pool.query('SELECT * FROM users WHERE email = $1', [email.trim().toLowerCase()])).rows[0];
  // Pesan sengaja umum, supaya penyerang tidak tahu email mana yang terdaftar
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw httpError(401, 'Email atau password salah');
  }

  let tenant = null;
  if (user.tenant_id) {
    tenant = (await pool.query('SELECT * FROM tenants WHERE id = $1', [user.tenant_id])).rows[0];
    if (tenant.status === 'suspended') throw httpError(403, 'Toko ini sedang disuspend oleh admin');
  }
  res.json({ token: signToken(user, tenant), user: publicUser(user), tenant: publicTenant(tenant) });
});

router.get('/me', auth, async (req, res) => {
  const user = (await pool.query('SELECT * FROM users WHERE id = $1', [req.user.sub])).rows[0];
  if (!user) throw httpError(401, 'User tidak ditemukan, silakan login ulang');
  const tenant = user.tenant_id
    ? (await pool.query('SELECT * FROM tenants WHERE id = $1', [user.tenant_id])).rows[0]
    : null;
  res.json({ user: publicUser(user), tenant: publicTenant(tenant) });
});

module.exports = router;
