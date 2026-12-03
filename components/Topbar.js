export default function Topbar({ nama, peran }) {
  const inisial = (nama || '?').trim()[0]?.toUpperCase() || '?';
  return (
    <header className="no-print flex h-14 items-center justify-between border-b border-gray-200 bg-white px-5">
      <div className="text-lg font-bold text-brand">BankSampah</div>
      <div className="flex items-center gap-3 text-sm">
        <span className="text-gray-700">{nama}</span>
        <span className="rounded bg-brand-light px-2 py-0.5 text-xs font-semibold text-brand">{peran}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">{inisial}</span>
      </div>
    </header>
  );
}
