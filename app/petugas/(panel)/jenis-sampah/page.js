import Link from 'next/link';
import { wajibPeran } from '@/lib/auth';
import { rupiah } from '@/lib/format';
import { PageTitle, Pesan, Badge } from '@/components/ui';
import ConfirmButton from '@/components/ConfirmButton';
import { simpanJenis, ubahJenis, setAktifJenis } from '@/app/actions/petugas';

export default async function JenisSampah({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await wajibPeran('petugas');
  const { data: jenis } = await supabase.from('jenis_sampah').select('id, nama_sampah, satuan, harga_per_satuan, aktif').order('id');
  const ubah = sp?.edit ? (jenis || []).find((j) => String(j.id) === String(sp.edit)) : null;

  return (
    <div className="space-y-4">
      <PageTitle judul="Jenis Sampah dan Harga" sub="Perubahan harga hanya berlaku untuk setoran berikutnya." />
      <Pesan sp={sp} />
      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="card overflow-x-auto">
          <table className="tabel">
            <thead><tr><th>Nama</th><th>Satuan</th><th>Harga</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>
              {(jenis || []).map((j) => (
                <tr key={j.id}>
                  <td>{j.nama_sampah}</td><td>{j.satuan}</td>
                  <td className="whitespace-nowrap font-semibold">{rupiah(j.harga_per_satuan)}</td>
                  <td><Badge nada={j.aktif ? 'hijau' : 'abu'}>{j.aktif ? 'Aktif' : 'Nonaktif'}</Badge></td>
                  <td className="whitespace-nowrap">
                    <Link className="link-aksi" href={`/petugas/jenis-sampah?edit=${j.id}`}>Edit</Link>
                    <span className="mx-1 text-gray-300">|</span>
                    <form action={setAktifJenis} className="inline">
                      <input type="hidden" name="id" value={j.id} />
                      <input type="hidden" name="aktif" value={j.aktif ? '0' : '1'} />
                      {j.aktif
                        ? <ConfirmButton className="link-bahaya" pesan={`Nonaktifkan ${j.nama_sampah}? Jenis ini tidak muncul lagi di form setoran.`}>Nonaktifkan</ConfirmButton>
                        : <button className="link-aksi" type="submit">Aktifkan</button>}
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form key={ubah?.id ?? 'baru'} action={ubah ? ubahJenis : simpanJenis} className="card h-fit space-y-3">
          <h2 className="text-sm font-bold">{ubah ? `Edit ${ubah.nama_sampah}` : 'Tambah jenis'}</h2>
          {ubah ? <input type="hidden" name="id" value={ubah.id} /> : null}
          <div><label className="label" htmlFor="nama_sampah">Nama sampah *</label><input id="nama_sampah" name="nama_sampah" required defaultValue={ubah?.nama_sampah} className="input" /></div>
          {ubah ? (
            <div><label className="label">Satuan</label><input value={ubah.satuan} disabled className="input bg-gray-100" /></div>
          ) : (
            <div><label className="label" htmlFor="satuan">Satuan *</label><select id="satuan" name="satuan" className="input"><option value="kg">kg</option><option value="liter">liter</option></select></div>
          )}
          <div><label className="label" htmlFor="harga">Harga per satuan (Rp) *</label><input id="harga" name="harga" type="number" min="1" step="1" required defaultValue={ubah?.harga_per_satuan} className="input" /></div>
          <div className="flex gap-2">
            <button className="btn-primary" type="submit">Simpan</button>
            {ubah ? <Link href="/petugas/jenis-sampah" className="btn-outline">Batal</Link> : null}
          </div>
        </form>
      </div>
    </div>
  );
}
