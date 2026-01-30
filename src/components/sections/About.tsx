'use client';

import { doc } from 'firebase/firestore';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import type { SiteSettings } from '@/types';

export default function About() {
  const firestore = useFirestore();
  const settingsDocRef = useMemoFirebase(
    () => (firestore ? doc(firestore, 'settings', 'config') : null),
    [firestore]
  );
  const { data: settings, isLoading } = useDoc<SiteSettings>(settingsDocRef);

  // Split content by double newlines to create paragraphs
  // Correctly uses optional chaining to prevent error if settings or aboutContent are null/undefined
  const paragraphs = settings?.aboutContent?.split('\n\n') || [];

  return (
    <section id="about" className="py-16 md:py-24">
      <div className="container mx-auto max-w-3xl px-4 text-center md:px-6">
        <h2 className="font-headline text-4xl md:text-5xl text-primary">About Selah</h2>
        <div className="mt-8 space-y-4 text-lg text-foreground/80">
          {isLoading && (
            <>
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-6 w-5/6" />
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-6 w-3/4" />
            </>
          )}
          {!isLoading && paragraphs.map((p, index) => <p key={index}>{p}</p>)}
           {!isLoading && !settings && (
            <p>
              Welcome to Selah! You can edit this text in the admin settings.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
