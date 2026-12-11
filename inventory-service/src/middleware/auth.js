const jwt = require('jsonwebtoken');
const redis = require('../redis');
const httpError = require('../httpError');

// Lapis isolasi 1 & 2: identitas tenant HANYA diambil dari JWT yang sudah diverifikasi.
async function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw httpError(401, 'Sesi tidak valid, silakan login ulang');
  }

  if (payload.tenant_id) {
    // Status & paket dibaca dari Redis agar perubahan oleh superadmin langsung berlaku
    const [status, plan] = await Promise.all([
      redis.get(`tenant_status:${payload.tenant_id}`),
      redis.get(`tenant_plan:${payload.tenant_id}`),
    ]);
    if (status === 'suspended') throw httpError(403, 'Toko ini sedang disuspend oleh admin');
    req.plan = plan || payload.plan;
  }

  req.user = payload;
  req.tenantId = payload.tenant_id; // JANGAN PERNAH ambil tenant_id dari body/query/URL
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) throw httpError(403, 'Anda tidak punya akses ke fitur ini');
    next();
  };
}

function requireTenant(req, res, next) {
  if (!req.tenantId) throw httpError(403, 'Fitur ini hanya untuk akun toko');
  next();
}

module.exports = { auth, requireRole, requireTenant };
