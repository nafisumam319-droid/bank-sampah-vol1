import { ubahProfil, gantiPassword } from '@/app/actions/profil';

// Form Data Diri + Ganti Password (dipakai nasabah dan petugas)
export default function ProfilForm({ kembaliKe, nama, email, no_hp, alamat, tampilKontak }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <form action={ubahProfil} className="card space-y-3">
        <h2 className="text-sm font-bold">Data Diri</h2>
        <input type="hidden" name="kembali" value={kembaliKe} />
        <div><label className="label" htmlFor="nama">Nama lengkap *</label><input id="nama" name="nama" required defaultValue={nama} className="input" /></div>
        <div><label className="label" htmlFor="email">Email</label><input id="email" value={email || ''} disabled className="input bg-gray-100 text-gray-500" readOnly /><p className="mt-1 text-xs text-gray-500">Email dipakai untuk login dan tidak dapat diubah.</p></div>
        {tampilKontak ? (
          <>
            <div><label className="label" htmlFor="no_hp">No. HP</label><input id="no_hp" name="no_hp" defaultValue={no_hp || ''} className="input" /></div>
            <div><label className="label" htmlFor="alamat">Alamat</label><textarea id="alamat" name="alamat" rows={2} defaultValue={alamat || ''} className="input" /></div>
          </>
        ) : null}
        <button type="submit" className="btn-primary">Simpan Profil</button>
      </form>
      <form action={gantiPassword} className="card space-y-3">
        <h2 className="text-sm font-bold">Ganti Password</h2>
        <input type="hidden" name="kembali" value={kembaliKe} />
        <div><label className="label" htmlFor="baru">Password baru (min. 8 karakter)</label><input id="baru" name="baru" type="password" minLength={8} required className="input" /></div>
        <div><label className="label" htmlFor="ulang">Ulangi password baru</label><input id="ulang" name="ulang" type="password" minLength={8} required className="input" /></div>
        <button type="submit" className="btn-outline">Ganti Password</button>
      </form>
    </div>
  );
}
