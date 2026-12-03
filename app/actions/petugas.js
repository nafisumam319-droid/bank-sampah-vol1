'use server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { bacaCsvNasabah } from '@/lib/csv';
import { kembali, teks, angka } from './util';

const NAS = '/petugas/data-nasabah';
const JENIS = '/petugas/jenis-sampah';
const TARIK = '/petugas/penarikan';
const KAS = '/petugas/kas';

// ---------- Data nasabah ----------
export async function tambahNasabah(formData) {
  const nama = teks(formData, 'nama');
  const no_hp = teks(formData, 'no_hp');
  if (!nama || !no_hp) kembali(NAS, { error: 'Nama dan No. HP wajib diisi' });
  const supabase = await createClient();
  const { error } = await supabase
    .from('nasabah')
    .insert({ nama, no_hp, email: teks(formData, 'email') || null, alamat: teks(formData, 'alamat') || null });
  if (error) kembali(NAS, { error: error.message });
  revalidatePath(NAS);
  kembali(NAS, { ok: 'Nasabah baru ditambahkan (kode dibuat otomatis, saldo Rp0)' });
}

export async function ubahNasabah(formData) {
  const id = teks(formData, 'id');
  const nama = teks(formData, 'nama');
  if (!id || !nama) kembali(NAS, { error: 'Nama wajib diisi' });
  const data = { nama, no_hp: teks(formData, 'no_hp') || null, alamat: teks(formData, 'alamat') || null };
  if (teks(formData, 'punya_akun') !== '1') data.email = teks(formData, 'email') || null; // email akun login tidak diubah
  const supabase = await createClient();
  const { error } = await supabase.from('nasabah').update(data).eq('id', id);
  if (error) kembali(NAS, { error: error.message });
  revalidatePath(NAS);
  kembali(NAS, { ok: 'Data nasabah diperbarui' });
}

export async function setAktifNasabah(formData) {
  const id = teks(formData, 'id');
  const aktif = teks(formData, 'aktif') === '1';
  const supabase = await createClient();
  if (!aktif) {
    const { data: n } = await supabase.from('nasabah').select('saldo').eq('id', id).single();
    if (n && Number(n.saldo) > 0) {
      kembali(NAS, { error: 'Nasabah masih memiliki saldo. Gunakan "Tutup rekening" di menu Penarikan agar saldo diserahkan lebih dulu.' });
    }
  }
  const { error } = await supabase.from('nasabah').update({ aktif }).eq('id', id);
  if (error) kembali(NAS, { error: error.message });
  revalidatePath(NAS);
  kembali(NAS, { ok: aktif ? 'Nasabah diaktifkan kembali' : 'Nasabah dinonaktifkan (riwayat tetap tersimpan)' });
}

// Dipanggil dari komponen ImporCsv. Mengembalikan ringkasan hasil.
export async function imporNasabah(teksCsv) {
  const { valid, tidakValid } = bacaCsvNasabah(teksCsv);
  if (valid.length === 0) return { error: 'Tidak ada baris valid untuk diimpor', tidakValid };
  const supabase = await createClient();
  let masuk = 0;
  for (let i = 0; i < valid.length; i += 100) {
    const potong = valid.slice(i, i + 100);
    const { error } = await supabase.from('nasabah').insert(potong);
    if (error) return { error: `Gagal pada baris ${i + 1}-${i + potong.length}: ${error.message}`, masuk, tidakValid };
    masuk += potong.length;
  }
  revalidatePath(NAS);
  return { ok: `${masuk} nasabah berhasil diimpor`, masuk, tidakValid };
}

// ---------- Jenis sampah ----------
export async function simpanJenis(formData) {
  const nama_sampah = teks(formData, 'nama_sampah');
  const satuan = teks(formData, 'satuan');
  const harga = angka(formData, 'harga');
  if (!nama_sampah) kembali(JENIS, { error: 'Nama sampah wajib diisi' });
  if (!['kg', 'liter'].includes(satuan)) kembali(JENIS, { error: 'Satuan harus kg atau liter' });
  if (!(harga > 0)) kembali(JENIS, { error: 'Harga harus lebih dari 0' });
  const supabase = await createClient();
  const { error } = await supabase.from('jenis_sampah').insert({ nama_sampah, satuan, harga_per_satuan: harga });
  if (error) kembali(JENIS, { error: /duplicate|unique/i.test(error.message) ? 'Nama sampah sudah ada' : error.message });
  revalidatePath(JENIS);
  kembali(JENIS, { ok: 'Jenis sampah ditambahkan' });
}

export async function ubahJenis(formData) {
  const id = teks(formData, 'id');
  const nama_sampah = teks(formData, 'nama_sampah');
  const harga = angka(formData, 'harga');
  if (!nama_sampah) kembali(JENIS, { error: 'Nama sampah wajib diisi' });
  if (!(harga > 0)) kembali(JENIS, { error: 'Harga harus lebih dari 0' });
  const supabase = await createClient();
  const { error } = await supabase.from('jenis_sampah').update({ nama_sampah, harga_per_satuan: harga }).eq('id', id);
  if (error) kembali(JENIS, { error: error.message });
  revalidatePath(JENIS);
  kembali(JENIS, { ok: 'Harga diperbarui. Perubahan hanya berlaku untuk setoran berikutnya.' });
}

export async function setAktifJenis(formData) {
  const id = teks(formData, 'id');
  const aktif = teks(formData, 'aktif') === '1';
  const supabase = await createClient();
  const { error } = await supabase.from('jenis_sampah').update({ aktif }).eq('id', id);
  if (error) kembali(JENIS, { error: error.message });
  revalidatePath(JENIS);
  kembali(JENIS, { ok: aktif ? 'Jenis sampah diaktifkan' : 'Jenis sampah dinonaktifkan' });
}

// ---------- Setoran ----------
export async function simpanSetoran(nasabahId, items) {
  if (!nasabahId) return { error: 'Pilih nasabah terlebih dahulu' };
  const bersih = (items || [])
    .map((it) => ({ jenis_sampah_id: Number(it.jenisId), jumlah: Number(it.jumlah) }))
    .filter((it) => it.jenis_sampah_id && it.jumlah > 0);
  if (bersih.length === 0) return { error: 'Isi minimal satu item dengan jumlah lebih dari 0' };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('simpan_setoran', { p_nasabah_id: Number(nasabahId), p_items: bersih });
  if (error) return { error: error.message };
  revalidatePath('/petugas/setoran');
  revalidatePath('/petugas/dashboard');
  return { ok: 'Setoran berhasil disimpan', id: data };
}

// ---------- Penarikan ----------
export async function prosesPenarikan(formData) {
  const id = Number(teks(formData, 'id'));
  const setuju = teks(formData, 'setuju') === '1';
  const supabase = await createClient();
  const { error } = await supabase.rpc('proses_penarikan', { p_id: id, p_setuju: setuju });
  if (error) kembali(TARIK, { error: error.message });
  revalidatePath(TARIK);
  revalidatePath('/petugas/dashboard');
  kembali(TARIK, { ok: setuju ? 'Penarikan dikonfirmasi. Saldo nasabah sudah dikurangi.' : 'Pengajuan ditolak.' });
}

export async function penarikanLangsung(formData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc('simpan_penarikan', {
    p_nasabah_id: Number(teks(formData, 'nasabah_id')),
    p_jumlah: angka(formData, 'jumlah'),
    p_keterangan: teks(formData, 'keterangan') || null,
  });
  if (error) kembali(TARIK, { error: error.message });
  revalidatePath(TARIK);
  kembali(TARIK, { ok: 'Penarikan tercatat. Serahkan uang tunai kepada nasabah.' });
}

export async function tutupRekening(formData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc('tutup_rekening', {
    p_nasabah_id: Number(teks(formData, 'nasabah_id')),
    p_keterangan: teks(formData, 'keterangan') || null,
  });
  if (error) kembali(TARIK, { error: error.message });
  revalidatePath(TARIK);
  revalidatePath(NAS);
  kembali(TARIK, { ok: 'Rekening ditutup: seluruh saldo diserahkan dan nasabah dinonaktifkan.' });
}

// ---------- Penjualan ke pengepul & kas ----------
export async function simpanPenjualan(namaPengepul, items) {
  if (!namaPengepul || !namaPengepul.trim()) return { error: 'Nama pengepul wajib diisi' };
  const bersih = (items || [])
    .map((it) => ({ jenis_sampah_id: Number(it.jenisId), jumlah: Number(it.jumlah), harga_jual: Number(it.hargaJual) }))
    .filter((it) => it.jenis_sampah_id && it.jumlah > 0);
  if (bersih.length === 0) return { error: 'Isi minimal satu item dengan jumlah lebih dari 0' };
  const supabase = await createClient();
  const { error } = await supabase.rpc('simpan_penjualan', { p_nama_pengepul: namaPengepul.trim(), p_items: bersih });
  if (error) return { error: error.message };
  revalidatePath('/petugas/penjualan');
  revalidatePath(KAS);
  revalidatePath('/petugas/dashboard');
  return { ok: 'Penjualan tersimpan. Laba otomatis masuk ke kas operasional.' };
}

export async function catatKasKeluar(formData) {
  const sumber = teks(formData, 'sumber');
  const nominal = angka(formData, 'nominal');
  if (!sumber) kembali(KAS, { error: 'Sumber/keperluan wajib diisi' });
  if (!(nominal > 0)) kembali(KAS, { error: 'Nominal harus lebih dari 0' });
  const supabase = await createClient();
  const { error } = await supabase.rpc('catat_kas_keluar', { p_sumber: sumber, p_nominal: nominal, p_keterangan: teks(formData, 'keterangan') || null });
  if (error) kembali(KAS, { error: error.message });
  revalidatePath(KAS);
  kembali(KAS, { ok: 'Pengeluaran kas tercatat' });
}
