import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

export default function Settings() {
  const { session, setTenant } = useAuth();
  const t = session.tenant;
  const [form, setForm] = useState({ name: t.name, logo_url: t.logo_url || '', primary_color: t.primary_color });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const updated = await api('/tenant/settings', { method: 'PUT', body: form });
      setTenant(updated); // navbar & warna tema langsung berubah
      setMessage('Pengaturan toko tersimpan.');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h2>Pengaturan Toko</h2>
      {error && <div className="error">{error}</div>}
      {message && <div className="ok">{message}</div>}
      <div className="card">
        <form className="inline" onSubmit={submit}>
          <label>Nama toko<input value={form.name} required onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label>URL logo<input value={form.logo_url} placeholder="https://..."
            onChange={(e) => setForm({ ...form, logo_url: e.target.value })} /></label>
          <label>Warna tema<input type="color" value={form.primary_color}
            onChange={(e) => setForm({ ...form, primary_color: e.target.value })} /></label>
          <button>Simpan</button>
        </form>
        <p className="muted">
          Alamat toko: <strong>{t.slug}</strong> · Paket: <strong>{t.plan === 'pro' ? 'Pro' : 'Free'}</strong>.
          Perubahan di sini hanya berlaku untuk toko ini.
        </p>
      </div>
    </>
  );
}
