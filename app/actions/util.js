import { redirect } from 'next/navigation';

// Kembali ke halaman dengan pesan sukses/galat di URL. Catatan: redirect() melempar,
// jadi jangan dipanggil di dalam try/catch.
export function kembali(path, params = {}) {
  const q = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v != null && v !== ''))).toString();
  redirect(q ? `${path}?${q}` : path);
}
export const teks = (fd, nama) => String(fd.get(nama) ?? '').trim();
export const angka = (fd, nama) => Number(String(fd.get(nama) ?? '').replace(',', '.'));
// Hanya izinkan kembali ke halaman internal aplikasi
export function pathAman(p, cadangan) {
  return typeof p === 'string' && /^\/(nasabah|petugas)\/[a-z-]+$/.test(p) ? p : cadangan;
}
