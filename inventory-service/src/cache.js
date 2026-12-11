const redis = require('./redis');

// Lapis isolasi 4: key cache SELALU diberi prefix tenant, jadi cache toko A tidak pernah tampil di toko B
const dashboardKey = (tenantId) => `tenant:${tenantId}:dashboard`;
const clearDashboardCache = (tenantId) => redis.del(dashboardKey(tenantId));

module.exports = { dashboardKey, clearDashboardCache };
