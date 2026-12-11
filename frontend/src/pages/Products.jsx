import { useCallback, useEffect, useState } from 'react';
import { api, rupiah } from '../api.js';

const EMPTY = { name: '', sku: '', price: '', category_id: '' };
const PER_PAGE = 10;

export default function Products() {
  const [list, setList] = useState({ data: [], total: 0 });
  const [categories, setCategories] = useState([]);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setList(await api(`/products?search=${encodeURIComponent(search)}&page=${page}&limit=${PER_PAGE}`));
    } catch (e) {
      setError(e.message);
    }
  }, [search, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { api('/categories').then(setCategories).catch(() => {}); }, []);

  async function submit(e) {
    e.preventDefault();
    setError('');
    const body = { ...form, price: Number(form.price), category_id: form.category_id || null };
    try {
      if (editingId) await api(`/products/${editingId}`, { method: 'PUT', body });
      else await api('/products', { method: 'POST', body });
      setForm(EMPTY);
      setEditingId(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  function edit(p) {
    setEditingId(p.id);
    setForm({ name: p.name, sku: p.sku, price: String(p.price), category_id: p.category_id || '' });
  }

  async function remove(p) {
    if (!window.confirm(`Hapus produk "${p.name}"? Riwayat stoknya juga ikut terhapus.`)) return;
    try {
      await api(`/products/${p.id}`, { method: 'DELETE' });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const pages = Math.max(Math.ceil(list.total / PER_PAGE), 1);

  return (
    <>
      <h2>Produk</h2>
      {error && <div className="error">{error}</div>}

      <div className="card">
        <h3>{editingId ? 'Edit produk' : 'Tambah produk'}</h3>
        <form className="inline" onSubmit={submit}>
          <label>SKU<input value={form.sku} required onChange={(e) => setForm({ ...form, sku: e.target.value })} /></label>
          <label>Nama<input value={form.name} required onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label>Harga (Rp)<input type="number" min="0" value={form.price} required
            onChange={(e) => setForm({ ...form, price: e.target.value })} /></label>
          <label>Kategori
            <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
              <option value="">(tanpa kategori)</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <button>{editingId ? 'Simpan' : 'Tambah'}</button>
          {editingId && <button type="button" className="secondary"
            onClick={() => { setEditingId(null); setForm(EMPTY); }}>Batal</button>}
        </form>
        <p className="muted">Stok awal 0. Tambah stok lewat menu Stok.</p>
      </div>

      <div className="card">
        <form className="inline" onSubmit={(e) => { e.preventDefault(); setPage(1); setSearch(query); }}>
          <input placeholder="Cari nama atau SKU" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button className="secondary">Cari</button>
        </form>
        <table>
          <thead><tr><th>SKU</th><th>Nama</th><th>Kategori</th><th>Harga</th><th>Stok</th><th></th></tr></thead>
          <tbody>
            {list.data.map((p) => (
              <tr key={p.id}>
                <td>{p.sku}</td>
                <td>{p.name}</td>
                <td>{p.category_name || '-'}</td>
                <td>{rupiah(p.price)}</td>
                <td>{p.stock}</td>
                <td className="actions">
                  <button className="secondary" onClick={() => edit(p)}>Edit</button>
                  <button className="danger" onClick={() => remove(p)}>Hapus</button>
                </td>
              </tr>
            ))}
            {list.data.length === 0 && <tr><td colSpan="6" className="muted">Belum ada produk.</td></tr>}
          </tbody>
        </table>
        <div className="pager">
          <button className="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Sebelumnya</button>
          <span>Halaman {page} / {pages} ({list.total} produk)</span>
          <button className="secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Berikutnya</button>
        </div>
      </div>
    </>
  );
}
