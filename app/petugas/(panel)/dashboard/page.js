import Link from 'next/link';
import { wajibPeran } from '@/lib/auth';
import { rupiah, angka, tanggal } from '@/lib/format';
import { PageTitle, Stat, BadgeStatus, Kosong } from '@/components/ui';

export default async function DashboardPetugas() {
  const { supabase } = await wajibPeran('petugas');
  const [{ data: r }, { data: menunggu }] = await Promise.all([
    supabase.from('ringkasan_bank').select('*').single(),
    supabase.from('penarikan').select('id, tanggal, jumlah, status, nasabah(nama, kode_nasabah)').eq('status', 'menunggu').order('tanggal').limit(10),
  ]);
  return (
    <div className="space-y-4">
      <PageTitle judul="Dashboard Petugas" sub="Ringkasan kondisi bank sampah" />
      {!r ? <div className="card text-sm text-red-700">Ringkasan belum tersedia. Pastikan skrip 02-tambahan-untuk-aplikasi.sql sudah dijalankan.</div> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Nasabah aktif" value={angka(r.nasabah_aktif)} />
          <Stat label="Sampah terkumpul" value={`${angka(r.total_kg)} kg${Number(r.total_liter) > 0 ? ` + ${angka(r.total_liter)} liter` : ''}`} />
          <Stat label="Total saldo nasabah" value={rupiah(r.total_saldo)} hijau />
          <Stat label="Saldo kas operasional" value={rupiah(r.saldo_kas)} />
        </div>
      )}
      <div className="flex gap-2">
        <Link href="/petugas/setoran" className="btn-primary">+ Catat setoran</Link>
        <Link href="/petugas/penjualan" className="btn-outline">Penjualan pengepul</Link>
      </div>
      <div className="card">
        <h2 className="mb-2 text-sm font-bold">Pengajuan penarikan menunggu</h2>
        {(menunggu || []).length === 0 ? <Kosong>Tidak ada pengajuan yang menunggu.</Kosong> : (
          <table className="tabel">
            <thead><tr><th>Tanggal</th><th>Nasabah</th><th>Jumlah</th><th>Status</th></tr></thead>
            <tbody>
              {menunggu.map((m) => (
                <tr key={m.id}>
                  <td>{tanggal(m.tanggal)}</td>
                  <td>{m.nasabah?.nama} <span className="text-xs text-gray-500">({m.nasabah?.kode_nasabah})</span></td>
                  <td className="font-semibold">{rupiah(m.jumlah)}</td>
                  <td><BadgeStatus status={m.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <Link href="/petugas/penarikan" className="link-aksi mt-2 inline-block">Proses pengajuan →</Link>
      </div>
    </div>
  );
}
