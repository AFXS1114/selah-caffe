'use client';

import { useState, useRef } from 'react';
import Image from 'next/image';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { doc, updateDoc } from 'firebase/firestore';
import { useFirebase } from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Upload } from 'lucide-react';
import type { MenuItem } from '@/types';
import { Progress } from '../ui/progress';

interface ImageUploadModalProps {
  item: MenuItem;
  isOpen: boolean;
  onClose: () => void;
}

export default function ImageUploadModal({
  item,
  isOpen,
  onClose,
}: ImageUploadModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { firebaseApp, firestore } = useFirebase();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const resizeImage = (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const image = new window.Image();
      image.src = URL.createObjectURL(file);
      image.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const scale = MAX_WIDTH / image.width;
        canvas.width = MAX_WIDTH;
        canvas.height = image.height * scale;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return reject(new Error('Failed to get canvas context'));
        }

        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              return reject(new Error('Canvas to Blob conversion failed'));
            }
            resolve(blob);
          },
          'image/jpeg',
          0.85
        ); // 85% quality
      };
      image.onerror = (error) => reject(error);
    });
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast({
        variant: 'destructive',
        title: 'No file selected',
        description: 'Please select an image to upload.',
      });
      return;
    }

    setIsLoading(true);
    setUploadProgress(20); // Initial progress

    try {
      const resizedBlob = await resizeImage(selectedFile);
      setUploadProgress(40);

      const storage = getStorage(firebaseApp);
      
      const storageRef = ref(storage, `menu-item-images/${item.id}`);
      
      setUploadProgress(60);
      const uploadTask = await uploadBytes(storageRef, resizedBlob);
      setUploadProgress(80);

      const downloadURL = await getDownloadURL(uploadTask.ref);
      
      const docRef = doc(firestore, 'menu_items', item.id);
      await updateDoc(docRef, { imageUrl: downloadURL });
      
      setUploadProgress(100);

      toast({
        title: 'Upload successful!',
        description: `Image for "${item.name}" has been updated.`,
      });
      
      onClose();

    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Upload failed',
        description: error.message || 'An unknown error occurred.',
      });
    } finally {
      setIsLoading(false);
      setUploadProgress(0);
      setSelectedFile(null);
      setPreviewUrl(null);
    }
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Upload Image for "{item.name}"</DialogTitle>
          <DialogDescription>
            Select an image file to use as a thumbnail for this menu item. It
            will be automatically resized.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="relative h-64 w-full flex items-center justify-center bg-muted rounded-md border-2 border-dashed">
            {previewUrl ? (
              <Image
                src={previewUrl}
                alt="Image preview"
                fill
                className="object-contain rounded-md"
              />
            ) : item.imageUrl ? (
              <Image
                src={item.imageUrl}
                alt={item.name}
                fill
                className="object-contain rounded-md"
              />
            ) : (
              <div className="text-center text-muted-foreground">
                <p>No image yet</p>
                <p className="text-xs">Click below to select one</p>
              </div>
            )}
          </div>
          <Input
            id="picture"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            ref={fileInputRef}
            className="hidden"
          />
          {isLoading && <Progress value={uploadProgress} className="w-full" />}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={openFileDialog} variant="secondary" disabled={isLoading}>
            <Upload className="mr-2 h-4 w-4" />
            Choose File
          </Button>
          <Button onClick={handleUpload} disabled={!selectedFile || isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isLoading ? 'Uploading...' : 'Upload & Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
