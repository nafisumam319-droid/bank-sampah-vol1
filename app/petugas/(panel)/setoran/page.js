import { wajibPeran } from '@/lib/auth';
import { PageTitle } from '@/components/ui';
import FormSetoran from '@/components/FormSetoran';

export default async function Setoran() {
  const { supabase } = await wajibPeran('petugas');
  const [{ data: nasabah }, { data: jenis }] = await Promise.all([
    supabase.from('nasabah').select('id, kode_nasabah, nama, saldo').eq('aktif', true).order('kode_nasabah'),
    supabase.from('jenis_sampah').select('id, nama_sampah, satuan, harga_per_satuan').eq('aktif', true).order('id'),
  ]);
  return (
    <div className="space-y-4">
      <PageTitle judul="Transaksi Setoran" sub="Catat sampah yang disetor nasabah. Nilai dihitung otomatis dari jumlah dan harga satuan." />
      <FormSetoran nasabah={nasabah || []} jenis={jenis || []} />
    </div>
  );
}
