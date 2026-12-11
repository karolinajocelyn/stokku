// Pesan ramah untuk pelanggaran UNIQUE, berdasarkan nama constraint di database
const uniqueMessages = {
  tenants_slug_key: 'Alamat toko (slug) sudah dipakai toko lain',
  users_email_key: 'Email sudah terdaftar',
  categories_tenant_id_name_key: 'Nama kategori sudah ada di toko ini',
  products_tenant_id_sku_key: 'SKU sudah dipakai produk lain di toko ini',
};

// Express mengenali error handler dari 4 parameternya, jadi "next" harus tetap ditulis
// eslint-disable-next-line no-unused-vars
module.exports = (err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Format JSON tidak valid' });
  }
  if (err.status) {
    return res.status(err.status).json({ error: err.message });
  }
  switch (err.code) { // kode error PostgreSQL
    case '23505':
      return res.status(409).json({ error: uniqueMessages[err.constraint] || 'Data duplikat' });
    case '23503':
      return res.status(400).json({ error: 'Data terkait tidak ditemukan di toko ini' });
    case '23514':
      return res.status(400).json({ error: 'Nilai tidak valid' });
    case '22P02':
      return res.status(400).json({ error: 'Format data tidak valid' });
    default:
      console.error(err);
      return res.status(500).json({ error: 'Terjadi kesalahan di server' });
  }
};
