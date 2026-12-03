import { wajibPeran } from '@/lib/auth';
import { PageTitle, Pesan } from '@/components/ui';
import ProfilForm from '@/components/ProfilForm';

export default async function ProfilNasabah({ searchParams }) {
  const sp = await searchParams;
  const { supabase, user, profil } = await wajibPeran('nasabah');
  const { data: n } = await supabase.from('nasabah').select('kode_nasabah, no_hp, alamat').eq('profile_id', user.id).single();
  return (
    <div className="space-y-4">
      <PageTitle judul="Edit Profil" sub={n ? `Kode nasabah: ${n.kode_nasabah}` : undefined} />
      <Pesan sp={sp} />
      <ProfilForm kembaliKe="/nasabah/profil" nama={profil.nama} email={user.email} no_hp={n?.no_hp} alamat={n?.alamat} tampilKontak />
    </div>
  );
}
