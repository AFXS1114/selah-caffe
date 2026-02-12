'use client';

import { useState, useEffect, useMemo } from 'react';
import { collection, query, where } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { format } from 'date-fns';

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
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Printer, Loader2 } from 'lucide-react';
import type { Order } from '@/types';

// A component to render the receipt details
const Receipt = ({ order, storeName = "Selah Coffee" }: { order: Order, storeName?: string }) => {
  const formatPrice = (price: number) => new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(price);
  
  return (
      <div className="text-sm font-mono bg-white text-black p-4">
          <div className="text-center">
              <h3 className="font-bold text-lg">{storeName}</h3>
              <p>Official Receipt</p>
              <p className="text-xs">{order.createdAt?.toDate ? format(order.createdAt.toDate(), 'MMM d, yyyy, h:mm a') : ''}</p>
              <p className="text-xs">Order ID: {order.id.substring(0, 8)}</p>
          </div>
          <Separator className="my-2 bg-black" />
          <div>
              <p>Customer: {order.customerInfo}</p>
          </div>
          <Separator className="my-2 bg-black" />
          <div className="space-y-1">
              {order.items.map((item, index) => (
                  <div key={index} className="grid grid-cols-[1fr_auto_auto]">
                      <span className="truncate">{item.quantity}x {item.name}</span>
                      <span className="text-right px-2">{formatPrice(item.price)}</span>
                      <span className="text-right">{formatPrice(item.price * item.quantity)}</span>
                  </div>
              ))}
          </div>
          <Separator className="my-2 border-dashed border-black" />
          <div className="space-y-1 font-bold">
              <div className="flex justify-between">
                  <span>TOTAL</span>
                  <span>{formatPrice(order.total)}</span>
              </div>
          </div>
          <Separator className="my-2 bg-black" />
          <div className="text-center text-xs mt-2">
              <p>Thank you for your purchase!</p>
          </div>
      </div>
  );
};


export default function PrintReceiptPage() {
    const firestore = useFirestore();
    const [filterDate, setFilterDate] = useState<string>('');
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [isReceiptOpen, setIsReceiptOpen] = useState(false);

    useEffect(() => {
        // Set default date to today on client-side
        setFilterDate(format(new Date(), 'yyyy-MM-dd'));
    }, []);

    const completedOrdersQuery = useMemoFirebase(
        () =>
          firestore
            ? query(
                collection(firestore, 'orders'),
                where('status', '==', 'completed')
              )
            : null,
        [firestore]
    );

    const { data: completedOrders, isLoading } = useCollection<Order>(completedOrdersQuery);
    
    const filteredOrders = useMemo(() => {
        if (!completedOrders) return [];

        const sortedOrders = [...completedOrders].sort((a,b) => (b.createdAt?.toDate()?.getTime() || 0) - (a.createdAt?.toDate()?.getTime() || 0));

        if (!filterDate) return sortedOrders;

        const [y, m, d] = filterDate.split('-').map(Number);
        const selectedDateStart = new Date(y, m - 1, d);
        selectedDateStart.setHours(0, 0, 0, 0);

        const selectedDateEnd = new Date(y, m - 1, d);
        selectedDateEnd.setHours(23, 59, 59, 999);

        return sortedOrders.filter(order => {
            const orderDate = order.createdAt.toDate();
            return orderDate >= selectedDateStart && orderDate <= selectedDateEnd;
        });
    }, [completedOrders, filterDate]);

    const handlePrintClick = (order: Order) => {
        setSelectedOrder(order);
        setIsReceiptOpen(true);
    };
    
    const handlePrint = () => {
        window.print();
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat("en-PH", {
          style: "currency",
          currency: "PHP",
        }).format(price);
    };

    return (
        <>
            <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 print:hidden">
                <div className="flex items-center justify-between">
                    <h1 className="text-lg font-semibold md:text-2xl">Print Receipt</h1>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Completed Orders</CardTitle>
                        <CardDescription>Select a date to find an order, then click Print to generate a receipt.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid w-full max-w-sm items-center gap-1.5">
                            <Label htmlFor="date-filter">Filter by Date</Label>
                            <Input 
                              id="date-filter"
                              type="date" 
                              value={filterDate}
                              onChange={(e) => setFilterDate(e.target.value)}
                              className="w-[180px]"
                            />
                        </div>

                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Customer</TableHead>
                                    <TableHead>Time</TableHead>
                                    <TableHead className="text-right">Total</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    <TableRow><TableCell colSpan={4} className="text-center h-24"><Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" /></TableCell></TableRow>
                                ) : filteredOrders.length > 0 ? (
                                    filteredOrders.map((order) => (
                                        <TableRow key={order.id}>
                                            <TableCell className="font-medium">{order.customerInfo}</TableCell>
                                            <TableCell>{order.createdAt?.toDate ? format(order.createdAt.toDate(), 'p') : 'N/A'}</TableCell>
                                            <TableCell className="text-right">{formatPrice(order.total)}</TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="outline" size="sm" onClick={() => handlePrintClick(order)}>
                                                    <Printer className="mr-2 h-4 w-4" />
                                                    Print
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow><TableCell colSpan={4} className="text-center h-24">No completed orders for this date.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </main>

            <Dialog open={isReceiptOpen} onOpenChange={setIsReceiptOpen}>
                <DialogContent className="sm:max-w-xs p-0 border-none print:shadow-none print:m-0 print:p-0 print:max-w-full print:w-full print:h-full">
                    {selectedOrder && <Receipt order={selectedOrder} />}
                    <DialogFooter className="p-4 border-t print:hidden">
                        <Button variant="outline" onClick={() => setIsReceiptOpen(false)}>Close</Button>
                        <Button onClick={handlePrint}>
                            <Printer className="mr-2 h-4 w-4" />
                            Confirm Print
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
