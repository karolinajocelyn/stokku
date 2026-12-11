import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { homeFor, useAuth } from '../auth.jsx';

export default function Login() {
  const { session, saveLogin, notice } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (session) return <Navigate to={homeFor(session.user.role)} replace />;

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await api('/auth/login', { method: 'POST', body: form });
      saveLogin(data);
      navigate(homeFor(data.user.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page card">
      <h2>Masuk ke StokKu</h2>
      {notice && <div className="error">{notice}</div>}
      {error && <div className="error">{error}</div>}
      <form onSubmit={submit}>
        <label>Email
          <input type="email" value={form.email} required
            onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label>Password
          <input type="password" value={form.password} required
            onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>
        <button disabled={busy}>{busy ? 'Memproses...' : 'Masuk'}</button>
      </form>
      <p className="muted">Belum punya toko? <Link to="/daftar">Daftarkan toko</Link></p>
    </div>
  );
}
