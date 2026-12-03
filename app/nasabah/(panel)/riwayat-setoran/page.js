import { wajibPeran } from '@/lib/auth';
import { rupiah, angka, tanggal, hariIni, bulanLalu, awalHari, akhirHari } from '@/lib/format';
import { PageTitle, Kosong } from '@/components/ui';

export default async function RiwayatSetoran({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await wajibPeran('nasabah');
  const dari = sp?.dari || bulanLalu(3);
  const sampai = sp?.sampai || hariIni();
  // RLS memastikan hanya setoran milik nasabah yang login yang terbaca
  const { data: setoran } = await supabase
    .from('setoran')
    .select('id, kode_setoran, tanggal, total_nilai, detail_setoran(id, jumlah, harga_per_satuan, subtotal, jenis_sampah(nama_sampah, satuan))')
    .gte('tanggal', awalHari(dari))
    .lte('tanggal', akhirHari(sampai))
    .order('tanggal', { ascending: false });
  const baris = (setoran || []).flatMap((s) => (s.detail_setoran || []).map((d) => ({ ...d, kode: s.kode_setoran, tanggal: s.tanggal })));

  return (
    <div className="space-y-4">
      <PageTitle judul="Riwayat Setoran" sub="Hanya menampilkan transaksi milik Anda." />
      <form className="card flex flex-wrap items-end gap-3">
        <div><label className="label" htmlFor="dari">Dari tanggal</label><input id="dari" name="dari" type="date" defaultValue={dari} className="input" /></div>
        <div><label className="label" htmlFor="sampai">Sampai tanggal</label><input id="sampai" name="sampai" type="date" defaultValue={sampai} className="input" /></div>
        <button type="submit" className="btn-primary">Tampilkan</button>
      </form>
      <div className="card">
        {baris.length === 0 ? <Kosong>Belum ada setoran pada periode ini</Kosong> : (
          <table className="tabel">
            <thead><tr><th>Tanggal</th><th>Kode</th><th>Rincian</th><th>Harga satuan</th><th className="text-right">Nominal</th></tr></thead>
            <tbody>
              {baris.map((b) => (
                <tr key={b.id}>
                  <td className="whitespace-nowrap">{tanggal(b.tanggal)}</td>
                  <td className="whitespace-nowrap text-xs text-gray-500">{b.kode}</td>
                  <td>{b.jenis_sampah?.nama_sampah} {angka(b.jumlah)} {b.jenis_sampah?.satuan}</td>
                  <td className="whitespace-nowrap">{rupiah(b.harga_per_satuan)}</td>
                  <td className="whitespace-nowrap text-right font-semibold">{rupiah(b.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
