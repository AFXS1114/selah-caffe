'use client';

import { useMemo } from 'react';
import { collection, query } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { DollarSign, Package, Activity } from 'lucide-react';
import type { Order } from '@/types';

export default function DashboardStats() {
  const firestore = useFirestore();

  const ordersQuery = useMemoFirebase(
    () => (firestore ? query(collection(firestore, 'orders')) : null),
    [firestore]
  );
  const { data: allOrders, isLoading } = useCollection<Order>(ordersQuery);

  const stats = useMemo(() => {
    if (!allOrders) {
      return {
        totalRevenueToday: 0,
        totalOrdersToday: 0,
        activeOrders: 0,
      };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const ordersToday = allOrders.filter(order => order.createdAt?.toDate() >= today);

    const totalRevenueToday = ordersToday.reduce((acc, order) => {
        if (order.status === 'completed') {
            return acc + order.total;
        }
        return acc;
    }, 0);
    
    const totalOrdersToday = ordersToday.length;
    
    const activeOrders = allOrders.filter(order => order.status === 'pending' || order.status === 'preparing').length;

    return { totalRevenueToday, totalOrdersToday, activeOrders };
  }, [allOrders]);
  
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(price);
  };

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Revenue (Today)</CardTitle>
          <DollarSign className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatPrice(stats.totalRevenueToday)}</div>
          <p className="text-xs text-muted-foreground">From completed orders</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Sales (Today)</CardTitle>
          <Package className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">+{stats.totalOrdersToday}</div>
           <p className="text-xs text-muted-foreground">Total orders placed today</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Active Orders</CardTitle>
          <Activity className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.activeOrders}</div>
          <p className="text-xs text-muted-foreground">Pending & preparing right now</p>
        </CardContent>
      </Card>
    </div>
  );
}
