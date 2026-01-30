"use client";

import { useEffect, useState } from 'react';
import MenuItemCard from "./MenuItemCard";
import { useFirestore } from "@/firebase";
import { collection, query, where, limit, getDocs } from "firebase/firestore";
import type { MenuItem } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";

export default function MenuList() {
  const firestore = useFirestore();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Don't run the effect if the firestore instance isn't available yet
    if (!firestore) {
      return;
    }

    const loadMenuItems = async () => {
      try {
        const q = query(
          collection(firestore, 'menu_items'),
          where('showInTodaysMenu', '==', true),
          limit(6)
        );

        const snap = await getDocs(q);
        setMenuItems(
          snap.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          })) as MenuItem[]
        );
      } catch (err) {
        console.error('Failed to load menu items:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadMenuItems();
  }, [firestore]); // Rerun the effect when firestore becomes available

  return (
    <section id="menu" className="py-16 md:py-24 bg-secondary/30">
      <div className="container mx-auto px-4 md:px-6">
        <div className="mb-12 text-center">
          <h2 className="font-headline text-4xl md:text-5xl text-primary">
            Today's Menu
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Handcrafted with passion, just for you.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {isLoading &&
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex flex-col gap-4">
                <Skeleton className="h-48 w-full" />
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-10 w-full" />
                <div className="flex justify-between">
                  <Skeleton className="h-8 w-1/4" />
                  <Skeleton className="h-10 w-2/5" />
                </div>
              </div>
            ))}

          {!isLoading && menuItems.length > 0 ? (
            menuItems.map(item => <MenuItemCard key={item.id} item={item} />)
          ) : (
            !isLoading && (
              <p className="col-span-full text-center text-muted-foreground">
                No featured items on the menu today. Check back soon!
              </p>
            )
          )}
        </div>
      </div>
    </section>
  );
}
