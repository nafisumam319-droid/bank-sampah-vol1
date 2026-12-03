'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logout } from '@/app/actions/auth';

export default function Sidebar({ items }) {
  const path = usePathname();
  return (
    <aside className="no-print w-52 shrink-0 border-r border-gray-200 bg-white p-3 min-h-[calc(100vh-3.5rem)]">
      <nav className="space-y-1">
        {items.map((it) => {
          const aktif = path === it.href || path.startsWith(it.href + '/');
          return (
            <Link
              key={it.href}
              href={it.href}
              className={`block rounded-md px-3 py-2 text-sm ${aktif ? 'bg-brand-light font-semibold text-brand' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              {it.label}
            </Link>
          );
        })}
      </nav>
      <form action={logout} className="mt-4 border-t border-gray-200 pt-3">
        <button type="submit" className="w-full rounded-md px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100">
          Logout
        </button>
      </form>
    </aside>
  );
}
