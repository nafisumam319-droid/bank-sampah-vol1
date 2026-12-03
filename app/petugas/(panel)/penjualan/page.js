import { wajibPeran, ambilPengaturan } from '@/lib/auth';
import { rupiah, tanggal } from '@/lib/format';
import { PageTitle, Kosong } from '@/components/ui';
import FormPenjualan from '@/components/FormPenjualan';

export default async function Penjualan() {
  const { supabase } = await wajibPeran('petugas');
  const atur = await ambilPengaturan(supabase);
  const [{ data: jenis }, { data: stokData }, { data: riwayat }] = await Promise.all([
    supabase.from('jenis_sampah').select('id, nama_sampah, satuan, harga_per_satuan').order('id'),
    supabase.from('stok_sampah').select('id, stok'),
    supabase.from('penjualan_pengepul').select('id, kode_penjualan, tanggal, nama_pengepul, total_jual, laba').order('tanggal', { ascending: false }).limit(10),
  ]);
  const petaStok = Object.fromEntries((stokData || []).map((s) => [s.id, Number(s.stok)]));
  const stok = (jenis || []).map((j) => ({ id: j.id, nama: j.nama_sampah, satuan: j.satuan, harga: Number(j.harga_per_satuan), stok: petaStok[j.id] ?? 0 })).filter((s) => s.stok > 0);

  return (
    <div className="space-y-4">
      <PageTitle judul="Penjualan ke Pengepul" sub={`Dicatat tiap 2 minggu. Saran harga jual = harga beli + ${rupiah(atur.laba)} per kg/liter.`} />
      {stok.length === 0 ? <div className="card"><Kosong>Belum ada stok untuk dijual. Stok berasal dari setoran nasabah.</Kosong></div> : <FormPenjualan stok={stok} laba={atur.laba} />}
      <div className="card">
        <h2 className="mb-2 text-sm font-bold">Riwayat penjualan</h2>
        {(riwayat || []).length === 0 ? <Kosong>Belum ada penjualan.</Kosong> : (
          <table className="tabel">
            <thead><tr><th>Tanggal</th><th>Kode</th><th>Pengepul</th><th>Total jual</th><th>Laba</th></tr></thead>
            <tbody>
              {riwayat.map((r) => (
                <tr key={r.id}>
                  <td>{tanggal(r.tanggal)}</td><td className="text-xs text-gray-500">{r.kode_penjualan}</td><td>{r.nama_pengepul}</td>
                  <td>{rupiah(r.total_jual)}</td><td className="font-semibold text-brand">{rupiah(r.laba)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
