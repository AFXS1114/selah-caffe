'use client';

import { useMemo } from 'react';
import { collection, query, where } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart';
import { Pie, PieChart, Cell } from 'recharts';
import type { Order } from '@/types';
import { Skeleton } from '../ui/skeleton';
import { TrendingUp, PieChart as PieChartIcon } from 'lucide-react';

export default function PopularItemsChart() {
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
    
  const chartData = useMemo(() => {
    if (!completedOrders) {
      return [];
    }

    const itemCounts = new Map<string, number>();

    completedOrders.forEach(order => {
      order.items.forEach(item => {
        itemCounts.set(item.name, (itemCounts.get(item.name) || 0) + item.quantity);
      });
    });

    const sortedData = Array.from(itemCounts.entries())
      .map(([name, quantity]) => ({ name, quantity }))
      .sort((a, b) => b.quantity - a.quantity);
      
    return sortedData;

  }, [completedOrders]);
  
  // Take top 5 items and group the rest into 'Others'
  const topItems = chartData.slice(0, 5);
  const otherItemsCount = chartData.slice(5).reduce((acc, item) => acc + item.quantity, 0);

  const finalChartData = [...topItems];
  if(otherItemsCount > 0){
      finalChartData.push({ name: 'Others', quantity: otherItemsCount });
  }

  const chartConfig = useMemo(() => {
    const config: { [key: string]: { label: string; color: string } } = {};
    finalChartData.forEach((item, index) => {
      // Sanitize name for use as a key, as it might contain special characters
      const key = item.name.replace(/[^a-zA-Z0-9]/g, '');
      config[key] = {
        label: item.name,
        color: `hsl(var(--chart-${(index % 5) + 1}))`,
      };
    });
    return config;
  }, [finalChartData]);


  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent className="flex justify-center items-center h-64">
           <Skeleton className="h-48 w-48 rounded-full" />
        </CardContent>
      </Card>
    );
  }
  
  if(chartData.length === 0){
      return (
          <Card>
              <CardHeader>
                  <CardTitle className="flex items-center gap-2"><TrendingUp /> Most Popular Items</CardTitle>
                  <CardDescription>A breakdown of your best-selling menu items.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center h-64 gap-4 text-center">
                  <PieChartIcon className="h-12 w-12 text-muted-foreground" />
                  <p className="text-muted-foreground">No completed orders yet.</p>
                  <p className="text-sm text-muted-foreground">Complete some orders to see your popular items here.</p>
              </CardContent>
          </Card>
      )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><TrendingUp /> Most Popular Items</CardTitle>
        <CardDescription>A breakdown of your best-selling menu items based on quantity sold.</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="mx-auto aspect-square max-h-[300px]">
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent nameKey="quantity" />} />
            <Pie data={finalChartData} dataKey="quantity" nameKey="name" cx="50%" cy="50%" innerRadius={60}>
                 {finalChartData.map((entry, index) => {
                    const key = entry.name.replace(/[^a-zA-Z0-9]/g, '');
                    return <Cell key={`cell-${index}`} fill={chartConfig[key]?.color} />
                 })}
            </Pie>
            <ChartLegend content={<ChartLegendContent />} />
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
