'use client';
import { useState, useTransition } from 'react';
import { simpanPenjualan } from '@/app/actions/petugas';
import { hitungPenjualan, sarankanHargaJual } from '@/lib/aturan';
import { rupiah, angka } from '@/lib/format';

export default function FormPenjualan({ stok, laba }) {
  const [pengepul, setPengepul] = useState('');
  const [nilai, setNilai] = useState(() =>
    Object.fromEntries(stok.map((s) => [s.id, { jumlah: '', jual: String(sarankanHargaJual(s.harga, laba)) }]))
  );
  const [hasil, setHasil] = useState(null);
  const [sibuk, mulai] = useTransition();

  const ubah = (id, k, v) => { setNilai((n) => ({ ...n, [id]: { ...n[id], [k]: v } })); setHasil(null); };
  const dijual = stok.filter((s) => Number(nilai[s.id]?.jumlah) > 0);
  const ringkas = hitungPenjualan(dijual.map((s) => ({ jumlah: nilai[s.id].jumlah, modal: s.harga, jual: nilai[s.id].jual })));

  function kirim(e) {
    e.preventDefault();
    mulai(async () => {
      const r = await simpanPenjualan(pengepul, dijual.map((s) => ({ jenisId: s.id, jumlah: nilai[s.id].jumlah, hargaJual: nilai[s.id].jual })));
      setHasil(r);
      if (r.ok) setNilai(Object.fromEntries(stok.map((s) => [s.id, { jumlah: '', jual: String(sarankanHargaJual(s.harga, laba)) }])));
    });
  }

  return (
    <form onSubmit={kirim} className="space-y-4">
      <div className="card">
        <label className="label" htmlFor="pengepul">Nama pengepul</label>
        <input id="pengepul" className="input max-w-sm" value={pengepul} onChange={(e) => setPengepul(e.target.value)} required />
      </div>
      <div className="card overflow-x-auto">
        <table className="tabel">
          <thead><tr><th>Jenis</th><th>Stok</th><th>Dijual</th><th>Modal</th><th>Harga jual</th><th className="text-right">Laba</th></tr></thead>
          <tbody>
            {stok.map((s) => {
              const j = Number(nilai[s.id]?.jumlah) || 0;
              const lebih = j > s.stok;
              return (
                <tr key={s.id}>
                  <td>{s.nama}</td>
                  <td className="whitespace-nowrap">{angka(s.stok)} {s.satuan}</td>
                  <td>
                    <input className={`input w-24 ${lebih ? 'border-red-500' : ''}`} type="number" min="0" step="0.01" max={s.stok} value={nilai[s.id]?.jumlah} onChange={(e) => ubah(s.id, 'jumlah', e.target.value)} disabled={s.stok <= 0} />
                    {lebih ? <div className="text-xs text-red-600">Stok tidak cukup</div> : null}
                  </td>
                  <td className="whitespace-nowrap">{rupiah(s.harga)}</td>
                  <td><input className="input w-28" type="number" min={s.harga} step="100" value={nilai[s.id]?.jual} onChange={(e) => ubah(s.id, 'jual', e.target.value)} /></td>
                  <td className="whitespace-nowrap text-right font-semibold">{rupiah(j * (Number(nilai[s.id]?.jual) - s.harga))}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-gray-500">Saran harga jual = harga beli + {rupiah(laba)} per satuan. Harga modal memakai harga beli saat ini.</p>
      </div>
      <div className="rounded-lg border border-brand bg-brand-light p-4 text-sm">
        <div className="flex justify-between"><span>Total jual</span><span className="font-semibold">{rupiah(ringkas.jual)}</span></div>
        <div className="mt-1 flex justify-between"><span>Total laba</span><span className="text-lg font-bold text-brand">{rupiah(ringkas.laba)}</span></div>
        <p className="mt-1 text-xs text-gray-600">Laba masuk otomatis ke kas operasional.</p>
      </div>
      {hasil?.ok ? <p className="rounded-md border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800">{hasil.ok}</p> : null}
      {hasil?.error ? <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">{hasil.error}</p> : null}
      <div className="flex justify-end"><button type="submit" className="btn-primary" disabled={sibuk || dijual.length === 0 || !pengepul.trim()}>{sibuk ? 'Menyimpan...' : 'Simpan penjualan'}</button></div>
    </form>
  );
}
