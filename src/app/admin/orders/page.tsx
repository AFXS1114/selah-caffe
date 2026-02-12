'use client';

import { useMemo } from 'react';
import { collection, doc, updateDoc, query, where } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import type { Order } from '@/types';
import { format } from 'date-fns';
import { ArrowRight, Check, Loader2 } from 'lucide-react';

export default function OrderManagementPage() {
    const firestore = useFirestore();
    const { toast } = useToast();

    // Simplified queries to avoid needing composite indexes
    const pendingOrdersQuery = useMemoFirebase(
        () => firestore ? query(collection(firestore, 'orders'), where('status', '==', 'pending')) : null,
        [firestore]
    );
    const preparingOrdersQuery = useMemoFirebase(
        () => firestore ? query(collection(firestore, 'orders'), where('status', '==', 'preparing')) : null,
        [firestore]
    );
    const completedOrdersQuery = useMemoFirebase(
        () => firestore ? query(collection(firestore, 'orders'), where('status', '==', 'completed')) : null,
        [firestore]
    );

    const { data: pendingOrdersRaw, isLoading: isLoadingPending } = useCollection<Order>(pendingOrdersQuery);
    const { data: preparingOrdersRaw, isLoading: isLoadingPreparing } = useCollection<Order>(preparingOrdersQuery);
    const { data: completedOrdersRaw, isLoading: isLoadingCompleted } = useCollection<Order>(completedOrdersQuery);

    // Perform sorting and filtering on the client side
    const pendingOrders = useMemo(() => {
        if (!pendingOrdersRaw) return null;
        return [...pendingOrdersRaw].sort((a, b) => (a.createdAt?.toDate()?.getTime() || 0) - (b.createdAt?.toDate()?.getTime() || 0));
    }, [pendingOrdersRaw]);

    const preparingOrders = useMemo(() => {
        if (!preparingOrdersRaw) return null;
        return [...preparingOrdersRaw].sort((a, b) => (a.createdAt?.toDate()?.getTime() || 0) - (b.createdAt?.toDate()?.getTime() || 0));
    }, [preparingOrdersRaw]);

    const completedOrders = useMemo(() => {
        if (!completedOrdersRaw) return null;
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Set to the beginning of the current day
        return [...completedOrdersRaw]
            .filter(o => o.createdAt?.toDate() >= today) // Filter for orders created on or after the start of today
            .sort((a, b) => (b.createdAt?.toDate()?.getTime() || 0) - (a.createdAt?.toDate()?.getTime() || 0));
    }, [completedOrdersRaw]);
    
    const handleUpdateStatus = async (orderId: string, newStatus: Order['status']) => {
        if (!firestore) return;
        try {
            await updateDoc(doc(firestore, 'orders', orderId), { status: newStatus });
            toast({
                title: 'Order Updated',
                description: `Order moved to "${newStatus}".`
            });
        } catch (e: any) {
             toast({
                variant: 'destructive',
                title: 'Error',
                description: e.message || 'Could not update order status.'
            });
        }
    };
    
    const formatPrice = (price: number) => {
        return new Intl.NumberFormat("en-PH", {
          style: "currency",
          currency: "PHP",
        }).format(price);
    };

    const OrderCard = ({ order }: { order: Order }) => (
        <Card className="flex flex-col">
            <CardHeader>
                <CardTitle className="flex justify-between items-center">
                    <span>{order.customerInfo}</span>
                    <span className="text-sm font-medium text-muted-foreground">
                        {order.createdAt?.toDate ? format(order.createdAt.toDate(), 'p') : ''}
                    </span>
                </CardTitle>
            </CardHeader>
            <CardContent className="flex-grow space-y-2">
                <ul className="text-sm text-muted-foreground">
                    {order.items.map((item, index) => (
                        <li key={index} className="flex justify-between">
                            <span className="truncate pr-2">{item.quantity}x {item.name}</span>
                            <span>{formatPrice(item.price * item.quantity)}</span>
                        </li>
                    ))}
                </ul>
                <Separator />
                <div className="flex justify-between font-bold">
                    <span>Total</span>
                    <span>{formatPrice(order.total)}</span>
                </div>
            </CardContent>
            <CardFooter>
                 {order.status === 'pending' && (
                    <Button className="w-full" onClick={() => handleUpdateStatus(order.id, 'preparing')}>
                        Start Preparing <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                )}
                {order.status === 'preparing' && (
                    <Button className="w-full" onClick={() => handleUpdateStatus(order.id, 'completed')}>
                        Mark as Completed <Check className="ml-2 h-4 w-4" />
                    </Button>
                )}
                 {order.status === 'completed' && (
                    <p className="text-sm text-green-600 dark:text-green-400 w-full text-center font-medium">Completed</p>
                )}
            </CardFooter>
        </Card>
    );

    const OrderColumn = ({ title, orders, isLoading }: { title: string; orders: Order[] | null, isLoading: boolean }) => (
        <div className="flex flex-col gap-4">
            <h2 className="font-headline text-2xl text-center">{title} ({orders?.length || 0})</h2>
            <div className="flex flex-col gap-4 p-4 rounded-lg bg-muted/40 min-h-[300px] h-full max-h-[80vh] overflow-y-auto">
                {isLoading && <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin" /></div>}
                {!isLoading && orders && orders.length > 0 ? (
                    orders.map(order => <OrderCard key={order.id} order={order} />)
                ) : (
                    !isLoading && <p className="text-center text-muted-foreground mt-8">No orders here.</p>
                )}
            </div>
        </div>
    );

    return (
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold md:text-2xl">Order Management</h1>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                <OrderColumn title="Pending" orders={pendingOrders} isLoading={isLoadingPending} />
                <OrderColumn title="Preparing" orders={preparingOrders} isLoading={isLoadingPreparing} />
                <OrderColumn title="Completed (Today)" orders={completedOrders} isLoading={isLoadingCompleted} />
            </div>
        </main>
    );
}
