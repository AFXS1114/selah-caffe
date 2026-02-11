'use client';

import { useState, useMemo } from 'react';
import { collection, query, where } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { format, subDays } from 'date-fns';
import * as XLSX from 'xlsx';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { CalendarIcon, FileDown, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Order } from '@/types';

type SalesItem = {
  date: string;
  menuName: string;
  quantity: number;
  price: number;
  total: number;
  createdAt: Date;
};

export default function ExportDataPage() {
  const firestore = useFirestore();
  const [fromDate, setFromDate] = useState<Date | undefined>(subDays(new Date(), 29));
  const [toDate, setToDate] = useState<Date | undefined>(new Date());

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
    
    const flattened = completedOrders.flatMap(order => 
        order.items.map(item => ({
            date: format(order.createdAt.toDate(), 'yyyy-MM-dd'),
            menuName: item.name,
            quantity: item.quantity,
            price: item.price,
            total: item.price * item.quantity,
            createdAt: order.createdAt.toDate(),
        }))
    );

    let filteredData = flattened;
    if (fromDate) {
      filteredData = flattened.filter(item => {
          const itemDate = item.createdAt;
          const fromDateStart = new Date(fromDate);
          fromDateStart.setHours(0, 0, 0, 0);

          if (toDate) {
              const toDateEnd = new Date(toDate);
              toDateEnd.setHours(23, 59, 59, 999);
              return itemDate >= fromDateStart && itemDate <= toDateEnd;
          }
          return itemDate >= fromDateStart;
      });
    }

    return filteredData.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  }, [completedOrders, fromDate, toDate]);
  
  const grandTotal = useMemo(() => {
      return salesData.reduce((acc, item) => acc + item.total, 0);
  }, [salesData]);

  const handleExport = () => {
    const exportItems = salesData.map(item => ({
        Date: item.date,
        Menu: item.menuName,
        Price: item.price,
        'Total Sales': item.total,
    }));
    
    const worksheet = XLSX.utils.json_to_sheet(exportItems);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sales Data');
    
    // Add a row for the grand total
    if (exportItems.length > 0) {
        XLSX.utils.sheet_add_aoa(worksheet, [
            ["", "", "Grand Total:", grandTotal]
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
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle>Sales Report</CardTitle>
                <CardDescription>View and export sales data within a specific date range.</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                 <div className="flex items-center gap-2">
                    <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            id="date-from"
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
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={fromDate}
                            onSelect={setFromDate}
                            initialFocus
                          />
                        </PopoverContent>
                    </Popover>
                    <span className="text-muted-foreground">-</span>
                    <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            id="date-to"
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
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={toDate}
                            onSelect={setToDate}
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
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Total Sales</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={4} className="text-center h-24"><Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" /></TableCell></TableRow>
              ) : salesData.length > 0 ? (
                <>
                    {salesData.map((item, index) => (
                    <TableRow key={index}>
                        <TableCell>{item.date}</TableCell>
                        <TableCell className="font-medium">{item.menuName}</TableCell>
                        <TableCell className="text-right">{formatPrice(item.price)}</TableCell>
                        <TableCell className="text-right">{formatPrice(item.total)}</TableCell>
                    </TableRow>
                    ))}
                     <TableRow className="font-bold bg-muted/50 hover:bg-muted/60">
                        <TableCell colSpan={3} className="text-right text-base">Grand Total</TableCell>
                        <TableCell className="text-right text-base">{formatPrice(grandTotal)}</TableCell>
                    </TableRow>
                </>
              ) : (
                <TableRow><TableCell colSpan={4} className="text-center h-24">No sales data for the selected period.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </main>
  );
}
