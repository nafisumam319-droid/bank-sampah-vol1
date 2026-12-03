import Link from 'next/link';
import { wajibPeran } from '@/lib/auth';
import { rupiah, angka, tanggal, awalBulan, hariIni, awalHari, akhirHari } from '@/lib/format';
import { PageTitle, Stat, Badge, Kosong } from '@/components/ui';
import PrintButton from '@/components/PrintButton';

export default async function Laporan({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await wajibPeran('petugas');
  const dari = sp?.dari || awalBulan();
  const sampai = sp?.sampai || hariIni();
  const jenis = sp?.jenis || 'semua';
  const q = (sp?.q || '').replace(/[,()%]/g, ' ').trim();
  const dalam = (kueri) => kueri.gte('tanggal', awalHari(dari)).lte('tanggal', akhirHari(sampai));

  let setoran = [], tarik = [], jual = [];
  if (jenis === 'semua' || jenis === 'setoran') {
    let k = supabase.from('setoran').select('id, kode_setoran, tanggal, total_nilai, nasabah!inner(nama, kode_nasabah), detail_setoran(jumlah, jenis_sampah(nama_sampah, satuan))').order('tanggal', { ascending: false });
    if (q) k = k.or(`nama.ilike.%${q}%,kode_nasabah.ilike.%${q}%`, { referencedTable: 'nasabah' });
    ({ data: setoran } = await dalam(k));
  }
  if (jenis === 'semua' || jenis === 'penarikan') {
    let k = supabase.from('penarikan').select('id, kode_penarikan, tanggal, jumlah, nasabah!inner(nama, kode_nasabah)').eq('status', 'selesai').order('tanggal', { ascending: false });
    if (q) k = k.or(`nama.ilike.%${q}%,kode_nasabah.ilike.%${q}%`, { referencedTable: 'nasabah' });
    ({ data: tarik } = await dalam(k));
  }
  if ((jenis === 'semua' || jenis === 'penjualan') && !q) {
    ({ data: jual } = await dalam(supabase.from('penjualan_pengepul').select('id, kode_penjualan, tanggal, nama_pengepul, total_jual, laba').order('tanggal', { ascending: false })));
  }

  const kg = (setoran || []).flatMap((s) => s.detail_setoran || []).filter((d) => d.jenis_sampah?.satuan === 'kg').reduce((t, d) => t + Number(d.jumlah), 0);
  const liter = (setoran || []).flatMap((s) => s.detail_setoran || []).filter((d) => d.jenis_sampah?.satuan === 'liter').reduce((t, d) => t + Number(d.jumlah), 0);
  const totSetoran = (setoran || []).reduce((t, s) => t + Number(s.total_nilai), 0);
  const totTarik = (tarik || []).reduce((t, p) => t + Number(p.jumlah), 0);

  const baris = [
    ...(setoran || []).map((s) => ({ id: 's' + s.id, tanggal: s.tanggal, kode: s.kode_setoran, nasabah: `${s.nasabah?.nama} (${s.nasabah?.kode_nasabah})`, jenis: 'Setoran', nada: 'hijau',
      rincian: (s.detail_setoran || []).map((d) => `${d.jenis_sampah?.nama_sampah} ${angka(d.jumlah)} ${d.jenis_sampah?.satuan}`).join(', '), nominal: `+${rupiah(s.total_nilai)}`, nota: `/petugas/nota/setoran/${s.id}` })),
    ...(tarik || []).map((p) => ({ id: 'p' + p.id, tanggal: p.tanggal, kode: p.kode_penarikan, nasabah: `${p.nasabah?.nama} (${p.nasabah?.kode_nasabah})`, jenis: 'Penarikan', nada: 'kuning', rincian: 'Penarikan tunai', nominal: `-${rupiah(p.jumlah)}`, nota: `/petugas/nota/penarikan/${p.id}` })),
    ...(jual || []).map((j) => ({ id: 'j' + j.id, tanggal: j.tanggal, kode: j.kode_penjualan, nasabah: '-', jenis: 'Penjualan', nada: 'abu', rincian: `Pengepul: ${j.nama_pengepul} (laba ${rupiah(j.laba)})`, nominal: rupiah(j.total_jual) })),
  ].sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));

  return (
    <div className="space-y-4">
      <div className="hidden print:block"><div className="text-lg font-bold">BankSampah - Laporan Transaksi</div><div className="text-xs">Periode {tanggal(dari)} s.d. {tanggal(sampai)}</div></div>
      <div className="no-print"><PageTitle judul="Laporan Transaksi" sub="Rekap setoran, penarikan, dan penjualan berdasarkan rentang tanggal." /></div>
      <form className="no-print card flex flex-wrap items-end gap-3">
        <div><label className="label" htmlFor="dari">Dari tanggal</label><input id="dari" name="dari" type="date" defaultValue={dari} className="input" /></div>
        <div><label className="label" htmlFor="sampai">Sampai tanggal</label><input id="sampai" name="sampai" type="date" defaultValue={sampai} className="input" /></div>
        <div><label className="label" htmlFor="jenis">Jenis</label>
          <select id="jenis" name="jenis" defaultValue={jenis} className="input"><option value="semua">Semua</option><option value="setoran">Setoran</option><option value="penarikan">Penarikan</option><option value="penjualan">Penjualan</option></select></div>
        <div><label className="label" htmlFor="q">Nasabah</label><input id="q" name="q" defaultValue={q} placeholder="nama / kode" className="input" /></div>
        <button type="submit" className="btn-primary">Tampilkan</button>
        <PrintButton className="btn-outline">Cetak laporan / PDF</PrintButton>
      </form>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Total sampah" value={`${angka(kg)} kg${liter > 0 ? ` + ${angka(liter)} liter` : ''}`} />
        <Stat label="Total setoran" value={rupiah(totSetoran)} hijau />
        <Stat label="Total penarikan" value={rupiah(totTarik)} />
      </div>
      <div className="card overflow-x-auto">
        {baris.length === 0 ? <Kosong>Tidak ada transaksi pada filter ini.</Kosong> : (
          <table className="tabel">
            <thead><tr><th>Tanggal</th><th>Kode</th><th>Nasabah</th><th>Jenis</th><th>Rincian</th><th className="text-right">Nominal</th><th className="no-print">Nota</th></tr></thead>
            <tbody>
              {baris.map((b) => (
                <tr key={b.id}>
                  <td className="whitespace-nowrap">{tanggal(b.tanggal)}</td><td className="text-xs text-gray-500">{b.kode}</td><td>{b.nasabah}</td>
                  <td><Badge nada={b.nada}>{b.jenis}</Badge></td><td>{b.rincian}</td>
                  <td className="whitespace-nowrap text-right font-semibold">{b.nominal}</td>
                  <td className="no-print">{b.nota ? <Link href={b.nota} target="_blank" className="link-aksi">Cetak</Link> : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
