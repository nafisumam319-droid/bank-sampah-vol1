import Link from 'next/link';
import { wajibPeran, ambilPengaturan } from '@/lib/auth';
import { maksimalTarik } from '@/lib/aturan';
import { rupiah, angka, tanggalJam } from '@/lib/format';
import { PageTitle, Stat, Badge, BadgeStatus, BannerJadwal, Kosong } from '@/components/ui';

export default async function DashboardNasabah() {
  const { supabase, user } = await wajibPeran('nasabah');
  const { data: n } = await supabase.from('nasabah').select('id, kode_nasabah, nama, saldo').eq('profile_id', user.id).single();
  if (!n) {
    return <div className="card text-sm text-red-700">Data nasabah belum tersedia untuk akun ini. Hubungi petugas.</div>;
  }
  const atur = await ambilPengaturan(supabase);
  const [{ data: setoran }, { data: tarik }, { data: detail }, { data: menunggu }] = await Promise.all([
    supabase.from('setoran').select('id, tanggal, total_nilai, detail_setoran(jumlah, jenis_sampah(nama_sampah, satuan))').eq('nasabah_id', n.id).order('tanggal', { ascending: false }).limit(5),
    supabase.from('penarikan').select('id, tanggal, jumlah, status').eq('nasabah_id', n.id).order('tanggal', { ascending: false }).limit(5),
    supabase.from('detail_setoran').select('jumlah, jenis_sampah(satuan)'),
    supabase.from('penarikan').select('jumlah').eq('nasabah_id', n.id).eq('status', 'menunggu'),
  ]);

  const pending = (menunggu || []).reduce((s, r) => s + Number(r.jumlah), 0);
  const bisaTarik = maksimalTarik({ saldo: n.saldo, pending, endap: atur.endap });
  const total = { kg: 0, liter: 0 };
  (detail || []).forEach((d) => { total[d.jenis_sampah?.satuan === 'liter' ? 'liter' : 'kg'] += Number(d.jumlah); });

  const baris = [
    ...(setoran || []).map((s) => ({
      id: 's' + s.id, tanggal: s.tanggal, jenis: 'Setoran',
      rincian: (s.detail_setoran || []).map((d) => `${d.jenis_sampah?.nama_sampah} ${angka(d.jumlah)} ${d.jenis_sampah?.satuan}`).join(', '),
      nominal: `+${rupiah(s.total_nilai)}`, nada: 'hijau',
    })),
    ...(tarik || []).map((t) => ({
      id: 'p' + t.id, tanggal: t.tanggal, jenis: 'Penarikan', status: t.status,
      rincian: 'Penarikan tunai', nominal: t.status === 'selesai' ? `-${rupiah(t.jumlah)}` : rupiah(t.jumlah), nada: 'kuning',
    })),
  ].sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal)).slice(0, 5);

  return (
    <div className="space-y-4">
      <PageTitle judul={`Halo, ${n.nama}!`} sub={`Kode nasabah: ${n.kode_nasabah}`} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Saldo Anda" value={rupiah(n.saldo)} hijau />
        <Stat label="Bisa ditarik" value={rupiah(bisaTarik)} />
        <Stat label="Total sampah disetor" value={`${angka(total.kg)} kg${total.liter > 0 ? ` + ${angka(total.liter)} liter` : ''}`} />
      </div>
      <BannerJadwal />
      <div className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-bold">Transaksi terbaru</h2>
          <Link href="/nasabah/riwayat-setoran" className="link-aksi">Lihat semua →</Link>
        </div>
        {baris.length === 0 ? <Kosong>Belum ada transaksi.</Kosong> : (
          <table className="tabel">
            <thead><tr><th>Tanggal</th><th>Jenis</th><th>Rincian</th><th className="text-right">Nominal</th></tr></thead>
            <tbody>
              {baris.map((b) => (
                <tr key={b.id}>
                  <td className="whitespace-nowrap">{tanggalJam(b.tanggal)}</td>
                  <td><Badge nada={b.nada}>{b.jenis}</Badge>{b.status && b.status !== 'selesai' ? <span className="ml-1"><BadgeStatus status={b.status} /></span> : null}</td>
                  <td>{b.rincian}</td>
                  <td className="whitespace-nowrap text-right font-semibold">{b.nominal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
