import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

export default function Categories() {
  const [rows, setRows] = useState([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setRows(await api('/categories'));
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Jalankan aksi, tampilkan error kalau gagal, lalu muat ulang daftar
  async function run(action) {
    setError('');
    try {
      await action();
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  function add(e) {
    e.preventDefault();
    run(async () => {
      await api('/categories', { method: 'POST', body: { name } });
      setName('');
    });
  }

  function rename(c) {
    const newName = window.prompt('Nama kategori baru', c.name);
    if (newName) run(() => api(`/categories/${c.id}`, { method: 'PUT', body: { name: newName } }));
  }

  function remove(c) {
    if (window.confirm(`Hapus kategori "${c.name}"?`)) run(() => api(`/categories/${c.id}`, { method: 'DELETE' }));
  }

  return (
    <>
      <h2>Kategori</h2>
      {error && <div className="error">{error}</div>}
      <div className="card">
        <form className="inline" onSubmit={add}>
          <label>Nama kategori<input value={name} required onChange={(e) => setName(e.target.value)} /></label>
          <button>Tambah</button>
        </form>
      </div>
      <div className="card">
        <table>
          <thead><tr><th>Nama</th><th>Jumlah produk</th><th></th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.product_count}</td>
                <td className="actions">
                  <button className="secondary" onClick={() => rename(c)}>Ubah</button>
                  <button className="danger" onClick={() => remove(c)}>Hapus</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan="3" className="muted">Belum ada kategori.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
