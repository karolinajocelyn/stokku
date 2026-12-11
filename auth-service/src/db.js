const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

// Menjalankan fn di dalam 1 transaksi yang sudah "ditandai" milik tenant tertentu.
// set_config(..., true) = berlaku LOKAL untuk transaksi ini saja, sehingga koneksi
// yang dikembalikan ke pool tidak membawa tenant_id ke request berikutnya.
// Row-Level Security di PostgreSQL membaca nilai app.tenant_id ini.
async function withTenant(tenantId, fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.tenant_id', $1, true)", [tenantId]);
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, withTenant };
