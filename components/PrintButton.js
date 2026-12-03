'use client';

export default function PrintButton({ children = 'Cetak / Simpan PDF', className = 'btn-primary' }) {
  return (
    <button type="button" className={`${className} no-print`} onClick={() => window.print()}>
      {children}
    </button>
  );
}
