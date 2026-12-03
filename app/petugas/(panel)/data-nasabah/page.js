import Link from 'next/link';
import { wajibPeran } from '@/lib/auth';
import { rupiah } from '@/lib/format';
import { PageTitle, Pesan, Badge, Kosong } from '@/components/ui';
import ConfirmButton from '@/components/ConfirmButton';
import ImporCsv from '@/components/ImporCsv';
import { tambahNasabah, ubahNasabah, setAktifNasabah } from '@/app/actions/petugas';

export default async function DataNasabah({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await wajibPeran('petugas');
  const q = (sp?.q || '').replace(/[,()%]/g, ' ').trim();
  const status = sp?.status || '';

  let kueri = supabase.from('nasabah').select('id, kode_nasabah, nama, email, no_hp, alamat, saldo, aktif, profile_id', { count: 'exact' }).order('kode_nasabah').range(0, 199);
  if (q) kueri = kueri.or(`nama.ilike.%${q}%,kode_nasabah.ilike.%${q}%,no_hp.ilike.%${q}%`);
  if (status === 'aktif') kueri = kueri.eq('aktif', true);
  if (status === 'nonaktif') kueri = kueri.eq('aktif', false);
  const { data: daftar, count } = await kueri;
  const ubah = sp?.edit ? (daftar || []).find((n) => String(n.id) === String(sp.edit)) : null;

  return (
    <div className="space-y-4">
      <PageTitle judul="Data Nasabah" sub="Nasabah nonaktif tetap menyimpan riwayat transaksinya." />
      <Pesan sp={sp} />
      <ImporCsv />
      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="card">
          <form className="mb-3 flex flex-wrap gap-2">
            <input name="q" defaultValue={q} placeholder="Cari nama / kode / no. HP" className="input max-w-xs" />
            <select name="status" defaultValue={status} className="input w-36">
              <option value="">Semua status</option><option value="aktif">Aktif</option><option value="nonaktif">Nonaktif</option>
            </select>
            <button className="btn-primary" type="submit">Cari</button>
          </form>
          {(daftar || []).length === 0 ? <Kosong>Tidak ada nasabah.</Kosong> : (
            <div className="overflow-x-auto">
              <table className="tabel">
                <thead><tr><th>Kode</th><th>Nama</th><th>No. HP</th><th>Saldo</th><th>Status</th><th>Aksi</th></tr></thead>
                <tbody>
                  {daftar.map((n) => (
                    <tr key={n.id}>
                      <td className="whitespace-nowrap">{n.kode_nasabah}</td>
                      <td>{n.nama}{n.profile_id ? <span title="Sudah punya akun login" className="ml-1 text-green-600">✓</span> : null}</td>
                      <td>{n.no_hp || '-'}</td>
                      <td className="whitespace-nowrap">{rupiah(n.saldo)}</td>
                      <td><Badge nada={n.aktif ? 'hijau' : 'merah'}>{n.aktif ? 'Aktif' : 'Nonaktif'}</Badge></td>
                      <td className="whitespace-nowrap">
                        <Link className="link-aksi" href={`/petugas/data-nasabah?edit=${n.id}`}>Edit</Link>
                        <span className="mx-1 text-gray-300">|</span>
                        <form action={setAktifNasabah} className="inline">
                          <input type="hidden" name="id" value={n.id} />
                          <input type="hidden" name="aktif" value={n.aktif ? '0' : '1'} />
                          {n.aktif
                            ? <ConfirmButton className="link-bahaya" pesan={`Nonaktifkan ${n.nama}? Riwayat transaksi tetap tersimpan.`}>Nonaktifkan</ConfirmButton>
                            : <button className="link-aksi" type="submit">Aktifkan</button>}
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-2 text-xs text-gray-500">Tampil {(daftar || []).length} dari {count ?? 0} nasabah. ✓ = sudah punya akun login.</p>
        </div>

        <form key={ubah?.id ?? 'baru'} action={ubah ? ubahNasabah : tambahNasabah} className="card h-fit space-y-3">
          <h2 className="text-sm font-bold">{ubah ? `Edit ${ubah.kode_nasabah}` : 'Tambah nasabah'}</h2>
          {ubah ? <input type="hidden" name="id" value={ubah.id} /> : null}
          {ubah?.profile_id ? <input type="hidden" name="punya_akun" value="1" /> : null}
          <div><label className="label" htmlFor="nama">Nama *</label><input id="nama" name="nama" required defaultValue={ubah?.nama} className="input" /></div>
          <div>
            <label className="label" htmlFor="email">Email (opsional, untuk akun login)</label>
            <input id="email" name="email" type="email" defaultValue={ubah?.email || ''} disabled={Boolean(ubah?.profile_id)} className="input disabled:bg-gray-100" />
          </div>
          <div><label className="label" htmlFor="no_hp">No. HP *</label><input id="no_hp" name="no_hp" required defaultValue={ubah?.no_hp || ''} className="input" /></div>
          <div><label className="label" htmlFor="alamat">Alamat</label><textarea id="alamat" name="alamat" rows={2} defaultValue={ubah?.alamat || ''} className="input" /></div>
          <div className="flex gap-2">
            <button className="btn-primary" type="submit">Simpan data</button>
            {ubah ? <Link href="/petugas/data-nasabah" className="btn-outline">Batal</Link> : null}
          </div>
          <p className="text-xs text-gray-500">Jika email diisi dan warga kelak mendaftar dengan email yang sama, akunnya otomatis tertaut ke data ini (saldo tetap utuh).</p>
        </form>
      </div>
    </div>
  );
}
