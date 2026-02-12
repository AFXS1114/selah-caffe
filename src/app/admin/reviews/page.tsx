'use client';
import { useState, useMemo } from 'react';
import { collection, doc, updateDoc, deleteDoc, query } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';

import { Button } from '@/components/ui/button';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Trash, Star } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Review } from '@/types';
import { Switch } from '@/components/ui/switch';
import { format } from 'date-fns';

export default function ReviewManagementPage() {
  const [itemToDelete, setItemToDelete] = useState<Review | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const firestore = useFirestore();
  const { toast } = useToast();

  const reviewsQuery = useMemoFirebase(
    () => (firestore ? query(collection(firestore, 'reviews')) : null),
    [firestore]
  );

  const { data: reviews, isLoading } = useCollection<Review>(reviewsQuery);
  
  const sortedReviews = useMemo(() => {
    if (!reviews) return null;
    return [...reviews].sort((a,b) => (b.createdAt?.toDate()?.getTime() || 0) - (a.createdAt?.toDate()?.getTime() || 0));
  }, [reviews]);

  const handleDelete = (item: Review) => {
    setItemToDelete(item);
    setIsDeleteDialogOpen(true);
  };
  
  const confirmDelete = async () => {
    if (!firestore || !itemToDelete) return;
    try {
        const docRef = doc(firestore, 'reviews', itemToDelete.id);
        await deleteDoc(docRef);
        toast({
            title: 'Deleted!',
            description: `Review has been removed.`,
        });
    } catch(e: any) {
        toast({
            variant: 'destructive',
            title: 'Uh oh! Something went wrong.',
            description: e.message || 'Could not delete review.',
        });
    } finally {
        setIsDeleteDialogOpen(false);
        setItemToDelete(null);
    }
  };

  const handleShowOnHomepageChange = async (item: Review, checked: boolean) => {
    if (!firestore) return;

    try {
        const docRef = doc(firestore, 'reviews', item.id);
        await updateDoc(docRef, { showOnHomepage: checked });
        toast({
            title: 'Review Updated',
            description: `Review will now ${checked ? 'be shown on' : 'be hidden from'} the homepage.`,
        });
    } catch (e: any) {
        toast({
            variant: 'destructive',
            title: 'Uh oh! Something went wrong.',
            description: e.message || 'Could not update review.',
        });
    }
  }

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center">
        {[...Array(5)].map((_, i) => (
          <Star
            key={i}
            className={`h-4 w-4 ${i < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
          />
        ))}
      </div>
    );
  };

  return (
    <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">Review Management</h1>
      </div>
      
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete this review.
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
            <CardTitle>Customer Reviews</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Review</TableHead>
                <TableHead>Show on Homepage</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center">
                    Loading reviews...
                  </TableCell>
                </TableRow>
              )}
              {sortedReviews && sortedReviews.length > 0 ? (
                sortedReviews.map((item) => (
                  <TableRow key={item.id}>
                     <TableCell>
                        {item.createdAt?.toDate ? format(item.createdAt.toDate(), 'MMM d, yyyy') : 'N/A'}
                    </TableCell>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell>{renderStars(item.rating)}</TableCell>
                    <TableCell className="max-w-xs truncate">{item.reviewText}</TableCell>
                    <TableCell>
                      <Switch
                        checked={!!item.showOnHomepage}
                        onCheckedChange={(checked) => handleShowOnHomepageChange(item, checked)}
                        aria-label="Show on Homepage"
                      />
                    </TableCell>
                    <TableCell className="text-right">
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
                      No reviews found.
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
