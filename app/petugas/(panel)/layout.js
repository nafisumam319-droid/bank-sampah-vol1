import { wajibPeran } from '@/lib/auth';
import PanelLayout from '@/components/PanelLayout';

const MENU = [
  { href: '/petugas/dashboard', label: 'Dashboard' },
  { href: '/petugas/data-nasabah', label: 'Data Nasabah' },
  { href: '/petugas/jenis-sampah', label: 'Jenis Sampah' },
  { href: '/petugas/setoran', label: 'Setoran' },
  { href: '/petugas/penarikan', label: 'Penarikan' },
  { href: '/petugas/penjualan', label: 'Penjualan Pengepul' },
  { href: '/petugas/kas', label: 'Kas Operasional' },
  { href: '/petugas/laporan', label: 'Laporan' },
  { href: '/petugas/profil', label: 'Edit Profil' },
];

export default async function Layout({ children }) {
  const { profil } = await wajibPeran('petugas');
  return (
    <PanelLayout nama={profil.nama} peran="Petugas" menu={MENU}>
      {children}
    </PanelLayout>
  );
}
