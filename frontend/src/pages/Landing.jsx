import { Link, Navigate } from 'react-router-dom';
import { homeFor, useAuth } from '../auth.jsx';

export default function Landing() {
  const { session } = useAuth();
  if (session) return <Navigate to={homeFor(session.user.role)} replace />;

  return (
    <div className="hero">
      <h1>StokKu</h1>
      <p>
        Catat produk dan stok toko Anda langsung dari browser. Tanpa instalasi, tanpa server sendiri.
        Satu aplikasi untuk banyak toko, dan data setiap toko terpisah dengan aman.
      </p>
      <div className="buttons">
        <Link className="primary" to="/daftar">Daftarkan Toko</Link>
        <Link className="plain" to="/login">Masuk</Link>
      </div>
    </div>
  );
}
