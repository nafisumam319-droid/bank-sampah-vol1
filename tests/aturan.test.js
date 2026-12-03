import test from 'node:test';
import assert from 'node:assert/strict';
import { validasiPenarikan, maksimalTarik, totalItem, hitungSubtotal, hitungPenjualan, sarankanHargaJual } from '../lib/aturan.js';
import { bacaCsvNasabah } from '../lib/csv.js';
import { rupiah } from '../lib/format.js';

// Skenario sama dengan Tabel 2.12 dan 2.14 pada dokumen rancangan
test('penarikan di bawah minimal ditolak (saldo 60.000, tarik 19.999)', () => {
  assert.equal(validasiPenarikan({ saldo: 60000, jumlah: 19999 }).ok, false);
});
test('penarikan tepat minimal diterima (60.000, tarik 20.000)', () => {
  assert.equal(validasiPenarikan({ saldo: 60000, jumlah: 20000 }).ok, true);
});
test('saldo sisa 4.999 ditolak (24.999, tarik 20.000)', () => {
  const r = validasiPenarikan({ saldo: 24999, jumlah: 20000 });
  assert.equal(r.ok, false);
  assert.match(r.pesan, /tersisa minimal/);
});
test('saldo sisa tepat 5.000 diterima (25.000, tarik 20.000)', () => {
  assert.equal(validasiPenarikan({ saldo: 25000, jumlah: 20000 }).ok, true);
});
test('kasus manual book acuan: saldo 21.000 tarik 18.000 ditolak', () => {
  assert.equal(validasiPenarikan({ saldo: 21000, jumlah: 18000 }).ok, false);
});
test('penarikan maksimal 55.000 diterima, 56.000 ditolak (saldo 60.000)', () => {
  assert.equal(maksimalTarik({ saldo: 60000 }), 55000);
  assert.equal(validasiPenarikan({ saldo: 60000, jumlah: 55000 }).ok, true);
  assert.equal(validasiPenarikan({ saldo: 60000, jumlah: 56000 }).ok, false);
});
test('dua pengajuan menunggu: pengajuan kedua ditolak (60.000, menunggu 30.000, tarik 30.000)', () => {
  assert.equal(validasiPenarikan({ saldo: 60000, pending: 30000, jumlah: 30000 }).ok, false);
});
test('nominal kosong atau nol ditolak', () => {
  assert.equal(validasiPenarikan({ saldo: 60000, jumlah: 0 }).ok, false);
  assert.equal(validasiPenarikan({ saldo: 60000, jumlah: NaN }).ok, false);
});
test('maksimal tarik tidak pernah negatif', () => {
  assert.equal(maksimalTarik({ saldo: 3000 }), 0);
});
test('contoh setoran Tabel 2.11 = 45.000 (termasuk jelantah per liter)', () => {
  const items = [
    { jumlah: 10, harga: 1500 }, { jumlah: 2, harga: 3000 },
    { jumlah: 1.5, harga: 8000 }, { jumlah: 3, harga: 4000 },
  ];
  assert.equal(totalItem(items), 45000);
  assert.equal(hitungSubtotal(3, 4000), 12000);
});
test('contoh penjualan Tabel 2.13: laba 112.500', () => {
  const r = hitungPenjualan([
    { jumlah: 100, modal: 1500, jual: sarankanHargaJual(1500) },
    { jumlah: 60, modal: 3000, jual: sarankanHargaJual(3000) },
    { jumlah: 40, modal: 4000, jual: sarankanHargaJual(4000) },
    { jumlah: 25, modal: 4000, jual: sarankanHargaJual(4000) },
  ]);
  assert.equal(r.laba, 112500);
});
test('format rupiah', () => {
  assert.equal(rupiah(60000), 'Rp60.000');
  assert.equal(rupiah(0), 'Rp0');
});
test('impor CSV: baris judul dilewati, baris salah dilaporkan', () => {
  const { valid, tidakValid } = bacaCsvNasabah('nama,email,no_hp,alamat\nSiti,siti@mail.com,0812,"RT 1, RW 2"\n,x@y.com,0,a\nBudi,salah-email,0813,b\nAni,,0814,');
  assert.equal(valid.length, 2);
  assert.equal(valid[0].alamat, 'RT 1, RW 2');
  assert.equal(valid[1].email, null);
  assert.equal(tidakValid.length, 2);
});
