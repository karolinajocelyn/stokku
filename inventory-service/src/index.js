const express = require('express');
const os = require('os');
const redis = require('./redis');

const app = express();
app.use(express.json({ limit: '1mb' }));
// Header ini menunjukkan replika mana yang melayani request (bukti load balancing)
app.use((req, res, next) => {
  res.set('X-Served-By', os.hostname());
  next();
});

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'inventory', host: os.hostname() }));
app.get('/api/ping', (req, res) => res.json({ host: os.hostname() }));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/products', require('./routes/products'));
app.use('/api/stock-movements', require('./routes/stock'));
app.use('/api/dashboard', require('./routes/dashboard'));

app.use((req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan' }));
app.use(require('./errorHandler'));

async function start() {
  await redis.connect();
  app.listen(3000, () => console.log(`inventory-service (${os.hostname()}) berjalan di port 3000`));
}

start().catch((err) => {
  console.error('Gagal start:', err.message);
  process.exit(1);
});
