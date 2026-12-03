'use server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

// Dipanggil dari form penarikan nasabah. Aturan dicek ulang di fungsi database.
export async function ajukanPenarikan(jumlah) {
  const nominal = Number(jumlah);
  if (!Number.isFinite(nominal) || nominal <= 0) return { error: 'Nominal tidak valid' };
  const supabase = await createClient();
  const { error } = await supabase.rpc('ajukan_penarikan', { p_jumlah: nominal });
  if (error) return { error: error.message };
  revalidatePath('/nasabah/penarikan');
  revalidatePath('/nasabah/dashboard');
  return { ok: 'Pengajuan terkirim. Ambil uang tunai saat jadwal setor.' };
}
