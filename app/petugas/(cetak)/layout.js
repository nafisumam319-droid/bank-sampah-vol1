import { wajibPeran } from '@/lib/auth';

// Tata letak halaman cetak (nota): tanpa sidebar
export default async function Layout({ children }) {
  await wajibPeran('petugas');
  return <div className="mx-auto max-w-md bg-white p-6 print:p-0">{children}</div>;
}
