import { useCallback, useEffect, useState } from 'react';
import { api, tanggal } from '../api.js';

const EMPTY = { product_id: '', type: 'IN', qty: '', note: '' };
const PER_PAGE = 10;

export default function Stock() {
  const [products, setProducts] = useState([]);
  const [history, setHistory] = useState({ data: [], total: 0 });
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadProducts = useCallback(async () => {
    const r = await api('/products?limit=100');
    setProducts(r.data);
  }, []);

  const loadHistory = useCallback(async () => {
    setHistory(await api(`/stock-movements?page=${page}&limit=${PER_PAGE}`));
  }, [page]);

  useEffect(() => { loadProducts().catch((e) => setError(e.message)); }, [loadProducts]);
  useEffect(() => { loadHistory().catch((e) => setError(e.message)); }, [loadHistory]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const r = await api('/stock-movements', { method: 'POST', body: { ...form, qty: Number(form.qty) } });
      setMessage(`Tersimpan. Stok sekarang: ${r.stock}`);
      setForm(EMPTY);
      loadProducts();
      loadHistory();
    } catch (err) {
      setError(err.message);
    }
  }

  const pages = Math.max(Math.ceil(history.total / PER_PAGE), 1);

  return (
    <>
      <h2>Stok Masuk / Keluar</h2>
      {error && <div className="error">{error}</div>}
      {message && <div className="ok">{message}</div>}
      <div className="card">
        <form className="inline" onSubmit={submit}>
          <label>Produk
            <select value={form.product_id} required onChange={(e) => setForm({ ...form, product_id: e.target.value })}>
              <option value="">Pilih produk</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.sku} - {p.name} (stok {p.stock})</option>)}
            </select>
          </label>
          <label>Jenis
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="IN">Masuk</option>
              <option value="OUT">Keluar</option>
            </select>
          </label>
          <label>Jumlah<input type="number" min="1" value={form.qty} required
            onChange={(e) => setForm({ ...form, qty: e.target.value })} /></label>
          <label>Catatan<input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
          <button>Simpan</button>
        </form>
      </div>
      <div className="card">
        <h3>Riwayat</h3>
        <table>
          <thead><tr><th>Waktu</th><th>Produk</th><th>Jenis</th><th>Jumlah</th><th>Catatan</th></tr></thead>
          <tbody>
            {history.data.map((m) => (
              <tr key={m.id}>
                <td>{tanggal(m.created_at)}</td>
                <td>{m.sku} - {m.product_name}</td>
                <td><span className={`tag ${m.type === 'IN' ? 'in' : 'out'}`}>{m.type === 'IN' ? 'Masuk' : 'Keluar'}</span></td>
                <td>{m.qty}</td>
                <td>{m.note || '-'}</td>
              </tr>
            ))}
            {history.data.length === 0 && <tr><td colSpan="5" className="muted">Belum ada transaksi.</td></tr>}
          </tbody>
        </table>
        <div className="pager">
          <button className="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Sebelumnya</button>
          <span>Halaman {page} / {pages}</span>
          <button className="secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Berikutnya</button>
        </div>
      </div>
    </>
  );
}
