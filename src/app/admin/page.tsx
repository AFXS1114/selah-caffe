'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { seedReviews } from '@/lib/seed';
import { Loader2 } from 'lucide-react';

export default function AdminPage() {
  const [isSeeding, setIsSeeding] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  const handleSeedData = async () => {
    if (!firestore) {
        toast({
            variant: 'destructive',
            title: 'Firestore not available',
            description: 'Please try again later.',
        });
        return;
    }

    setIsSeeding(true);
    try {
        await seedReviews(firestore);
        toast({
            title: 'Success!',
            description: 'Sample reviews have been added to your database.',
        });
    } catch (error: any) {
        toast({
            variant: 'destructive',
            title: 'Uh oh! Something went wrong.',
            description: error.message || 'Could not add sample reviews.',
        });
    } finally {
        setIsSeeding(false);
    }
  };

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
          <div className="flex flex-col items-center gap-4 text-center">
            <h3 className="text-2xl font-bold tracking-tight">
              Welcome, Manager!
            </h3>
            <p className="text-sm text-muted-foreground">
              You can manage your store from here. Select an option from the sidebar.
            </p>
            <Button onClick={handleSeedData} disabled={isSeeding}>
              {isSeeding ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Seeding...</>
              ) : (
                'Seed Sample Reviews'
              )}
            </Button>
            <p className="text-xs text-muted-foreground">(This will add 4 sample customer reviews to your database)</p>
          </div>
        </div>
      </main>
    </>
  );
}
