import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export async function ambilPengguna() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profil: null };
  const { data: profil } = await supabase.from('profiles').select('id, nama, role').eq('id', user.id).single();
  return { supabase, user, profil };
}

// Memastikan pengguna login dengan peran yang benar ('nasabah' atau 'petugas')
export async function wajibPeran(peran) {
  const { supabase, user, profil } = await ambilPengguna();
  if (!user || !profil) redirect('/login');
  if (profil.role !== peran) redirect('/');
  return { supabase, user, profil };
}

// Ambil nilai aturan dari tabel pengaturan
export async function ambilPengaturan(supabase) {
  const { data } = await supabase.from('pengaturan').select('kunci, nilai');
  const p = Object.fromEntries((data || []).map((r) => [r.kunci, Number(r.nilai)]));
  return {
    min: p.min_penarikan ?? 20000,
    endap: p.saldo_endap ?? 5000,
    laba: p.laba_per_satuan ?? 500,
  };
}
