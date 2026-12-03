import Link from 'next/link';
import { login, kirimUlangVerifikasi } from '@/app/actions/auth';
import { Pesan } from '@/components/ui';

export const metadata = { title: 'Masuk | BankSampah' };

export default async function LoginPage({ searchParams }) {
  const sp = await searchParams;
  const belumVerifikasi = sp?.error === 'belum_verifikasi';
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm p-6">
        <div className="text-center">
          <div className="text-2xl font-bold text-brand">BankSampah</div>
          <p className="mt-1 text-xs text-gray-500">Menabung sampah, menjaga lingkungan</p>
          <h1 className="mt-4 text-sm font-semibold">Masuk ke Akun Anda</h1>
        </div>

        <div className="mt-4">
          <Pesan sp={belumVerifikasi ? { ok: sp.ok } : sp} />
          {belumVerifikasi ? (
            <div className="mb-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
              <p>Email Anda belum diverifikasi.</p>
              <form action={kirimUlangVerifikasi} className="mt-2">
                <input type="hidden" name="email" value={sp.email || ''} />
                <button className="link-aksi" type="submit">Kirim ulang link verifikasi</button>
              </form>
            </div>
          ) : null}
        </div>

        <form action={login} className="space-y-3">
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required className="input" placeholder="contoh@email.com" defaultValue={sp?.email || ''} />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" name="password" type="password" required className="input" placeholder="••••••••" />
          </div>
          <button type="submit" className="btn-primary w-full">Masuk</button>
        </form>
        <p className="mt-4 text-center text-xs text-gray-600">
          Belum punya akun? <Link href="/daftar" className="font-semibold text-brand">Buat akun</Link>
        </p>
      </div>
    </main>
  );
}
