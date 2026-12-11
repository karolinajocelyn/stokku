const express = require('express');
const os = require('os');
const { pool } = require('./db');
const redis = require('./redis');

const app = express();
app.use(express.json({ limit: '1mb' }));
// Header ini menunjukkan container mana yang melayani request (berguna saat demo)
app.use((req, res, next) => {
  res.set('X-Served-By', os.hostname());
  next();
});

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'auth', host: os.hostname() }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/tenant', require('./routes/tenant'));
app.use('/api/admin', require('./routes/admin'));

app.use((req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan' }));
app.use(require('./errorHandler'));

async function start() {
  await redis.connect();
  // Sinkronkan status & paket semua tenant ke Redis (kalau Redis baru restart, isinya kosong)
  const { rows } = await pool.query('SELECT id, status, plan FROM tenants');
  for (const t of rows) {
    await redis.set(`tenant_status:${t.id}`, t.status);
    await redis.set(`tenant_plan:${t.id}`, t.plan);
  }
  app.listen(3000, () => console.log('auth-service berjalan di port 3000'));
}

start().catch((err) => {
  console.error('Gagal start:', err.message);
  process.exit(1); // Docker akan menyalakan ulang container (restart: unless-stopped)
});
