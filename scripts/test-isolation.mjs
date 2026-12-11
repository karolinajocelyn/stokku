// Uji otomatis isolasi data antar tenant.
// Laptop:  node scripts/test-isolation.mjs http://localhost
// VM:      docker run --rm --network host -v "$PWD/scripts:/s" node:20-alpine node /s/test-isolation.mjs http://localhost
const BASE = process.argv[2] || 'http://localhost';
const stamp = Date.now();
let pass = 0;
let fail = 0;

function check(name, ok) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  if (ok) pass += 1; else fail += 1;
}

async function call(path, { token, method = 'GET', body } = {}) {
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  return { status: res.status, data };
}

async function newTenant(label) {
  const key = label.toLowerCase();
  const r = await call('/auth/register-tenant', {
    method: 'POST',
    body: {
      storeName: `Toko ${label} ${stamp}`,
      slug: `toko-${key}-${stamp}`,
      ownerName: `Owner ${label}`,
      email: `owner-${key}-${stamp}@test.id`,
      password: 'rahasia123',
    },
  });
  if (r.status !== 201) throw new Error(`Gagal mendaftarkan toko ${label}: ${JSON.stringify(r.data)}`);
  return r.data;
}

const A = await newTenant('A');
const B = await newTenant('B');
console.log(`Toko A: ${A.tenant.id}\nToko B: ${B.tenant.id}\n`);

const pA = await call('/products', { token: A.token, method: 'POST', body: { name: 'Kue Lapis', sku: 'SKU-001', price: 25000 } });
const pB = await call('/products', { token: B.token, method: 'POST', body: { name: 'Casing HP', sku: 'SKU-001', price: 15000 } });
check('SKU yang sama boleh dipakai di 2 toko berbeda', pA.status === 201 && pB.status === 201);

const listB = await call('/products', { token: B.token });
check('Daftar produk toko B tidak berisi produk toko A', !listB.data.data.some((p) => p.id === pA.data.id));

const idA = pA.data.id;
check('B membaca produk A -> 404', (await call(`/products/${idA}`, { token: B.token })).status === 404);
check('B mengubah produk A -> 404', (await call(`/products/${idA}`, {
  token: B.token, method: 'PUT', body: { name: 'Dibajak', sku: 'X-1', price: 1 },
})).status === 404);
check('B menghapus produk A -> 404', (await call(`/products/${idA}`, { token: B.token, method: 'DELETE' })).status === 404);
check('B menambah stok produk A -> 404', (await call('/stock-movements', {
  token: B.token, method: 'POST', body: { product_id: idA, type: 'IN', qty: 5 },
})).status === 404);

const sneaky = await call('/products', {
  token: B.token, method: 'POST', body: { name: 'Titipan', sku: 'SKU-002', price: 1, tenant_id: A.tenant.id },
});
check('tenant_id di body diabaikan (produk tetap milik B)', sneaky.status === 201 && sneaky.data.tenant_id === B.tenant.id);

const catA = await call('/categories', { token: A.token, method: 'POST', body: { name: 'Kue' } });
const cross = await call('/products', {
  token: B.token, method: 'POST', body: { name: 'Nyasar', sku: 'SKU-003', price: 1, category_id: catA.data.id },
});
check('B tidak bisa memakai kategori milik A (FK komposit)', cross.status === 400);

check('Tanpa token -> 401', (await call('/products')).status === 401);
check('Staf/owner tidak bisa membuka konsol admin -> 403', (await call('/admin/tenants', { token: A.token })).status === 403);

console.log(`\nHasil: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
