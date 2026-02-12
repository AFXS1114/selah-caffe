'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
  BookOpen,
  LayoutDashboard,
  Package,
  ClipboardList,
  LogOut,
  Coffee,
  Settings,
  ChevronDown,
  MessageSquare,
  Shapes,
  ClipboardPlus,
  Printer,
  FileDown,
  Menu,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useUser, useAuth } from '@/firebase';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  
  const [isMenuOpen, setIsMenuOpen] = useState(pathname.startsWith('/admin/menu'));
  const [isOrdersMenuOpen, setIsOrdersMenuOpen] = useState(pathname.startsWith('/admin/orders'));

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.replace('/login');
    }
  }, [isUserLoading, user, router]);

  const handleLogout = async () => {
    if (auth) {
      await auth.signOut();
      router.replace('/login');
    }
  };

  const isActive = (path: string) => pathname === path;
  const isMenuActive = pathname.startsWith('/admin/menu');
  const isOrdersActive = pathname.startsWith('/admin/orders');

  const handleMenuToggle = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleOrdersMenuToggle = () => {
    setIsOrdersMenuOpen(!isOrdersMenuOpen);
  };

  if (isUserLoading || !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const navLinks = (
    <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
      <Link
        href="/admin"
        className={cn(
          'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
          isActive('/admin') && 'bg-muted text-primary'
        )}
      >
        <LayoutDashboard className="h-4 w-4" />
        Dashboard
      </Link>
      
      {/* Collapsible Menu Management */}
      <div className='w-full'>
        <button
          onClick={handleMenuToggle}
          className={cn(
              'flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
              isMenuActive && 'text-primary'
          )}
        >
          <div className="flex items-center gap-3">
              <BookOpen className="h-4 w-4" />
              <span>Menu Management</span>
          </div>
          <ChevronDown className={cn('h-4 w-4 shrink-0 transition-transform duration-200', isMenuOpen && 'rotate-180')} />
        </button>
        {isMenuOpen && (
          <div className="pl-7 pt-1">
              <nav className="grid items-start gap-1 text-sm font-medium">
                  <Link
                      href="/admin/menu"
                      className={cn(
                          'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
                          pathname === '/admin/menu' && 'bg-muted text-primary'
                      )}
                  >
                      Full Menu
                  </Link>
                   <Link
                      href="/admin/menu/categories"
                      className={cn(
                        'flex items-center gap-3 rounded-lg pl-4 pr-3 py-2 text-muted-foreground transition-all hover:text-primary',
                        isActive('/admin/menu/categories') && 'bg-muted text-primary'
                      )}
                    >
                      <Shapes className="h-4 w-4" />
                      Categories
                    </Link>
                  <Link
                      href="/admin/menu/todays-menu"
                      className={cn(
                          'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
                          isActive('/admin/menu/todays-menu') && 'bg-muted text-primary'
                      )}
                  >
                      Today's Menu
                  </Link>
              </nav>
          </div>
        )}
      </div>

      <Link
        href="/admin/reviews"
        className={cn(
          'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
          isActive('/admin/reviews') && 'bg-muted text-primary'
        )}
      >
        <MessageSquare className="h-4 w-4" />
        Review Management
      </Link>

      {/* Collapsible Order Management */}
      <div className='w-full'>
        <button
          onClick={handleOrdersMenuToggle}
          className={cn(
              'flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
              isOrdersActive && 'text-primary'
          )}
        >
          <div className="flex items-center gap-3">
              <ClipboardList className="h-4 w-4" />
              <span>Order Management</span>
          </div>
          <ChevronDown className={cn('h-4 w-4 shrink-0 transition-transform duration-200', isOrdersMenuOpen && 'rotate-180')} />
        </button>
        {isOrdersMenuOpen && (
          <div className="pl-7 pt-1">
              <nav className="grid items-start gap-1 text-sm font-medium">
                  <Link
                      href="/admin/orders"
                      className={cn(
                          'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
                          pathname === '/admin/orders' && 'bg-muted text-primary'
                      )}
                  >
                      Order Dashboard
                  </Link>
                   <Link
                      href="/admin/orders/print-receipt"
                      className={cn(
                        'flex items-center gap-3 rounded-lg pl-4 pr-3 py-2 text-muted-foreground transition-all hover:text-primary',
                        isActive('/admin/orders/print-receipt') && 'bg-muted text-primary'
                      )}
                    >
                      <Printer className="h-4 w-4" />
                      Print Receipt
                    </Link>
              </nav>
          </div>
        )}
      </div>

       <Link
        href="/admin/take-order"
        className={cn(
          'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
          isActive('/admin/take-order') && 'bg-muted text-primary'
        )}
      >
        <ClipboardPlus className="h-4 w-4" />
        Take Order
      </Link>
      <Link
        href="/admin/export-data"
        className={cn(
          'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
          isActive('/admin/export-data') && 'bg-muted text-primary'
        )}
      >
        <FileDown className="h-4 w-4" />
        Export Data
      </Link>
      <Link
        href="#"
        className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary"
      >
        <Package className="h-4 w-4" />
        Inventory
      </Link>
      <Link
        href="/admin/settings"
        className={cn(
          'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
          isActive('/admin/settings') && 'bg-muted text-primary'
        )}
      >
        <Settings className="h-4 w-4" />
        Settings
      </Link>
    </nav>
  );

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      {/* Desktop Sidebar */}
      <div className="hidden border-r bg-muted/40 md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center justify-between border-b px-4 lg:h-[60px] lg:px-6">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <Coffee className="h-6 w-6" />
              <span className="">Selah Admin</span>
            </Link>
            <ThemeToggle />
          </div>
          <div className="flex-1 overflow-y-auto">
            {navLinks}
          </div>
          <div className="mt-auto p-4">
            <Button size="sm" variant="ghost" className="w-full justify-start" onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                Logout
            </Button>
          </div>
        </div>
      </div>
      
      {/* Main Content & Mobile Header */}
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button size="icon" variant="outline" className="shrink-0">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col p-0">
               <div className="flex h-14 items-center border-b px-4">
                <Link href="/" className="flex items-center gap-2 font-semibold">
                  <Coffee className="h-6 w-6" />
                  <span className="">Selah Admin</span>
                </Link>
              </div>
              <div className="flex-1 overflow-y-auto py-2">
                {navLinks}
              </div>
               <div className="mt-auto border-t p-4">
                  <Button size="sm" variant="ghost" className="w-full justify-start" onClick={handleLogout}>
                      <LogOut className="mr-2 h-4 w-4" />
                      Logout
                  </Button>
              </div>
            </SheetContent>
          </Sheet>
          <div className="flex-1 text-center">
             <Link href="/admin" className="flex items-center justify-center gap-2 font-semibold">
              <span className="font-semibold">Selah Admin</span>
            </Link>
          </div>
          <ThemeToggle />
        </header>
        {children}
      </div>
    </div>
  );
}
