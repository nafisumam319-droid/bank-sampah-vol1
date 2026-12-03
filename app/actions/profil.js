'use server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { kembali, teks, pathAman } from './util';

export async function ubahProfil(formData) {
  const dari = pathAman(teks(formData, 'kembali'), '/nasabah/profil');
  const nama = teks(formData, 'nama');
  const supabase = await createClient();
  const { error } = await supabase.rpc('ubah_profil', {
    p_nama: nama,
    p_no_hp: teks(formData, 'no_hp') || null,
    p_alamat: teks(formData, 'alamat') || null,
  });
  if (error) kembali(dari, { error: error.message });
  revalidatePath('/', 'layout');
  kembali(dari, { ok: 'Profil berhasil disimpan' });
}

export async function gantiPassword(formData) {
  const dari = pathAman(teks(formData, 'kembali'), '/nasabah/profil');
  const baru = String(formData.get('baru') ?? '');
  const ulang = String(formData.get('ulang') ?? '');
  if (baru.length < 8) kembali(dari, { error: 'Password baru minimal 8 karakter' });
  if (baru !== ulang) kembali(dari, { error: 'Pengulangan password tidak sama' });
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: baru });
  if (error) kembali(dari, { error: error.message });
  kembali(dari, { ok: 'Password berhasil diganti' });
}
