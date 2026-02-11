'use client';

import { useEffect, useState } from 'react';
import ReviewCard from './ReviewCard';
import { collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import type { Review } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';

export default function ReviewList() {
  const firestore = useFirestore();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Don't run the effect if the firestore instance isn't available yet
    if (!firestore) {
      return;
    }

    const loadReviews = async () => {
      try {
        // First, query the most recent reviews
        const q = query(
          collection(firestore, 'reviews'),
          orderBy('createdAt', 'desc'),
          limit(20) // Fetch a larger batch to filter from
        );

        const snap = await getDocs(q);
        
        // Now, filter them on the client-side
        const allReviews = snap.docs.map(d => ({ id: d.id, ...d.data() } as Review));
        const visibleReviews = allReviews.filter(review => review.showOnHomepage).slice(0, 6);

        setReviews(visibleReviews);
      } catch (error) {
        console.error("Error loading reviews:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadReviews();
  }, [firestore]); // Rerun the effect when firestore becomes available

  return (
    <section id="reviews" className="py-16 md:py-24 bg-background">
      <div className="container mx-auto px-4 md:px-6">
        <div className="mb-12 text-center">
          <h2 className="font-headline text-4xl md:text-5xl text-primary">
            What Our Customers Say
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Hear from our community of coffee lovers.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {isLoading &&
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex flex-col space-y-3">
                <Skeleton className="h-[125px] w-full rounded-xl" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-4 w-3/5" />
                </div>
              </div>
            ))}

          {!isLoading && reviews.length > 0 ? (
            reviews.map(review => <ReviewCard key={review.id} review={review} />)
          ) : (
            !isLoading && (
              <p className="col-span-full text-center text-muted-foreground">
                No reviews yet. Be the first to share your thoughts!
              </p>
            )
          )}
        </div>
      </div>
    </section>
  );
}
