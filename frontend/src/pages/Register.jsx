import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';

const toSlug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ storeName: '', slug: '', ownerName: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/auth/register-tenant', { method: 'POST', body: form });
      navigate('/', {
        replace: true,
        state: { notice: 'Akun dan toko berhasil dibuat. Silakan pilih Masuk untuk login.' },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page card">
      <h2>Daftarkan Toko Baru</h2>
      {error && <div className="error">{error}</div>}
      <form onSubmit={submit}>
        <label>Nama toko
          <input value={form.storeName} required
            onChange={(e) => setForm({ ...form, storeName: e.target.value, slug: toSlug(e.target.value) })} />
        </label>
        <label>Alamat toko (slug)
          <input value={form.slug} onChange={set('slug')} required />
        </label>
        <label>Nama pemilik
          <input value={form.ownerName} onChange={set('ownerName')} required />
        </label>
        <label>Email
          <input type="email" value={form.email} onChange={set('email')} required />
        </label>
        <label>Password (min. 8 karakter)
          <input type="password" value={form.password} onChange={set('password')} required minLength={8} />
        </label>
        <button disabled={busy}>{busy ? 'Memproses...' : 'Daftar'}</button>
      </form>
      <p className="muted">Sudah punya akun? <Link to="/login">Masuk</Link></p>
    </div>
  );
}
