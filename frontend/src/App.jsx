import { Navigate, Route, Routes } from 'react-router-dom';
import { homeFor, useAuth } from './auth.jsx';
import Layout from './Layout.jsx';
import Landing from './pages/Landing.jsx';
import Register from './pages/Register.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Products from './pages/Products.jsx';
import Categories from './pages/Categories.jsx';
import Stock from './pages/Stock.jsx';
import Staff from './pages/Staff.jsx';
import Settings from './pages/Settings.jsx';
import SuperAdmin from './pages/SuperAdmin.jsx';

// Melindungi halaman: harus login, dan role harus sesuai
function Protected({ roles, children }) {
  const { session, loading } = useAuth();
  if (loading) return <p className="center">Memuat...</p>;
  if (!session) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(session.user.role)) return <Navigate to={homeFor(session.user.role)} replace />;
  return children;
}

const TOKO = ['owner', 'staff'];

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/daftar" element={<Register />} />
      <Route path="/login" element={<Login />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route path="/dashboard" element={<Protected roles={TOKO}><Dashboard /></Protected>} />
        <Route path="/produk" element={<Protected roles={TOKO}><Products /></Protected>} />
        <Route path="/kategori" element={<Protected roles={TOKO}><Categories /></Protected>} />
        <Route path="/stok" element={<Protected roles={TOKO}><Stock /></Protected>} />
        <Route path="/staf" element={<Protected roles={['owner']}><Staff /></Protected>} />
        <Route path="/pengaturan" element={<Protected roles={['owner']}><Settings /></Protected>} />
        <Route path="/admin" element={<Protected roles={['superadmin']}><SuperAdmin /></Protected>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
