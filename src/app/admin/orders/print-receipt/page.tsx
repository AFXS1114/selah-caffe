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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription as DialogDesc,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Printer, Loader2, Bluetooth } from 'lucide-react';
import type { Order } from '@/types';
import { useToast } from '@/hooks/use-toast';


// A component to render the receipt details for screen/system printing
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
          <div className="space-y-2">
              {order.items.map((item, index) => (
                <div key={index}>
                    <span>{item.quantity}x {item.name}</span>
                    <div className="text-right">{formatPrice(item.price * item.quantity)}</div>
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
    const { toast } = useToast();
    const [filterDate, setFilterDate] = useState<string>('');
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [isReceiptOpen, setIsReceiptOpen] = useState(false);
    const [isActionInProgress, setIsActionInProgress] = useState(false);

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

    const handleBluetoothPrint = async () => {
        if (!selectedOrder) return;

        if (!('bluetooth' in navigator)) {
            toast({
                variant: 'destructive',
                title: 'Web Bluetooth Not Supported',
                description: 'Your browser does not support this feature. Please use Chrome on Desktop, Mac, or Android.',
            });
            return;
        }
        
        setIsActionInProgress(true);
        toast({ title: 'Preparing Receipt Data...' });

        try {
            // Helper to build the ESC/POS command buffer
            const formatReceiptForBluetooth = (order: Order, storeName = "Selah Coffee"): Uint8Array => {
                const encoder = new TextEncoder();
                let commands = new Uint8Array();

                const append = (text: string | Uint8Array) => {
                    const toAppend = typeof text === 'string' ? encoder.encode(text) : text;
                    const newCommands = new Uint8Array(commands.length + toAppend.length);
                    newCommands.set(commands);
                    newCommands.set(toAppend, commands.length);
                    commands = newCommands;
                };

                // ESC/POS commands
                const INIT = new Uint8Array([0x1B, 0x40]);
                const CENTER = new Uint8Array([0x1B, 0x61, 0x01]);
                const LEFT = new Uint8Array([0x1B, 0x61, 0x00]);
                const BOLD_ON = new Uint8Array([0x1B, 0x45, 0x01]);
                const BOLD_OFF = new Uint8Array([0x1B, 0x45, 0x00]);

                append(INIT);
                append(CENTER);
                append(BOLD_ON);
                append(`${storeName}\n`);
                append(BOLD_OFF);
                append(`Official Receipt\n`);
                append(`${order.createdAt?.toDate ? format(order.createdAt.toDate(), 'MMM d, yyyy, h:mm a') : ''}\n`);
                append(`Order ID: ${order.id.substring(0, 8)}\n`);
                append('--------------------------------\n');
                
                append(LEFT);
                append(`Customer: ${order.customerInfo}\n`);
                append('--------------------------------\n');

                order.items.forEach(item => {
                    append(`${item.quantity}x ${item.name}\n`);
                    const itemTotal = formatPrice(item.price * item.quantity);
                    append(' '.repeat(32 - itemTotal.length) + itemTotal + '\n');
                });
                
                append('--------------------------------\n');

                append(BOLD_ON);
                append(' '.repeat(32 - 5 - formatPrice(order.total).length) + 'TOTAL ' + formatPrice(order.total) + '\n');
                append(BOLD_OFF);

                append('--------------------------------\n');
                append(CENTER);
                append(`Thank you for your purchase!\n\n\n`);

                return commands;
            };
            
            const data = formatReceiptForBluetooth(selectedOrder);

            toast({ title: 'Requesting Bluetooth Device', description: 'Please select your printer.' });
            
            const device = await navigator.bluetooth.requestDevice({
                acceptAllDevices: true,
                optionalServices: ['00001101-0000-1000-8000-00805f9b34fb'] // Serial Port Profile, common for printers
            });

            if (!device?.gatt) {
                throw new Error('Could not connect to the selected device.');
            }

            toast({ title: 'Connecting...', description: `Connecting to ${device.name}...`});
            const server = await device.gatt.connect();
            const services = await server.getPrimaryServices();

            // Find a writable characteristic
            let writableCharacteristic: BluetoothRemoteGATTCharacteristic | null = null;
            for (const service of services) {
                const characteristics = await service.getCharacteristics();
                const found = characteristics.find(c => c.properties.write || c.properties.writeWithoutResponse);
                if (found) {
                    writableCharacteristic = found;
                    break;
                }
            }

            if (!writableCharacteristic) {
                device.gatt.disconnect();
                throw new Error("No writable characteristic found on the device. Cannot print.");
            }
            
            toast({ title: 'Printing...', description: 'Sending data to the printer.'});

            // Split data into chunks to avoid exceeding MTU size limits
            const chunkSize = 100; // A safe chunk size
            for (let i = 0; i < data.length; i += chunkSize) {
                const chunk = data.slice(i, i + chunkSize);
                await writableCharacteristic.writeValueWithoutResponse(chunk);
            }

            toast({ title: 'Print Successful!', description: 'The receipt has been sent to the printer.' });
            device.gatt.disconnect();

        } catch (error: any) {
            console.error('Bluetooth Print Error:', error);
            if (error.name === 'NotFoundError') {
                 toast({
                    variant: 'destructive',
                    title: 'No Printer Selected',
                    description: 'You did not select a printer from the list.',
                });
            } else if (error.name === 'SecurityError') {
                toast({
                    variant: 'destructive',
                    title: 'Permission Denied by Browser',
                    description: "The browser's security policy has disallowed access to Bluetooth. This can happen if the app is run in a secure context (like an iframe) that hasn't been granted permission.",
                });
            }
            else {
                toast({
                    variant: 'destructive',
                    title: 'Bluetooth Print Failed',
                    description: error.message || 'Could not connect or print. Make sure the printer is on and in range.',
                });
            }
        } finally {
            setIsActionInProgress(false);
        }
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
                    <DialogHeader className="p-4 pb-2 print:hidden">
                        <DialogTitle>Print Receipt</DialogTitle>
                        {selectedOrder && (
                            <DialogDesc>
                                Preview for Order ID: {selectedOrder.id.substring(0, 8)}
                            </DialogDesc>
                        )}
                    </DialogHeader>
                    {selectedOrder && <Receipt order={selectedOrder} />}
                    <DialogFooter className="p-4 border-t print:hidden sm:justify-between">
                         <Button variant="outline" onClick={() => setIsReceiptOpen(false)} disabled={isActionInProgress}>Close</Button>
                        <div className="flex gap-2 mt-2 sm:mt-0">
                            <Button onClick={handlePrint} disabled={isActionInProgress}>
                                <Printer className="mr-2 h-4 w-4" />
                                Print (System)
                            </Button>
                             <Button onClick={handleBluetoothPrint} disabled={isActionInProgress}>
                                {isActionInProgress ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <Bluetooth className="mr-2 h-4 w-4" />
                                )}
                                Print (Bluetooth)
                            </Button>
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
