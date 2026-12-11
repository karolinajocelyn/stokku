// Membuat akun superadmin. Jalankan: docker compose exec auth node src/seed.js
const bcrypt = require('bcryptjs');
const { pool } = require('./db');

(async () => {
  const email = (process.env.SUPERADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.SUPERADMIN_PASSWORD;
  if (!email || !password) throw new Error('Isi SUPERADMIN_EMAIL dan SUPERADMIN_PASSWORD di file .env');

  const hash = await bcrypt.hash(password, 10);
  await pool.query(
    `INSERT INTO users (tenant_id, name, email, password_hash, role)
     VALUES (NULL, 'Super Admin', $1, $2, 'superadmin')
     ON CONFLICT (email) DO NOTHING`,
    [email, hash],
  );
  console.log('Akun superadmin siap:', email);
  await pool.end();
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
