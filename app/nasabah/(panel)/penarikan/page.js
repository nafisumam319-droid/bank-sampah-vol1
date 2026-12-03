import { wajibPeran, ambilPengaturan } from '@/lib/auth';
import { maksimalTarik } from '@/lib/aturan';
import { rupiah, tanggal } from '@/lib/format';
import { PageTitle, Stat, BadgeStatus, Kosong } from '@/components/ui';
import FormPenarikan from '@/components/FormPenarikan';

export default async function PenarikanNasabah() {
  const { supabase, user } = await wajibPeran('nasabah');
  const { data: n } = await supabase.from('nasabah').select('id, saldo').eq('profile_id', user.id).single();
  if (!n) return <div className="card text-sm text-red-700">Data nasabah belum tersedia untuk akun ini. Hubungi petugas.</div>;
  const atur = await ambilPengaturan(supabase);
  const { data: riwayat } = await supabase.from('penarikan').select('id, kode_penarikan, tanggal, jumlah, status, keterangan').eq('nasabah_id', n.id).order('tanggal', { ascending: false }).limit(30);
  const pending = (riwayat || []).filter((r) => r.status === 'menunggu').reduce((s, r) => s + Number(r.jumlah), 0);
  const maks = maksimalTarik({ saldo: n.saldo, pending, endap: atur.endap });

  return (
    <div className="space-y-4">
      <PageTitle judul="Penarikan Saldo" sub="Ajukan penarikan, lalu ambil uang tunai dari petugas saat jadwal setor." />
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label="Saldo Anda" value={rupiah(n.saldo)} hijau />
        <Stat label="Maksimal ditarik" value={rupiah(maks)} />
      </div>
      <div className="card"><FormPenarikan saldo={Number(n.saldo)} pending={pending} min={atur.min} endap={atur.endap} /></div>
      <div className="card">
        <h2 className="mb-2 text-sm font-bold">Riwayat penarikan</h2>
        {(riwayat || []).length === 0 ? <Kosong>Belum ada pengajuan penarikan.</Kosong> : (
          <table className="tabel">
            <thead><tr><th>Tanggal</th><th>Kode</th><th>Jumlah</th><th>Status</th></tr></thead>
            <tbody>
              {riwayat.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap">{tanggal(r.tanggal)}</td>
                  <td className="whitespace-nowrap text-xs text-gray-500">{r.kode_penarikan}</td>
                  <td className="font-semibold">{rupiah(r.jumlah)}</td>
                  <td><BadgeStatus status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
