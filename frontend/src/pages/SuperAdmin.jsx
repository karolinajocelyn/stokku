import { useCallback, useEffect, useState } from 'react';
import { api, tanggal } from '../api.js';

export default function SuperAdmin() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setRows(await api('/admin/tenants'));
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function update(t, body) {
    setError('');
    try {
      await api(`/admin/tenants/${t.id}`, { method: 'PATCH', body });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      <h2>Semua Tenant (Konsol SaaS Provider)</h2>
      {error && <div className="error">{error}</div>}
      <div className="card">
        <p className="muted">Total {rows.length} toko memakai 1 aplikasi dan 1 database yang sama.</p>
        <table>
          <thead><tr><th>Toko</th><th>Slug</th><th>User</th><th>Daftar</th><th>Paket</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id}>
                <td>{t.name}</td>
                <td>{t.slug}</td>
                <td>{t.user_count}</td>
                <td>{tanggal(t.created_at)}</td>
                <td>
                  <select value={t.plan} onChange={(e) => update(t, { plan: e.target.value })}>
                    <option value="free">Free</option>
                    <option value="pro">Pro</option>
                  </select>
                </td>
                <td><span className={`tag ${t.status === 'active' ? 'in' : 'out'}`}>{t.status}</span></td>
                <td>
                  {t.status === 'active'
                    ? <button className="danger" onClick={() => update(t, { status: 'suspended' })}>Suspend</button>
                    : <button onClick={() => update(t, { status: 'active' })}>Aktifkan</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
