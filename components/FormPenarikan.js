'use client';
import { useState, useTransition } from 'react';
import { ajukanPenarikan } from '@/app/actions/nasabah';
import { validasiPenarikan, maksimalTarik } from '@/lib/aturan';
import { rupiah } from '@/lib/format';

export default function FormPenarikan({ saldo, pending, min, endap }) {
  const [nilai, setNilai] = useState('');
  const [hasil, setHasil] = useState(null);
  const [sibuk, mulai] = useTransition();
  const maks = maksimalTarik({ saldo, pending, endap });
  const jumlah = Number(nilai);
  const cek = nilai === '' ? { ok: false, pesan: '' } : validasiPenarikan({ saldo, pending, jumlah, min, endap });

  function kirim(e) {
    e.preventDefault();
    if (!cek.ok) return;
    mulai(async () => {
      const r = await ajukanPenarikan(jumlah);
      setHasil(r);
      if (r.ok) setNilai('');
    });
  }

  return (
    <form onSubmit={kirim} className="space-y-3">
      <div>
        <label className="label" htmlFor="nominal">Nominal penarikan (Rp)</label>
        <input id="nominal" type="number" min="0" step="1000" inputMode="numeric" className="input max-w-xs" value={nilai} onChange={(e) => { setNilai(e.target.value); setHasil(null); }} placeholder="contoh: 25000" />
        {nilai !== '' && !cek.ok ? <p className="mt-1 text-xs text-red-600">{cek.pesan}</p> : null}
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <button type="button" className="rounded border border-gray-300 px-2 py-1 hover:bg-gray-100 disabled:opacity-40" disabled={maks < min} onClick={() => setNilai(String(maks))}>
            Tarik maksimal ({rupiah(maks)})
          </button>
        </div>
      </div>
      <div className="rounded-md border border-yellow-300 bg-yellow-50 px-3 py-2 text-xs text-yellow-900">
        Aturan: minimal {rupiah(min)} dan saldo tersisa minimal {rupiah(endap)}.
        {pending > 0 ? ` Pengajuan yang masih menunggu (${rupiah(pending)}) ikut diperhitungkan.` : ''}
      </div>
      <button type="submit" className="btn-primary" disabled={!cek.ok || sibuk}>{sibuk ? 'Mengirim...' : 'Ajukan penarikan'}</button>
      {hasil?.ok ? <p className="rounded-md border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800">{hasil.ok}</p> : null}
      {hasil?.error ? <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">{hasil.error}</p> : null}
    </form>
  );
}
