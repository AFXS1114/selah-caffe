'use client';

import { useMemo } from 'react';
import { collection, query, where } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Skeleton } from '../ui/skeleton';
import type { Order } from '@/types';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Coffee } from 'lucide-react';

export default function TopMenuItems() {
  const firestore = useFirestore();

  const completedOrdersQuery = useMemoFirebase(
    () =>
      firestore
        ? query(collection(firestore, 'orders'), where('status', '==', 'completed'))
        : null,
    [firestore]
  );
  const { data: completedOrders, isLoading } =
    useCollection<Order>(completedOrdersQuery);

  const topItems = useMemo(() => {
    if (!completedOrders) {
      return [];
    }

    const itemCounts = new Map<string, { quantity: number; total: number }>();

    completedOrders.forEach(order => {
      order.items.forEach(item => {
        const existing = itemCounts.get(item.name) || { quantity: 0, total: 0 };
        itemCounts.set(item.name, {
          quantity: existing.quantity + item.quantity,
          total: existing.total + (item.price * item.quantity),
        });
      });
    });

    return Array.from(itemCounts.entries())
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5); // top 5
  }, [completedOrders]);
  
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(price);
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </CardHeader>
        <CardContent className="space-y-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex items-center">
              <Skeleton className="h-9 w-9 rounded-full" />
              <div className="ml-4 space-y-1">
                 <Skeleton className="h-4 w-24" />
                 <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-5 w-8 ml-auto" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Selling Items</CardTitle>
        <CardDescription>
          Your best-selling items from all completed orders.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {topItems.length > 0 ? (
          <div className="space-y-6">
            {topItems.map((item) => (
              <div key={item.name} className="flex items-center">
                <Avatar className="h-9 w-9">
                  {/* In a real app, you might fetch the item's image URL from the menu_items collection */}
                  <AvatarFallback>
                    <Coffee className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
                <div className="ml-4 space-y-1">
                  <p className="text-sm font-medium leading-none">{item.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatPrice(item.total)} in revenue
                  </p>
                </div>
                <div className="ml-auto font-medium">{item.quantity} sold</div>
              </div>
            ))}
          </div>
        ) : (
           <p className="text-sm text-muted-foreground text-center pt-8">No sales data yet.</p>
        )}
      </CardContent>
    </Card>
  );
}
