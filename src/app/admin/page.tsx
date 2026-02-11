'use client';

import PopularItemsChart from '@/components/admin/PopularItemsChart';
import DashboardStats from '@/components/admin/DashboardStats';
import TopMenuItems from '@/components/admin/TopMenuItems';

export default function AdminPage() {
  return (
    <>
      <header className="hidden h-14 items-center gap-4 border-b bg-muted/40 px-4 md:flex lg:h-[60px] lg:px-6">
        <div className="w-full flex-1">
          <h1 className="text-lg font-semibold md:text-2xl">Dashboard</h1>
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
        <DashboardStats />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <PopularItemsChart />
          </div>
          <div className="flex flex-col gap-6">
            <TopMenuItems />
          </div>
        </div>
      </main>
    </>
  );
}
