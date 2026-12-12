import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './auth.jsx';

const navItems = {
  '/dashboard': ['Dashboard', 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z'],
  '/produk': ['Produk', 'M4 5h16v14H4z M8 9h8 M8 13h5'],
  '/kategori': ['Kategori', 'M4 5h16v14H4z M4 9h16 M9 9v10'],
  '/stok': ['Stok', 'M12 3v18 M5 12h14 M5 7h4 M15 17h4'],
  '/staf': ['Staf', 'M16 20v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M17 8h4 M19 6v4'],
  '/pengaturan': ['Pengaturan toko', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M19 15a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2 2 2 0 0 1-1.4-3.4l.1-.1-1.4-1.4-.1.1A2 2 0 0 1 13 4V3h-2v1a2 2 0 0 1-3.4 1.4l-.1-.1-1.4 1.4.1.1A2 2 0 0 1 4 9H3v2h1a2 2 0 0 1 1.4 3.4l-.1.1 1.4 1.4.1-.1A2 2 0 0 1 10 17v1h2v-1a2 2 0 0 1 3.4-1.4l.1.1 1.4-1.4-.1-.1A2 2 0 0 1 19 15z'],
  '/admin': ['Semua Tenant', 'M3 20h18 M5 20V7l7-4 7 4v13 M9 20v-6h6v6 M9 9h.01 M15 9h.01'],
};

function NavIcon({ path }) {
  return <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>;
}

export default function Layout() {
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, tenant } = session;
  let menu = [['/admin', ...navItems['/admin']]];
  if (user.role !== 'superadmin') {
    menu = ['/dashboard', '/produk', '/kategori', '/stok'].map((path) => [path, ...navItems[path]]);
    if (user.role === 'owner') menu.push(['/staf', ...navItems['/staf']], ['/pengaturan', ...navItems['/pengaturan']]);
  }
  const title = navItems[location.pathname]?.[0] || 'StokKu';

  return (
    <div className={`app-shell ${menuOpen ? 'menu-open' : ''}`}>
      <button className="sidebar-scrim" aria-label="Tutup menu" onClick={() => setMenuOpen(false)} />
      <aside className="sidebar">
        <div className="brand-lockup">
          <strong>StokKu</strong>
          <button className="mobile-close" aria-label="Tutup menu" onClick={() => setMenuOpen(false)}>Tutup</button>
        </div>
        {tenant ? (
          <div className="tenant-switcher">
            <div className="tenant-logo">{tenant.logo_url ? <img src={tenant.logo_url} alt="" /> : tenant.name.slice(0, 1).toUpperCase()}</div>
            <div className="tenant-meta"><strong>{tenant.name}</strong><span>{tenant.slug}</span></div>
            <span className={`plan-pill ${tenant.plan === 'pro' ? 'plan-pro' : ''}`}>{tenant.plan === 'pro' ? 'PRO' : 'FREE'}</span>
          </div>
        ) : null}
        <nav className="side-nav">
          {menu.map(([to, label, icon]) => <NavLink key={to} to={to} title={label} aria-label={label} onClick={() => setMenuOpen(false)}><NavIcon path={icon} /><span className="nav-label">{label}</span></NavLink>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile-row"><button className="logout-button" onClick={() => { logout(); navigate('/login'); }}>Keluar</button></div>
        </div>
      </aside>
      <section className="workspace">
        <header className="topbar"><button className="menu-toggle" aria-label="Buka menu" onClick={() => setMenuOpen(true)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg></button><div className="breadcrumb"><strong>{title}</strong></div></header>
        <main className="content"><Outlet /></main>
      </section>
    </div>
  );
}
