import { wajibPeran } from '@/lib/auth';
import PanelLayout from '@/components/PanelLayout';

const MENU = [
  { href: '/nasabah/dashboard', label: 'Dashboard' },
  { href: '/nasabah/harga', label: 'Harga Sampah' },
  { href: '/nasabah/riwayat-setoran', label: 'Riwayat Setoran' },
  { href: '/nasabah/penarikan', label: 'Penarikan' },
  { href: '/nasabah/profil', label: 'Edit Profil' },
];

export default async function Layout({ children }) {
  const { profil } = await wajibPeran('nasabah');
  return (
    <PanelLayout nama={profil.nama} peran="Nasabah" menu={MENU}>
      {children}
    </PanelLayout>
  );
}
