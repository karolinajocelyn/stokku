import { useEffect, useState } from 'react';
import { api, rupiah } from '../api.js';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/dashboard').then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="error">{error}</div>;
  if (!data) return <p>Memuat...</p>;

  return (
    <>
      <h2>Dashboard</h2>
      <p className="muted">{data.cached ? 'Data dari cache Redis (maks. 60 detik)' : 'Data langsung dari database'}</p>
      <div className="grid">
        <div className="stat"><div className="label">Jumlah produk</div><div className="value">{data.totalProducts}</div></div>
        <div className="stat"><div className="label">Jumlah kategori</div><div className="value">{data.totalCategories}</div></div>
        <div className="stat"><div className="label">Nilai stok</div><div className="value">{rupiah(data.totalStockValue)}</div></div>
        <div className="stat"><div className="label">Transaksi stok hari ini</div><div className="value">{data.movementsToday}</div></div>
      </div>
      <div className="card">
        <h3>Stok menipis (5 atau kurang)</h3>
        {data.lowStock.length === 0 ? <p className="muted">Semua stok aman.</p> : (
          <table>
            <thead><tr><th>SKU</th><th>Produk</th><th>Stok</th></tr></thead>
            <tbody>
              {data.lowStock.map((p) => (
                <tr key={p.id}><td>{p.sku}</td><td>{p.name}</td><td>{p.stock}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
