import { wajibPeran } from '@/lib/auth';
import { rupiah, tanggal } from '@/lib/format';
import { PageTitle, Pesan, Stat, Badge, Kosong } from '@/components/ui';
import { catatKasKeluar } from '@/app/actions/petugas';

export default async function Kas({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await wajibPeran('petugas');
  const [{ data: ringkas }, { data: semua }, { data: riwayat }] = await Promise.all([
    supabase.from('saldo_kas').select('saldo').single(),
    supabase.from('kas_operasional').select('jenis, nominal'),
    supabase.from('kas_operasional').select('id, tanggal, jenis, sumber, nominal, keterangan, penjualan_pengepul(kode_penjualan)').order('tanggal', { ascending: false }).limit(30),
  ]);
  const masuk = (semua || []).filter((k) => k.jenis === 'masuk').reduce((s, k) => s + Number(k.nominal), 0);
  const keluar = (semua || []).filter((k) => k.jenis === 'keluar').reduce((s, k) => s + Number(k.nominal), 0);

  return (
    <div className="space-y-4">
      <PageTitle judul="Kas Operasional" sub="Laba penjualan masuk otomatis; pengeluaran dicatat manual oleh petugas." />
      <Pesan sp={sp} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Saldo kas" value={rupiah(ringkas?.saldo ?? 0)} hijau />
        <Stat label="Total masuk" value={rupiah(masuk)} />
        <Stat label="Total keluar" value={rupiah(keluar)} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="card overflow-x-auto">
          {(riwayat || []).length === 0 ? <Kosong>Belum ada catatan kas.</Kosong> : (
            <table className="tabel">
              <thead><tr><th>Tanggal</th><th>Kode</th><th>Sumber</th><th>Jenis</th><th className="text-right">Nominal</th></tr></thead>
              <tbody>
                {riwayat.map((k) => (
                  <tr key={k.id}>
                    <td className="whitespace-nowrap">{tanggal(k.tanggal)}</td>
                    <td className="text-xs text-gray-500">{k.penjualan_pengepul?.kode_penjualan || '-'}</td>
                    <td>{k.sumber}{k.keterangan ? <span className="block text-xs text-gray-500">{k.keterangan}</span> : null}</td>
                    <td><Badge nada={k.jenis === 'masuk' ? 'hijau' : 'merah'}>{k.jenis === 'masuk' ? 'Masuk' : 'Keluar'}</Badge></td>
                    <td className="whitespace-nowrap text-right font-semibold">{k.jenis === 'keluar' ? '-' : '+'}{rupiah(k.nominal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <form action={catatKasKeluar} className="card h-fit space-y-3">
          <h2 className="text-sm font-bold">Catat pengeluaran</h2>
          <div><label className="label" htmlFor="sumber">Sumber / keperluan *</label><input id="sumber" name="sumber" required placeholder="mis. Beli karung" className="input" /></div>
          <div><label className="label" htmlFor="nominal">Nominal (Rp) *</label><input id="nominal" name="nominal" type="number" min="1" step="1" required className="input" /></div>
          <div><label className="label" htmlFor="keterangan">Keterangan</label><input id="keterangan" name="keterangan" className="input" /></div>
          <button className="btn-primary" type="submit">Simpan</button>
          <p className="text-xs text-gray-500">Pengeluaran tidak boleh melebihi saldo kas.</p>
        </form>
      </div>
    </div>
  );
}
