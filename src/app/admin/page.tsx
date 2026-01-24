'use client';

export default function AdminPage() {
  return (
    <>
      <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 lg:h-[60px] lg:px-6">
        {/* Mobile Nav will go here if needed */}
        <div className="w-full flex-1">
          <h1 className="text-lg font-semibold md:text-2xl">Dashboard</h1>
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
        <div className="flex items-center">
          <h1 className="text-lg font-semibold md:text-2xl">Dashboard</h1>
        </div>
        <div
          className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm"
        >
          <div className="flex flex-col items-center gap-1 text-center">
            <h3 className="text-2xl font-bold tracking-tight">
              Welcome, Manager!
            </h3>
            <p className="text-sm text-muted-foreground">
              You can manage your store from here. Select an option from the sidebar.
            </p>
          </div>
        </div>
      </main>
    </>
  );
}
