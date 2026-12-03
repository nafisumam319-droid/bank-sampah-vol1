// Aturan bisnis BankSampah (fungsi murni, dipakai di form dan diuji di tests/)
// Catatan: validasi yang sama dijalankan ulang di database (fungsi SQL), jadi ini hanya untuk umpan balik cepat.
import { rupiah } from './format.js';

export const MIN_TARIK_DEFAULT = 20000;
export const ENDAP_DEFAULT = 5000;
export const LABA_DEFAULT = 500;

const bulat2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

export function hitungSubtotal(jumlah, harga) {
  return bulat2(Number(jumlah) * Number(harga));
}
export function totalItem(items) {
  return bulat2(items.reduce((s, it) => s + hitungSubtotal(it.jumlah || 0, it.harga || 0), 0));
}
// Saldo yang masih bisa diajukan (saldo - pengajuan menunggu - saldo endap)
export function maksimalTarik({ saldo, pending = 0, endap = ENDAP_DEFAULT }) {
  return Math.max(0, Number(saldo) - Number(pending) - Number(endap));
}
export function validasiPenarikan({ saldo, pending = 0, jumlah, min = MIN_TARIK_DEFAULT, endap = ENDAP_DEFAULT }) {
  const j = Number(jumlah);
  if (!Number.isFinite(j) || j <= 0) return { ok: false, pesan: 'Masukkan nominal penarikan' };
  if (j < min) return { ok: false, pesan: `Minimal penarikan ${rupiah(min)}` };
  if (Number(saldo) - Number(pending) - j < endap) return { ok: false, pesan: `Saldo yang tersisa minimal ${rupiah(endap)}` };
  return { ok: true, pesan: '' };
}
export function sarankanHargaJual(modal, labaPerSatuan = LABA_DEFAULT) {
  return Number(modal) + Number(labaPerSatuan);
}
// items: [{ jumlah, modal, jual }]
export function hitungPenjualan(items) {
  let modal = 0, jual = 0;
  for (const it of items) {
    modal += Number(it.jumlah) * Number(it.modal);
    jual += Number(it.jumlah) * Number(it.jual);
  }
  return { modal: bulat2(modal), jual: bulat2(jual), laba: bulat2(jual - modal) };
}
