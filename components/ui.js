import { rupiah } from '@/lib/format';

export function PageTitle({ judul, sub }) {
  return (
    <div className="mb-4">
      <h1 className="text-xl font-bold">{judul}</h1>
      {sub ? <p className="text-sm text-gray-500 mt-0.5">{sub}</p> : null}
    </div>
  );
}

export function Stat({ label, value, hijau }) {
  return (
    <div className={`rounded-lg border p-4 ${hijau ? 'border-brand bg-brand-light' : 'border-gray-200 bg-white'}`}>
      <div className="text-xs text-gray-600">{label}</div>
      <div className={`mt-2 text-xl font-bold ${hijau ? 'text-brand' : ''}`}>{value}</div>
    </div>
  );
}

const NADA = {
  hijau: 'bg-green-100 text-green-800',
  kuning: 'bg-yellow-100 text-yellow-800',
  merah: 'bg-red-100 text-red-700',
  abu: 'bg-gray-100 text-gray-700',
};
export function Badge({ nada = 'abu', children }) {
  return <span className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${NADA[nada]}`}>{children}</span>;
}
export function BadgeStatus({ status }) {
  const peta = { menunggu: 'kuning', selesai: 'hijau', ditolak: 'merah' };
  return <Badge nada={peta[status] || 'abu'}>{status ? status[0].toUpperCase() + status.slice(1) : '-'}</Badge>;
}

// Pesan sukses/galat dari parameter URL (?ok=...&error=...)
export function Pesan({ sp }) {
  if (!sp) return null;
  return (
    <>
      {sp.ok ? <div className="mb-3 rounded-md border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800">{sp.ok}</div> : null}
      {sp.error ? <div className="mb-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">{sp.error}</div> : null}
    </>
  );
}

export function Kosong({ children }) {
  return <p className="py-6 text-center text-sm text-gray-500">{children}</p>;
}

export function BannerJadwal() {
  return (
    <div className="rounded-lg border border-yellow-300 bg-yellow-100 px-4 py-3 text-sm font-semibold text-yellow-900">
      Jadwal setor sampah: 07.00 - 10.00 WIB | Lokasi: Balai RW
    </div>
  );
}

export function KolomRupiah({ nilai }) {
  return <span className="whitespace-nowrap">{rupiah(nilai)}</span>;
}
