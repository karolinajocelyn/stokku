import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

const EMPTY = { name: '', email: '', password: '' };

export default function Staff() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setRows(await api('/users'));
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function add(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/users', { method: 'POST', body: form });
      setForm(EMPTY);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(u) {
    if (!window.confirm(`Hapus akun ${u.name}?`)) return;
    try {
      await api(`/users/${u.id}`, { method: 'DELETE' });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h2>Staf Toko</h2>
      {error && <div className="error">{error}</div>}
      <div className="card">
        <form className="inline" onSubmit={add}>
          <label>Nama<input value={form.name} required onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label>Email<input type="email" value={form.email} required
            onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
          <label>Password<input type="password" minLength={8} value={form.password} required
            onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
          <button>Tambah staf</button>
        </form>
        <p className="muted">Paket Free: maksimal 3 user per toko (termasuk pemilik).</p>
      </div>
      <div className="card">
        <table>
          <thead><tr><th>Nama</th><th>Email</th><th>Role</th><th></th></tr></thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>{u.role === 'staff' && <button className="danger" onClick={() => remove(u)}>Hapus</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
