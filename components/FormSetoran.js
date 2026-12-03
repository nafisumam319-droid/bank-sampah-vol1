'use client';
import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { simpanSetoran } from '@/app/actions/petugas';
import { hitungSubtotal, totalItem } from '@/lib/aturan';
import { rupiah } from '@/lib/format';

const itemBaru = () => ({ kunci: Math.random().toString(36).slice(2), jenisId: '', jumlah: '' });

export default function FormSetoran({ nasabah, jenis }) {
  const [nasabahId, setNasabahId] = useState('');
  const [cari, setCari] = useState('');
  const [items, setItems] = useState([itemBaru()]);
  const [hasil, setHasil] = useState(null);
  const [sibuk, mulai] = useTransition();

  const petaJenis = useMemo(() => Object.fromEntries(jenis.map((j) => [String(j.id), j])), [jenis]);
  const terpilih = nasabah.find((n) => String(n.id) === String(nasabahId));
  const daftar = nasabah.filter((n) => `${n.kode_nasabah} ${n.nama}`.toLowerCase().includes(cari.toLowerCase()));
  const baris = items.map((it) => {
    const j = petaJenis[it.jenisId];
    return { ...it, satuan: j?.satuan || '', harga: j ? Number(j.harga_per_satuan) : 0, subtotal: j ? hitungSubtotal(it.jumlah || 0, j.harga_per_satuan) : 0 };
  });
  const total = totalItem(baris.map((b) => ({ jumlah: b.jumlah, harga: b.harga })));

  function ubah(kunci, bagian, nilai) {
    setItems((arr) => arr.map((it) => (it.kunci === kunci ? { ...it, [bagian]: nilai } : it)));
    setHasil(null);
  }
  function simpan(e) {
    e.preventDefault();
    mulai(async () => setHasil(await simpanSetoran(nasabahId, items)));
  }
  function reset() {
    setNasabahId(''); setCari(''); setItems([itemBaru()]); setHasil(null);
  }

  if (hasil?.ok) {
    return (
      <div className="card mx-auto max-w-md text-center">
        <div className="text-3xl">✅</div>
        <h2 className="mt-2 text-lg font-bold">Setoran berhasil</h2>
        <p className="mt-1 text-sm text-gray-600">{terpilih?.nama} ({terpilih?.kode_nasabah})</p>
        <p className="mt-2 text-2xl font-bold text-brand">{rupiah(total)}</p>
        <p className="text-xs text-gray-500">Saldo sebelumnya {rupiah(terpilih?.saldo)} → sekarang {rupiah(Number(terpilih?.saldo) + total)}</p>
        <div className="mt-4 flex justify-center gap-2">
          <Link href={`/petugas/nota/setoran/${hasil.id}`} target="_blank" className="btn-outline">Cetak nota</Link>
          <button type="button" className="btn-primary" onClick={reset}>Transaksi baru</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={simpan} className="space-y-4">
      <div className="card">
        <label className="label" htmlFor="cari">Nasabah</label>
        <div className="flex flex-wrap gap-2">
          <input id="cari" className="input max-w-xs" placeholder="Cari nama atau kode..." value={cari} onChange={(e) => setCari(e.target.value)} />
          <select className="input max-w-sm" value={nasabahId} onChange={(e) => { setNasabahId(e.target.value); setHasil(null); }} required>
            <option value="">-- pilih nasabah --</option>
            {daftar.map((n) => <option key={n.id} value={n.id}>{n.kode_nasabah} - {n.nama}</option>)}
          </select>
          {terpilih ? <span className="self-center text-sm font-semibold text-brand">Saldo saat ini: {rupiah(terpilih.saldo)}</span> : null}
        </div>
      </div>

      <div className="card">
        <table className="tabel">
          <thead><tr><th>Jenis sampah</th><th>Jumlah</th><th>Satuan</th><th>Harga</th><th className="text-right">Subtotal</th><th /></tr></thead>
          <tbody>
            {baris.map((b) => (
              <tr key={b.kunci}>
                <td>
                  <select className="input" value={b.jenisId} onChange={(e) => ubah(b.kunci, 'jenisId', e.target.value)}>
                    <option value="">-- pilih --</option>
                    {jenis.map((j) => <option key={j.id} value={j.id}>{j.nama_sampah}</option>)}
                  </select>
                </td>
                <td><input className="input w-24" type="number" min="0" step="0.01" inputMode="decimal" value={b.jumlah} onChange={(e) => ubah(b.kunci, 'jumlah', e.target.value)} /></td>
                <td>{b.satuan || '-'}</td>
                <td className="whitespace-nowrap">{b.harga ? rupiah(b.harga) : '-'}</td>
                <td className="whitespace-nowrap text-right font-semibold">{rupiah(b.subtotal)}</td>
                <td>{items.length > 1 ? <button type="button" className="link-bahaya" onClick={() => setItems((a) => a.filter((x) => x.kunci !== b.kunci))}>Hapus</button> : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" className="link-aksi mt-3" onClick={() => setItems((a) => [...a, itemBaru()])}>+ Tambah item</button>
      </div>

      <div className="rounded-lg border border-brand bg-brand-light p-4">
        <div className="flex justify-between text-sm"><span>Total setoran</span><span className="text-lg font-bold text-brand">{rupiah(total)}</span></div>
        {terpilih ? <div className="mt-1 flex justify-between text-sm"><span>Saldo setelah setoran</span><span className="font-semibold">{rupiah(Number(terpilih.saldo) + total)}</span></div> : null}
      </div>

      {hasil?.error ? <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">{hasil.error}</p> : null}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-outline" onClick={reset}>Batal</button>
        <button type="submit" className="btn-primary" disabled={sibuk || total <= 0 || !nasabahId}>{sibuk ? 'Menyimpan...' : 'Simpan setoran'}</button>
      </div>
      <p className="text-xs text-gray-500">Jumlah dalam kg, kecuali minyak jelantah dalam liter. Harga diambil otomatis saat disimpan.</p>
    </form>
  );
}
