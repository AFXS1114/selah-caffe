'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Printer, Search } from 'lucide-react';
import { useState } from 'react';

export default function PrintReceiptPage() {
    const [orderId, setOrderId] = useState('');

    const handlePrint = () => {
        // In a real app, this would fetch order data and format it for printing.
        // For now, it just opens the browser's print dialog for the current page.
        if(orderId) {
            alert(`Printing receipt for Order ID: ${orderId}. This is a placeholder action.`);
            window.print();
        } else {
            alert("Please enter an Order ID.");
        }
    };

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold md:text-2xl">Print Receipt</h1>
            </div>

            <div className="flex items-center justify-center py-20">
                <Card className="w-full max-w-md">
                    <CardHeader>
                        <CardTitle>Find and Print Order Receipt</CardTitle>
                        <CardDescription>
                            Enter the Order ID to generate a printable receipt.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex gap-2">
                        <div className="relative flex-grow">
                             <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                             <Input 
                                placeholder="Enter Order ID..."
                                value={orderId}
                                onChange={(e) => setOrderId(e.target.value)}
                                className="pl-8"
                            />
                        </div>
                        <Button onClick={handlePrint}>
                            <Printer className="mr-2 h-4 w-4" />
                            Print
                        </Button>
                    </CardContent>
                </Card>
            </div>
             {/* This section will be hidden during printing */}
            <style jsx global>{`
                @media print {
                    body > div > div:last-child > main {
                        display: none;
                    }
                    /* You can add more print-specific styles here to format a real receipt */
                }
            `}</style>
        </main>
    );
}
