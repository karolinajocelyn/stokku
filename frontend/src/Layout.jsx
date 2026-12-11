import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from './auth.jsx';

export default function Layout() {
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  const { user, tenant } = session;

  let menu = [['/admin', 'Semua Tenant']];
  if (user.role !== 'superadmin') {
    menu = [['/dashboard', 'Dashboard'], ['/produk', 'Produk'], ['/kategori', 'Kategori'], ['/stok', 'Stok']];
    if (user.role === 'owner') menu.push(['/staf', 'Staf'], ['/pengaturan', 'Pengaturan Toko']);
  }

  return (
    <div className="app">
      <header className="navbar">
        <div className="brand">
          {tenant?.logo_url && <img src={tenant.logo_url} alt="" />}
          <strong>{tenant ? tenant.name : 'StokKu Super Admin'}</strong>
          {tenant && <span className="badge">{tenant.plan === 'pro' ? 'PRO' : 'FREE'}</span>}
        </div>
        <nav>
          {menu.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
        </nav>
        <div className="who">
          {user.name} ({user.role})
          <button className="link" onClick={() => { logout(); navigate('/login'); }}>Keluar</button>
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
