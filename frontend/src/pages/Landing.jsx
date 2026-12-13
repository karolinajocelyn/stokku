import { Link, Navigate, useLocation } from 'react-router-dom';
import { homeFor, useAuth } from '../auth.jsx';

export default function Landing() {
  const { session } = useAuth();
  const { state } = useLocation();
  if (session) return <Navigate to={homeFor(session.user.role)} replace />;

  return (
    <div className="hero">
      <h1>StokKu</h1>
      <p>
        Catat produk dan stok toko Anda langsung dari browser. Tanpa instalasi, tanpa server sendiri.
        Satu aplikasi untuk banyak toko, dan data setiap toko terpisah dengan aman.
      </p>
      {state?.notice && <div className="ok hero-notice" role="status">{state.notice}</div>}
      <div className="buttons">
        <Link className="primary" to="/daftar">Daftarkan Toko</Link>
        <Link className="plain" to="/login">Masuk</Link>
      </div>
    </div>
  );
}
