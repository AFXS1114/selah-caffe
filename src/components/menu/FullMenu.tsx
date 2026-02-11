'use client';

import { useMemo } from 'react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query } from 'firebase/firestore';
import type { MenuCategory, MenuItem } from '@/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import MenuItemCard from '@/components/menu/MenuItemCard';
import { Skeleton } from '@/components/ui/skeleton';

export default function FullMenu() {
  const firestore = useFirestore();

  // Query all categories without sorting or filtering
  const categoriesCollection = useMemoFirebase(
    () => (firestore ? query(collection(firestore, 'menu_categories')) : null),
    [firestore]
  );
  const { data: allCategories, isLoading: isLoadingCategories } =
    useCollection<MenuCategory>(categoriesCollection);

  // Filter and sort categories on the client-side
  const categories = useMemo(() => {
    if (!allCategories) return null;
    return allCategories
      .filter((cat) => cat.isVisible)
      .sort((a, b) => a.order - b.order);
  }, [allCategories]);

  const menuItemsCollection = useMemoFirebase(
    () => (firestore ? collection(firestore, 'menu_items') : null),
    [firestore]
  );
  const { data: menuItems, isLoading: isLoadingItems } =
    useCollection<MenuItem>(menuItemsCollection);
    
  const isLoading = isLoadingCategories || isLoadingItems;

  return (
    <section className="py-16 md:py-24">
      <div className="container mx-auto px-4 md:px-6">
        <div className="mb-12 text-center">
          <h1 className="font-headline text-5xl md:text-6xl text-primary">Our Menu</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Discover our delightful selection of handcrafted coffee and treats.
          </p>
        </div>

        {isLoading ? (
            <div className="space-y-8">
                <Skeleton className="h-10 w-1/2 mx-auto" />
                <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="flex flex-col gap-4">
                            <Skeleton className="h-48 w-full" />
                            <Skeleton className="h-8 w-3/4" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                    ))}
                </div>
            </div>
        ) : categories && categories.length > 0 ? (
          <Tabs defaultValue={categories[0].id} className="w-full">
            <TabsList className="grid w-full grid-cols-1 md:grid-cols-none md:flex md:justify-center md:gap-4 h-auto bg-transparent">
              {categories.map((category) => (
                <TabsTrigger key={category.id} value={category.id} className="text-lg">
                  {category.name}
                </TabsTrigger>
              ))}
            </TabsList>

            {categories.map((category) => (
              <TabsContent key={category.id} value={category.id}>
                <div className="grid grid-cols-1 gap-8 pt-12 md:grid-cols-2 lg:grid-cols-3">
                  {menuItems
                    ?.filter((item) => item.categoryId === category.id)
                    .map((item) => (
                      <MenuItemCard key={item.id} item={item} />
                    ))}
                </div>
                {menuItems?.filter((item) => item.categoryId === category.id).length === 0 && (
                    <p className="col-span-full text-center text-muted-foreground pt-12">
                        No items in this category yet.
                    </p>
                )}
              </TabsContent>
            ))}
          </Tabs>
        ) : (
          <p className="col-span-full text-center text-muted-foreground">
            The menu is currently empty. Please check back later!
          </p>
        )}
      </div>
    </section>
  );
}
