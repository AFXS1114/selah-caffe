'use client';

import { useState, useMemo, useEffect } from 'react';
import { collection, query, where } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { format, subDays } from 'date-fns';
import * as XLSX from 'xlsx';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { FileDown, Loader2 } from 'lucide-react';
import type { Order } from '@/types';


type SalesItem = {
  date: string;
  menuName: string;
  quantity: number;
  price: number;
  total: number;
};

export default function ExportDataPage() {
  const firestore = useFirestore();
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');

  useEffect(() => {
    setToDate(format(new Date(), 'yyyy-MM-dd'));
    setFromDate(format(subDays(new Date(), 29), 'yyyy-MM-dd'));
  }, []);

  const completedOrdersQuery = useMemoFirebase(
    () =>
      firestore
        ? query(
            collection(firestore, 'orders'),
            where('status', '==', 'completed'),
          )
        : null,
    [firestore]
  );

  const { data: completedOrders, isLoading } = useCollection<Order>(completedOrdersQuery);

  const salesData: SalesItem[] = useMemo(() => {
    if (!completedOrders) return [];

    // Filter orders first based on the selected date range
    const filteredOrders = completedOrders.filter(order => {
        const orderDate = order.createdAt.toDate();
        if (fromDate) {
            const [y, m, d] = fromDate.split('-').map(Number);
            const fromDateStart = new Date(y, m - 1, d);
            fromDateStart.setHours(0, 0, 0, 0);
            if (orderDate < fromDateStart) return false;
        }
        if (toDate) {
            const [y, m, d] = toDate.split('-').map(Number);
            const toDateEnd = new Date(y, m - 1, d);
            toDateEnd.setHours(23, 59, 59, 999);
            if (orderDate > toDateEnd) return false;
        }
        return true;
    });

    // Aggregate items from the filtered orders
    const aggregationMap = new Map<string, SalesItem>();
    
    for (const order of filteredOrders) {
        const dateStr = format(order.createdAt.toDate(), 'yyyy-MM-dd');
        for (const item of order.items) {
            const key = `${dateStr}-${item.name}`; // Unique key per day per item
            const existing = aggregationMap.get(key);

            if (existing) {
                existing.quantity += item.quantity;
                existing.total += item.price * item.quantity;
            } else {
                aggregationMap.set(key, {
                    date: dateStr,
                    menuName: item.name,
                    quantity: item.quantity,
                    price: item.price,
                    total: item.price * item.quantity,
                });
            }
        }
    }

    // Convert map to array and sort
    const aggregatedData = Array.from(aggregationMap.values());
    return aggregatedData.sort((a, b) => {
        if (a.date > b.date) return -1;
        if (a.date < b.date) return 1;
        if (a.menuName < b.menuName) return -1;
        if (a.menuName > b.menuName) return 1;
        return 0;
    });

  }, [completedOrders, fromDate, toDate]);
  
  const grandTotal = useMemo(() => {
      return salesData.reduce((acc, item) => acc + item.total, 0);
  }, [salesData]);

  const handleExport = () => {
    const exportItems = salesData.map(item => ({
        Date: item.date,
        Menu: item.menuName,
        Quantity: item.quantity,
        Price: item.price,
        'Total Sales': item.total,
    }));
    
    const worksheet = XLSX.utils.json_to_sheet(exportItems);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sales Data');
    
    // Add a row for the grand total
    if (exportItems.length > 0) {
        XLSX.utils.sheet_add_aoa(worksheet, [
            ["", "", "", "Grand Total:", grandTotal]
        ], { origin: -1 });
    }

    const fromDateStr = fromDate || 'start';
    const toDateStr = toDate || 'today';
    XLSX.writeFile(workbook, `Selah_Sales_${fromDateStr}_to_${toDateStr}.xlsx`);
  };
  
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(price);
  };
  
  return (
    <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">Export Sales Data</h1>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div>
                <CardTitle>Sales Report</CardTitle>
                <CardDescription>View and export sales data within a specific date range.</CardDescription>
              </div>
              <div className="flex flex-col sm:items-end gap-4">
                 <div className="flex flex-col sm:flex-row items-start sm:items-end gap-2">
                    <div className="grid w-full max-w-sm items-center gap-1.5">
                      <Label htmlFor="date-from">From</Label>
                      <Input 
                        id="date-from"
                        type="date" 
                        value={fromDate}
                        onChange={(e) => setFromDate(e.target.value)}
                        className="w-[180px]"
                        max={toDate || undefined}
                      />
                    </div>
                    <div className="grid w-full max-w-sm items-center gap-1.5">
                       <Label htmlFor="date-to">To</Label>
                       <Input 
                        id="date-to"
                        type="date" 
                        value={toDate}
                        onChange={(e) => setToDate(e.target.value)}
                        className="w-[180px]"
                        min={fromDate || undefined}
                        max={format(new Date(), 'yyyy-MM-dd')}
                      />
                    </div>
                </div>
                <Button onClick={handleExport} disabled={isLoading || salesData.length === 0}>
                  <FileDown className="mr-2 h-4 w-4" />
                  Export to Excel
                </Button>
              </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Menu</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Total Sales</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={5} className="text-center h-24"><Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" /></TableCell></TableRow>
              ) : salesData.length > 0 ? (
                <>
                    {salesData.map((item, index) => (
                    <TableRow key={index}>
                        <TableCell>{item.date}</TableCell>
                        <TableCell className="font-medium">{item.menuName}</TableCell>
                        <TableCell className="text-right">{item.quantity}</TableCell>
                        <TableCell className="text-right">{formatPrice(item.price)}</TableCell>
                        <TableCell className="text-right">{formatPrice(item.total)}</TableCell>
                    </TableRow>
                    ))}
                     <TableRow className="font-bold bg-muted/50 hover:bg-muted/60">
                        <TableCell colSpan={4} className="text-right text-base">Grand Total</TableCell>
                        <TableCell className="text-right text-base">{formatPrice(grandTotal)}</TableCell>
                    </TableRow>
                </>
              ) : (
                <TableRow><TableCell colSpan={5} className="text-center h-24">No sales data for the selected period.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </main>
  );
}
