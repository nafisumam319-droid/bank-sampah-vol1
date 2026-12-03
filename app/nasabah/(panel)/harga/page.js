import { wajibPeran } from '@/lib/auth';
import { rupiah, tanggal } from '@/lib/format';
import { PageTitle, BannerJadwal } from '@/components/ui';

export default async function HargaSampah() {
  const { supabase } = await wajibPeran('nasabah');
  const { data: jenis } = await supabase.from('jenis_sampah').select('id, nama_sampah, satuan, harga_per_satuan, updated_at').eq('aktif', true).order('id');
  const terbaru = (jenis || []).reduce((m, j) => (j.updated_at > m ? j.updated_at : m), '');
  return (
    <div className="space-y-4">
      <PageTitle judul="Harga Beli Sampah" sub={`Harga dapat berubah sewaktu-waktu.${terbaru ? ` Diperbarui ${tanggal(terbaru)}.` : ''}`} />
      <div className="card">
        <table className="tabel">
          <thead><tr><th>Jenis sampah</th><th>Harga beli</th><th>Satuan</th></tr></thead>
          <tbody>
            {(jenis || []).map((j) => (
              <tr key={j.id}><td>{j.nama_sampah}</td><td className="font-semibold">{rupiah(j.harga_per_satuan)}</td><td>{j.satuan}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <BannerJadwal />
    </div>
  );
}
