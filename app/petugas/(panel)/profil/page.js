import { wajibPeran } from '@/lib/auth';
import { PageTitle, Pesan } from '@/components/ui';
import ProfilForm from '@/components/ProfilForm';

export default async function ProfilPetugas({ searchParams }) {
  const sp = await searchParams;
  const { user, profil } = await wajibPeran('petugas');
  return (
    <div className="space-y-4">
      <PageTitle judul="Edit Profil" />
      <Pesan sp={sp} />
      <ProfilForm kembaliKe="/petugas/profil" nama={profil.nama} email={user.email} />
    </div>
  );
}
