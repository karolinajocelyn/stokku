// Satu-satunya pintu frontend ke backend. Token JWT otomatis ditempel di setiap request.
export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch(`/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // Token kedaluwarsa atau toko disuspend -> keluarkan user
    const suspended = res.status === 403 && /suspend/i.test(data.error || '');
    if ((res.status === 401 && token) || suspended) {
      localStorage.removeItem('token');
      window.dispatchEvent(new CustomEvent('logout', { detail: data.error }));
    }
    throw new Error(data.error || `Permintaan gagal (${res.status})`);
  }
  return data;
}

export const rupiah = (n) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(n) || 0);

export const tanggal = (d) =>
  new Date(d).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
