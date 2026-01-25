'use client';
import { useState } from 'react';
import { collection, query, where } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { MenuItem } from '@/types';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { ImageUp } from 'lucide-react';
import ImageUploadModal from '@/components/admin/ImageUploadModal';

export default function TodaysMenuPage() {
  const firestore = useFirestore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);

  const todaysMenuQuery = useMemoFirebase(
    () =>
      firestore
        ? query(
            collection(firestore, 'menu_items'),
            where('showInTodaysMenu', '==', true)
          )
        : null,
    [firestore]
  );

  const { data: menuItems, isLoading } = useCollection<MenuItem>(todaysMenuQuery);

  const handleImageClick = (item: MenuItem) => {
    setSelectedItem(item);
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedItem(null);
  };

  return (
    <>
      <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold md:text-2xl">Today's Menu</h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Items Featured on Homepage</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Image</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center">
                      Loading today's menu...
                    </TableCell>
                  </TableRow>
                )}
                {menuItems && menuItems.length > 0 ? (
                  menuItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Button
                          variant="ghost"
                          className="h-16 w-16 p-0 rounded-md"
                          onClick={() => handleImageClick(item)}
                        >
                          {item.imageUrl ? (
                            <div className="relative h-16 w-16 overflow-hidden rounded-md">
                              <Image
                                src={item.imageUrl}
                                alt={item.name}
                                fill
                                className="object-cover"
                                sizes="64px"
                              />
                            </div>
                          ) : (
                            <div className="flex h-16 w-16 flex-col items-center justify-center rounded-md bg-muted text-xs text-muted-foreground">
                              <ImageUp className="h-6 w-6" />
                              <span>Upload</span>
                            </div>
                          )}
                        </Button>
                      </TableCell>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell>{item.description || 'N/A'}</TableCell>
                      <TableCell className="text-right">
                        {item.price ? `₱${item.price.toFixed(2)}` : 'N/A'}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  !isLoading && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center">
                        No items are featured on today's menu.
                      </TableCell>
                    </TableRow>
                  )
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
      {selectedItem && (
        <ImageUploadModal
          item={selectedItem}
          isOpen={isModalOpen}
          onClose={handleModalClose}
        />
      )}
    </>
  );
}
