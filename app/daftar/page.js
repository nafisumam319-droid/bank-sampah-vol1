import Link from 'next/link';
import { daftar } from '@/app/actions/auth';
import { Pesan } from '@/components/ui';

export const metadata = { title: 'Buat Akun | BankSampah' };

export default async function DaftarPage({ searchParams }) {
  const sp = await searchParams;
  if (sp?.sukses) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <div className="card w-full max-w-sm p-6 text-center">
          <div className="text-3xl">✉️</div>
          <h1 className="mt-2 text-lg font-bold">Pendaftaran berhasil!</h1>
          <p className="mt-2 text-sm text-gray-600">
            Silakan periksa email <b>{sp.email}</b> untuk memverifikasi akun sebelum login.
          </p>
          <p className="mt-1 text-xs text-gray-500">Tidak ada di inbox? Cek folder Spam atau Promosi.</p>
          <Link href="/login" className="btn-primary mt-4 w-full">Ke halaman login</Link>
        </div>
      </main>
    );
  }
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-md p-6">
        <div className="text-center">
          <div className="text-2xl font-bold text-brand">BankSampah</div>
          <h1 className="mt-3 text-base font-semibold">Daftar sebagai Nasabah</h1>
          <p className="text-xs text-gray-500">Tabung sampahmu, pantau saldomu kapan saja.</p>
        </div>
        <div className="mt-4"><Pesan sp={sp} /></div>
        <form action={daftar} className="space-y-3">
          <div><label className="label" htmlFor="nama">Nama lengkap *</label><input id="nama" name="nama" required className="input" /></div>
          <div><label className="label" htmlFor="email">Email *</label><input id="email" name="email" type="email" required className="input" /></div>
          <div><label className="label" htmlFor="password">Password (min. 8 karakter) *</label><input id="password" name="password" type="password" required minLength={8} className="input" /></div>
          <div><label className="label" htmlFor="no_hp">No. HP *</label><input id="no_hp" name="no_hp" required className="input" /></div>
          <div><label className="label" htmlFor="alamat">Alamat lengkap *</label><textarea id="alamat" name="alamat" required rows={2} className="input" /></div>
          <button type="submit" className="btn-primary w-full">Buat akun</button>
        </form>
        <p className="mt-4 text-center text-xs text-gray-600">
          Sudah punya akun? <Link href="/login" className="font-semibold text-brand">Masuk</Link>
        </p>
      </div>
    </main>
  );
}
