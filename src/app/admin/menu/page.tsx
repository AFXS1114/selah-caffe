'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { collection, doc, addDoc, updateDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PlusCircle, Pencil, Trash, Search } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { MenuItem, MenuCategory } from '@/types';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

const formSchema = z.object({
  name: z.string().min(2, {
    message: 'Menu name must be at least 2 characters.',
  }),
  description: z.string().optional(),
  price: z.coerce.number().min(0, "Price can't be negative.").optional(),
  categoryId: z.string().min(1, { message: 'Please select a category.' }),
});

export default function MenuManagementPage() {
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<MenuItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const firestore = useFirestore();
  const { toast } = useToast();

  const menuItemsCollection = useMemoFirebase(
    () => (firestore ? collection(firestore, 'menu_items') : null),
    [firestore]
  );
  const { data: menuItems, isLoading } = useCollection<MenuItem>(menuItemsCollection);

  const categoriesQuery = useMemoFirebase(
    () => (firestore ? query(collection(firestore, 'menu_categories'), orderBy('order')) : null),
    [firestore]
  );
  const { data: categories, isLoading: isLoadingCategories } = useCollection<MenuCategory>(categoriesQuery);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      description: '',
      price: 0,
      categoryId: '',
    },
  });

  const handleAddNew = () => {
    setEditingItem(null);
    form.reset({
      name: '',
      description: '',
      price: 0,
      categoryId: '',
    });
    setIsFormDialogOpen(true);
  };

  const handleEdit = (item: MenuItem) => {
    setEditingItem(item);
    form.reset({
        name: item.name,
        description: item.description || '',
        price: item.price || 0,
        categoryId: item.categoryId || '',
    });
    setIsFormDialogOpen(true);
  };

  const handleDelete = (item: MenuItem) => {
    setItemToDelete(item);
    setIsDeleteDialogOpen(true);
  };
  
  const confirmDelete = async () => {
    if (!firestore || !itemToDelete) return;
    try {
        const docRef = doc(firestore, 'menu_items', itemToDelete.id);
        await deleteDoc(docRef);
        toast({
            title: 'Deleted!',
            description: `"${itemToDelete.name}" has been removed.`,
        });
    } catch(e: any) {
        toast({
            variant: 'destructive',
            title: 'Uh oh! Something went wrong.',
            description: e.message || 'Could not delete item.',
        });
    } finally {
        setIsDeleteDialogOpen(false);
        setItemToDelete(null);
    }
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!firestore) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Firestore is not available.',
      });
      return;
    }
    
    try {
        if (editingItem) {
            const docRef = doc(firestore, 'menu_items', editingItem.id);
            await updateDoc(docRef, values);
            toast({
                title: 'Success!',
                description: `"${values.name}" has been updated.`,
            });
        } else {
            const menuItemsCollection = collection(firestore, 'menu_items');
            await addDoc(menuItemsCollection, {
                ...values,
                imageUrl: '',
                showInTodaysMenu: false,
            });
            toast({
                title: 'Success!',
                description: `"${values.name}" has been added to the menu.`,
            });
        }
        form.reset();
        setIsFormDialogOpen(false);
        setEditingItem(null);
    } catch(e: any) {
        toast({
            variant: 'destructive',
            title: 'Uh oh! Something went wrong.',
            description: e.message || 'Could not save item.',
        });
    }
  }

  const handleShowOnMenuChange = async (item: MenuItem, checked: boolean) => {
    if (!firestore || !menuItems) return;

    const featuredCount = menuItems.filter(i => i.showInTodaysMenu).length;
    if (checked && featuredCount >= 6) {
      toast({
        variant: 'destructive',
        title: 'Limit Reached',
        description: 'You can only feature a maximum of 6 items on the homepage menu.',
      });
      // Re-render will revert the switch state
      return;
    }

    try {
        const docRef = doc(firestore, 'menu_items', item.id);
        await updateDoc(docRef, { showInTodaysMenu: checked });
        toast({
            title: 'Menu Updated',
            description: `"${item.name}" will now ${checked ? 'be shown on' : 'be hidden from'} the homepage menu.`,
        });
    } catch (e: any) {
        toast({
            variant: 'destructive',
            title: 'Uh oh! Something went wrong.',
            description: e.message || 'Could not update item.',
        });
    }
  }

  const filteredMenuItems = menuItems?.filter(item => 
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">Menu Management</h1>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="inline-block"> {/* Wrapper for tooltip on disabled button */}
                <Button onClick={handleAddNew} disabled={isLoadingCategories || !categories || categories.length === 0}>
                  <PlusCircle className="mr-2 h-4 w-4" /> Add New Item
                </Button>
              </div>
            </TooltipTrigger>
            {(!categories || categories.length === 0) && !isLoadingCategories && (
              <TooltipContent>
                <p>Please create a category before adding items.</p>
              </TooltipContent>
            )}
          </Tooltip>
        </TooltipProvider>
      </div>

      <Dialog open={isFormDialogOpen} onOpenChange={setIsFormDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Edit Menu Item' : 'Add New Menu Item'}</DialogTitle>
            <DialogDescription>
              {editingItem ? 'Update the details of this menu item.' : "Add a new item to your coffee shop's menu."}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {isLoadingCategories ? (
                            <SelectItem value="loading" disabled>Loading...</SelectItem>
                        ) : (
                            categories?.map((cat) => (
                                <SelectItem key={cat.id} value={cat.id}>
                                {cat.name}
                                </SelectItem>
                            ))
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Menu Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Iced Vanilla Latte" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="e.g. A refreshing iced latte with a sweet hint of vanilla."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price (PHP)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" placeholder="150.00" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="submit">Save</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the menu item
              "{itemToDelete?.name}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Current Menu</CardTitle>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search menu items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg bg-background pl-8 md:w-[200px] lg:w-[320px]"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Show on Today's Menu</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center">
                    Loading menu...
                  </TableCell>
                </TableRow>
              )}
              {filteredMenuItems && filteredMenuItems.length > 0 ? (
                filteredMenuItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell>{categories?.find(c => c.id === item.categoryId)?.name || 'N/A'}</TableCell>
                    <TableCell>{item.description || 'N/A'}</TableCell>
                    <TableCell>
                      {item.price ? `₱${item.price.toFixed(2)}` : 'N/A'}
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={!!item.showInTodaysMenu}
                        onCheckedChange={(checked) => handleShowOnMenuChange(item, checked)}
                        aria-label="Show on Today's Menu"
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(item)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(item)}>
                        <Trash className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                !isLoading && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center">
                      No menu items found.
                    </TableCell>
                  </TableRow>
                )
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </main>
  );
}
