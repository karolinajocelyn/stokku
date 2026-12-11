const jwt = require('jsonwebtoken');

// Isi JWT: siapa user-nya, tenant mana, role apa, paket apa. Berlaku 1 jam.
function signToken(user, tenant) {
  return jwt.sign(
    { sub: user.id, tenant_id: user.tenant_id, role: user.role, plan: tenant ? tenant.plan : null },
    process.env.JWT_SECRET,
    { expiresIn: '1h' },
  );
}

// Data yang aman dikirim ke browser (password_hash TIDAK ikut)
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, tenant_id: u.tenant_id });

const publicTenant = (t) => (t ? {
  id: t.id,
  name: t.name,
  slug: t.slug,
  plan: t.plan,
  status: t.status,
  logo_url: t.logo_url,
  primary_color: t.primary_color,
} : null);

module.exports = { signToken, publicUser, publicTenant };
