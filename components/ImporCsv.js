'use client';
import { useState, useTransition } from 'react';
import { imporNasabah } from '@/app/actions/petugas';

export default function ImporCsv() {
  const [teks, setTeks] = useState('');
  const [hasil, setHasil] = useState(null);
  const [sibuk, mulai] = useTransition();

  async function pilihBerkas(e) {
    const f = e.target.files?.[0];
    if (f) setTeks(await f.text());
  }
  return (
    <details className="card">
      <summary className="cursor-pointer text-sm font-semibold text-brand">Impor nasabah dari CSV</summary>
      <div className="mt-3 space-y-2">
        <p className="text-xs text-gray-600">Kolom: <code>nama,email,no_hp,alamat</code> (baris judul boleh ada; email boleh kosong). Contoh berkas ada di <code>data-contoh-nasabah.csv</code>.</p>
        <input type="file" accept=".csv,text/csv" onChange={pilihBerkas} className="text-sm" />
        <textarea className="input font-mono text-xs" rows={5} value={teks} onChange={(e) => setTeks(e.target.value)} placeholder="atau tempel isi CSV di sini" />
        <button type="button" className="btn-primary" disabled={sibuk || !teks.trim()} onClick={() => mulai(async () => setHasil(await imporNasabah(teks)))}>
          {sibuk ? 'Mengimpor...' : 'Impor'}
        </button>
        {hasil?.ok ? <p className="rounded-md border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800">{hasil.ok}</p> : null}
        {hasil?.error ? <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">{hasil.error}</p> : null}
        {hasil?.tidakValid?.length ? (
          <div className="rounded-md border border-yellow-300 bg-yellow-50 px-3 py-2 text-xs text-yellow-900">
            Baris tidak valid (dilewati): {hasil.tidakValid.map((b) => `baris ${b.baris} (${b.alasan})`).join('; ')}
          </div>
        ) : null}
      </div>
    </details>
  );
}
