'use client';

import { useState, useMemo, useEffect } from 'react';
import { collection, query, where } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { format, subDays } from 'date-fns';
import * as XLSX from 'xlsx';

import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Calendar as CalendarIcon, FileDown, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Order } from '@/types';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';


type SalesItem = {
  date: string;
  menuName: string;
  quantity: number;
  price: number;
  total: number;
};

export default function ExportDataPage() {
  const firestore = useFirestore();
  const [fromDate, setFromDate] = useState<Date | undefined>();
  const [toDate, setToDate] = useState<Date | undefined>();

  useEffect(() => {
    setFromDate(subDays(new Date(), 29));
    setToDate(new Date());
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
            const fromDateStart = new Date(fromDate);
            fromDateStart.setHours(0, 0, 0, 0);
            if (orderDate < fromDateStart) return false;
        }
        if (toDate) {
            const toDateEnd = new Date(toDate);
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

    const fromDateStr = fromDate ? format(fromDate, 'yyyy-MM-dd') : 'start';
    const toDateStr = toDate ? format(toDate, 'yyyy-MM-dd') : 'today';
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
              <div className="flex flex-col sm:items-end gap-2">
                 <div className="flex items-center gap-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-[180px] justify-start text-left font-normal",
                            !fromDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {fromDate ? format(fromDate, "LLL dd, y") : <span>From Date</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={fromDate}
                          onSelect={setFromDate}
                          disabled={(date) =>
                            (toDate && date > toDate) || date > new Date()
                          }
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <span className="text-muted-foreground">-</span>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-[180px] justify-start text-left font-normal",
                            !toDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {toDate ? format(toDate, "LLL dd, y") : <span>To Date</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={toDate}
                          onSelect={setToDate}
                          disabled={(date) =>
                            (fromDate && date < fromDate) || date > new Date()
                          }
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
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
