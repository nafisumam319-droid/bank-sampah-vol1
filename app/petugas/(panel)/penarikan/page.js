import Link from 'next/link';
import { wajibPeran } from '@/lib/auth';
import { rupiah, tanggal } from '@/lib/format';
import { PageTitle, Pesan, BadgeStatus, Kosong } from '@/components/ui';
import ConfirmButton from '@/components/ConfirmButton';
import { prosesPenarikan, penarikanLangsung, tutupRekening } from '@/app/actions/petugas';

export default async function PenarikanPetugas({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await wajibPeran('petugas');
  const [{ data: menunggu }, { data: riwayat }, { data: nasabah }] = await Promise.all([
    supabase.from('penarikan').select('id, tanggal, jumlah, status, nasabah(nama, kode_nasabah, saldo)').eq('status', 'menunggu').order('tanggal'),
    supabase.from('penarikan').select('id, kode_penarikan, tanggal, jumlah, status, keterangan, nasabah(nama, kode_nasabah)').neq('status', 'menunggu').order('tanggal', { ascending: false }).limit(20),
    supabase.from('nasabah').select('id, kode_nasabah, nama, saldo').eq('aktif', true).order('kode_nasabah'),
  ]);
  const opsi = (nasabah || []).map((n) => <option key={n.id} value={n.id}>{n.kode_nasabah} - {n.nama} (saldo {rupiah(n.saldo)})</option>);

  return (
    <div className="space-y-4">
      <PageTitle judul="Proses Penarikan" sub="Konfirmasi setelah uang tunai diserahkan ke nasabah. Aturan: minimal Rp20.000 dan saldo tersisa minimal Rp5.000." />
      <Pesan sp={sp} />

      <div className="card">
        <h2 className="mb-2 text-sm font-bold">Pengajuan menunggu</h2>
        {(menunggu || []).length === 0 ? <Kosong>Tidak ada pengajuan yang menunggu.</Kosong> : (
          <table className="tabel">
            <thead><tr><th>Tanggal</th><th>Nasabah</th><th>Saldo</th><th>Jumlah</th><th>Aksi</th></tr></thead>
            <tbody>
              {menunggu.map((m) => (
                <tr key={m.id}>
                  <td className="whitespace-nowrap">{tanggal(m.tanggal)}</td>
                  <td>{m.nasabah?.nama} <span className="text-xs text-gray-500">({m.nasabah?.kode_nasabah})</span></td>
                  <td className="whitespace-nowrap">{rupiah(m.nasabah?.saldo)}</td>
                  <td className="whitespace-nowrap font-semibold">{rupiah(m.jumlah)}</td>
                  <td className="whitespace-nowrap">
                    <form action={prosesPenarikan} className="inline">
                      <input type="hidden" name="id" value={m.id} /><input type="hidden" name="setuju" value="1" />
                      <ConfirmButton className="link-aksi" pesan={`Konfirmasi: sudah menyerahkan ${rupiah(m.jumlah)} kepada ${m.nasabah?.nama}?`}>Konfirmasi</ConfirmButton>
                    </form>
                    <span className="mx-1 text-gray-300">|</span>
                    <form action={prosesPenarikan} className="inline">
                      <input type="hidden" name="id" value={m.id} /><input type="hidden" name="setuju" value="0" />
                      <ConfirmButton className="link-bahaya" pesan="Tolak pengajuan ini?">Tolak</ConfirmButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <form action={penarikanLangsung} className="card space-y-3">
          <h2 className="text-sm font-bold">Catat penarikan langsung</h2>
          <div><label className="label" htmlFor="n1">Nasabah</label><select id="n1" name="nasabah_id" required className="input"><option value="">-- pilih --</option>{opsi}</select></div>
          <div><label className="label" htmlFor="jml">Jumlah (Rp)</label><input id="jml" name="jumlah" type="number" min="1" step="1" required className="input" /></div>
          <div><label className="label" htmlFor="ket">Keterangan (opsional)</label><input id="ket" name="keterangan" className="input" /></div>
          <button type="submit" className="btn-primary">Simpan penarikan</button>
        </form>

        <form action={tutupRekening} className="card space-y-3">
          <h2 className="text-sm font-bold">Penutupan rekening</h2>
          <p className="text-xs text-gray-600">Untuk nasabah yang meninggal, pindah, atau keluar. Seluruh saldo diserahkan tanpa aturan minimal dan saldo tersisa, lalu nasabah dinonaktifkan.</p>
          <div><label className="label" htmlFor="n2">Nasabah</label><select id="n2" name="nasabah_id" required className="input"><option value="">-- pilih --</option>{opsi}</select></div>
          <div><label className="label" htmlFor="ket2">Alasan</label><input id="ket2" name="keterangan" placeholder="mis. Nasabah meninggal" className="input" /></div>
          <ConfirmButton className="btn-danger" pesan="Tutup rekening? Seluruh saldo diserahkan dan nasabah dinonaktifkan. Tindakan ini tidak bisa dibatalkan dari halaman ini.">Tutup rekening</ConfirmButton>
        </form>
      </div>

      <div className="card">
        <h2 className="mb-2 text-sm font-bold">Riwayat terbaru</h2>
        {(riwayat || []).length === 0 ? <Kosong>Belum ada riwayat.</Kosong> : (
          <table className="tabel">
            <thead><tr><th>Tanggal</th><th>Kode</th><th>Nasabah</th><th>Jumlah</th><th>Status</th><th>Nota</th></tr></thead>
            <tbody>
              {riwayat.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap">{tanggal(r.tanggal)}</td>
                  <td className="whitespace-nowrap text-xs text-gray-500">{r.kode_penarikan}</td>
                  <td>{r.nasabah?.nama}</td>
                  <td className="whitespace-nowrap font-semibold">{rupiah(r.jumlah)}</td>
                  <td><BadgeStatus status={r.status} /></td>
                  <td>{r.status === 'selesai' ? <Link className="link-aksi" target="_blank" href={`/petugas/nota/penarikan/${r.id}`}>Cetak</Link> : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
