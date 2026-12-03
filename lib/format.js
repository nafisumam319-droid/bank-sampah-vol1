// Fungsi format tampilan (Rupiah, angka, tanggal WIB)
export function rupiah(n) {
  const v = Number(n ?? 0);
  const teks = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Math.abs(v));
  return (v < 0 ? '-' : '') + 'Rp' + teks;
}
export function angka(n) {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(Number(n ?? 0));
}
export function tanggal(d) {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });
}
export function tanggalJam(d) {
  if (!d) return '-';
  return new Date(d).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
}
// YYYY-MM-DD menurut WIB
export function hariIni() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });
}
export function awalBulan() {
  return hariIni().slice(0, 8) + '01';
}
export function bulanLalu(n) {
  const [y, m, d] = hariIni().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 - n, d));
  return dt.toISOString().slice(0, 10);
}
// Batas waktu untuk filter (zona WIB)
export function awalHari(tgl) { return `${tgl}T00:00:00+07:00`; }
export function akhirHari(tgl) { return `${tgl}T23:59:59+07:00`; }
