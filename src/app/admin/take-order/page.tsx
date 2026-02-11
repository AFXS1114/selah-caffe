'use client';

import { useState, useMemo } from 'react';
import Image from 'next/image';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, addDoc, serverTimestamp, query } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

import type { MenuItem, MenuCategory } from '@/types';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Plus, Minus, Trash2, ShoppingCart, Coffee, ClipboardPlus, X } from 'lucide-react';

type OrderItem = {
  item: MenuItem;
  quantity: number;
};

export default function TakeOrderPage() {
  const firestore = useFirestore();
  const { toast } = useToast();

  const [customerInfo, setCustomerInfo] = useState('');
  const [orderItems, setOrderItems] = useState<Map<string, OrderItem>>(new Map());
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  // Data Fetching
  const menuItemsQuery = useMemoFirebase(() => (firestore ? collection(firestore, 'menu_items') : null), [firestore]);
  const { data: menuItems, isLoading: isLoadingItems } = useCollection<MenuItem>(menuItemsQuery);

  const categoriesQuery = useMemoFirebase(() => (firestore ? collection(firestore, 'menu_categories') : null), [firestore]);
  const { data: allCategories, isLoading: isLoadingCategories } = useCollection<MenuCategory>(categoriesQuery);

  const categories = useMemo(() => {
    if (!allCategories) return null;
    return [...allCategories].sort((a, b) => a.order - b.order);
  }, [allCategories]);

  // Filtering Logic
  const filteredMenuItems = useMemo(() => {
    if (!menuItems) return [];
    return menuItems.filter(item => {
      const matchesCategory = activeCategory === 'all' || item.categoryId === activeCategory;
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [menuItems, activeCategory, searchQuery]);

  // Order manipulation functions
  const handleAddItem = (item: MenuItem) => {
    setOrderItems(prev => {
      const newItems = new Map(prev);
      const existing = newItems.get(item.id);
      if (existing) {
        newItems.set(item.id, { ...existing, quantity: existing.quantity + 1 });
      } else {
        newItems.set(item.id, { item, quantity: 1 });
      }
      return newItems;
    });
  };

  const handleUpdateQuantity = (itemId: string, newQuantity: number) => {
    setOrderItems(prev => {
      const newItems = new Map(prev);
      if (newQuantity <= 0) {
        newItems.delete(itemId);
      } else {
        const existing = newItems.get(itemId);
        if (existing) {
          newItems.set(itemId, { ...existing, quantity: newQuantity });
        }
      }
      return newItems;
    });
  };

  // Price calculation
  const total = useMemo(() => {
    let currentTotal = 0;
    orderItems.forEach(orderItem => {
      currentTotal += (orderItem.item.price || 0) * orderItem.quantity;
    });
    return currentTotal;
  }, [orderItems]);

  const formatPrice = (price: number) => new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(price);

  // Reset and Place Order
  const resetOrder = () => {
    setCustomerInfo('');
    setOrderItems(new Map());
  };

  const handlePlaceOrder = async () => {
    if (!customerInfo.trim()) {
      toast({ variant: 'destructive', title: 'Customer Info Required', description: 'Please enter a name or table number.' });
      return;
    }
    if (orderItems.size === 0) {
      toast({ variant: 'destructive', title: 'Empty Order', description: 'Please add at least one item to the order.' });
      return;
    }
    if (!firestore) return;

    setIsPlacingOrder(true);
    const orderPayload = {
      customerInfo,
      items: Array.from(orderItems.values()).map(oi => ({
        menuItemId: oi.item.id,
        name: oi.item.name,
        price: oi.item.price || 0,
        quantity: oi.quantity,
      })),
      total,
      status: 'pending',
      createdAt: serverTimestamp(),
    };

    try {
      await addDoc(collection(firestore, 'orders'), orderPayload);
      toast({ title: 'Order Placed!', description: `Order for ${customerInfo} has been sent.` });
      resetOrder();
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Order Failed', description: e.message || 'Could not place the order.' });
    } finally {
      setIsPlacingOrder(false);
    }
  };
  
  const isLoading = isLoadingItems || isLoadingCategories;

  return (
    <main className="flex flex-col h-[calc(100vh-60px)]">
        <header className="hidden items-center justify-between border-b p-4 md:flex">
            <h1 className="text-lg font-semibold md:text-2xl flex items-center gap-2">
                <ClipboardPlus/> Take Order
            </h1>
        </header>

        <div className="grid md:grid-cols-[1fr_400px] flex-1 overflow-hidden">
            {/* Left Column: Menu */}
            <div className="flex flex-col border-r">
                <div className="p-4 border-b">
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Search menu..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-8"
                        />
                    </div>
                </div>
                {isLoading ? (
                    <div className="p-4"><Skeleton className="h-10 w-full" /></div>
                ) : (
                    <Tabs value={activeCategory} onValueChange={setActiveCategory} className="flex-shrink-0">
                        <TabsList className="m-4">
                            <TabsTrigger value="all">All Items</TabsTrigger>
                            {categories?.filter(c => c.isVisible).map(cat => (
                                <TabsTrigger key={cat.id} value={cat.id}>{cat.name}</TabsTrigger>
                            ))}
                        </TabsList>
                    </Tabs>
                )}
                <div className="flex-1 overflow-y-auto p-4">
                     {isLoading ? (
                        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {Array.from({length: 8}).map((_, i) => <Skeleton key={i} className="h-40" />)}
                        </div>
                     ) : (
                        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {filteredMenuItems.map(item => (
                                <Card key={item.id} className="flex flex-col cursor-pointer hover:border-primary" onClick={() => handleAddItem(item)}>
                                    <CardContent className="p-0 relative aspect-square w-full flex items-center justify-center bg-muted">
                                        {item.imageUrl ? (
                                            <Image src={item.imageUrl} alt={item.name} fill className="object-cover rounded-t-lg"/>
                                        ) : (
                                            <Coffee className="h-12 w-12 text-muted-foreground"/>
                                        )}
                                    </CardContent>
                                    <CardFooter className="p-2 flex-1 flex flex-col items-start">
                                        <p className="font-semibold text-sm truncate w-full">{item.name}</p>
                                        <p className="text-xs text-primary">{formatPrice(item.price || 0)}</p>
                                    </CardFooter>
                                </Card>
                            ))}
                        </div>
                     )}
                     {!isLoading && filteredMenuItems.length === 0 && (
                        <div className="text-center text-muted-foreground mt-16">
                            <p>No items match your search.</p>
                        </div>
                     )}
                </div>
            </div>

            {/* Right Column: Order */}
            <div className="flex flex-col bg-muted/20">
                <div className="p-4 border-b">
                    <CardTitle>Current Order</CardTitle>
                    <Input 
                        placeholder="Customer Name or Table #" 
                        className="mt-4"
                        value={customerInfo}
                        onChange={e => setCustomerInfo(e.target.value)}
                    />
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {orderItems.size === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                            <ShoppingCart className="h-12 w-12 mb-4" />
                            <p>Click on an item to the left to add it to the order.</p>
                        </div>
                    ) : (
                        Array.from(orderItems.values()).map(({item, quantity}) => (
                           <div key={item.id} className="flex items-center gap-4">
                               <div className="flex-1">
                                   <p className="font-medium">{item.name}</p>
                                   <p className="text-sm text-muted-foreground">{formatPrice(item.price || 0)}</p>
                               </div>
                               <div className="flex items-center gap-2">
                                    <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => handleUpdateQuantity(item.id, quantity - 1)}><Minus className="h-4 w-4"/></Button>
                                    <span>{quantity}</span>
                                    <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => handleUpdateQuantity(item.id, quantity + 1)}><Plus className="h-4 w-4"/></Button>
                               </div>
                               <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleUpdateQuantity(item.id, 0)}><Trash2 className="h-4 w-4"/></Button>
                           </div>
                        ))
                    )}
                </div>
                {orderItems.size > 0 && (
                    <div className="p-4 border-t bg-background space-y-4">
                        <div className="flex justify-between font-bold text-lg">
                            <span>Total</span>
                            <span>{formatPrice(total)}</span>
                        </div>
                         <div className="flex gap-2">
                             <Button variant="outline" className="w-full" onClick={resetOrder} disabled={isPlacingOrder}>
                                <X className="mr-2 h-4 w-4" /> Clear
                             </Button>
                            <Button className="w-full" onClick={handlePlaceOrder} disabled={isPlacingOrder}>
                                {isPlacingOrder ? 'Placing...' : 'Place Order'}
                            </Button>
                         </div>
                    </div>
                )}
            </div>
        </div>
    </main>
  )
}
