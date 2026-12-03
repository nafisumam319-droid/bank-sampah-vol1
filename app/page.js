import { redirect } from 'next/navigation';
import { ambilPengguna } from '@/lib/auth';

// Mengarahkan pengguna ke dashboard sesuai perannya
export default async function Beranda() {
  const { user, profil } = await ambilPengguna();
  if (!user || !profil) redirect('/login');
  redirect(profil.role === 'petugas' ? '/petugas/dashboard' : '/nasabah/dashboard');
}
