// Membuat error dengan kode HTTP, contoh: throw httpError(404, 'Produk tidak ditemukan')
module.exports = (status, message) => Object.assign(new Error(message), { status });
