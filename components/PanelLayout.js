import Topbar from '@/components/Topbar';
import Sidebar from '@/components/Sidebar';

export default function PanelLayout({ nama, peran, menu, children }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <Topbar nama={nama} peran={peran} />
      <div className="flex">
        <Sidebar items={menu} />
        <main className="min-w-0 flex-1 p-6">
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
