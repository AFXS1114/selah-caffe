'use client';

import { useState, useRef, useEffect } from 'react';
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
import { Loader2, Upload, Crop } from 'lucide-react';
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
  
  const [crop, setCrop] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const [isCropping, setIsCropping] = useState(false);
  const [startCoords, setStartCoords] = useState<{ x: number; y: number } | null>(null);

  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);

  const { firebaseApp, firestore } = useFirebase();
  
  useEffect(() => {
    // Cleanup object URL
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const resetState = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setCrop(null);
    setIsLoading(false);
    setUploadProgress(0);
    imageRef.current = null;
  }

  const handleModalClose = () => {
    resetState();
    onClose();
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    resetState();
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const objectUrl = URL.createObjectURL(file);
      setPreviewUrl(objectUrl);

      const img = new window.Image();
      img.onload = () => {
        imageRef.current = img;
        const canvas = canvasRef.current;
        if (canvas) {
          const MAX_WIDTH = 512; // Width of the container (sm:max-w-[560px] - padding)
          const scale = Math.min(MAX_WIDTH / img.width, 1);
          const width = img.width * scale;
          const height = img.height * scale;

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
        }
      };
      img.src = objectUrl;
    }
  };
  
  const getCroppedBlob = (image: HTMLImageElement, crop: {x:number, y:number, width:number, height:number}): Promise<Blob> => {
    return new Promise((resolve, reject) => {
        const tempCanvas = document.createElement('canvas');
        const previewCanvas = canvasRef.current;
        if (!previewCanvas) return reject(new Error("Preview canvas not found."));

        const scaleX = image.naturalWidth / previewCanvas.width;
        const scaleY = image.naturalHeight / previewCanvas.height;

        tempCanvas.width = crop.width * scaleX;
        tempCanvas.height = crop.height * scaleY;
        
        const ctx = tempCanvas.getContext('2d');
        if (!ctx) {
            return reject(new Error('Failed to get canvas context'));
        }

        ctx.drawImage(
            image,
            crop.x * scaleX,
            crop.y * scaleY,
            crop.width * scaleX,
            crop.height * scaleY,
            0,
            0,
            tempCanvas.width,
            tempCanvas.height
        );
        
        tempCanvas.toBlob(
            (blob) => {
                if (!blob) {
                    return reject(new Error('Canvas to Blob conversion failed'));
                }
                resolve(blob);
            },
            'image/jpeg',
            0.85 // 85% quality
        );
    });
  };

  const handleUpload = async () => {
    if (!selectedFile || !crop || crop.width === 0 || crop.height === 0) {
      toast({
        variant: 'destructive',
        title: 'Crop area not selected',
        description: 'Please select an image and drag to define a crop area before uploading.',
      });
      return;
    }
    
    if (!imageRef.current) return;

    setIsLoading(true);
    setUploadProgress(20);

    try {
      const croppedBlob = await getCroppedBlob(imageRef.current, crop);
      setUploadProgress(40);

      const storage = getStorage(firebaseApp);
      const storageRef = ref(storage, `menu-item-images/${item.id}`);
      
      setUploadProgress(60);
      const uploadTask = await uploadBytes(storageRef, croppedBlob);
      setUploadProgress(80);

      const downloadURL = await getDownloadURL(uploadTask.ref);
      
      const docRef = doc(firestore, 'menu_items', item.id);
      await updateDoc(docRef, { imageUrl: downloadURL });
      
      setUploadProgress(100);

      toast({
        title: 'Upload successful!',
        description: `Image for "${item.name}" has been updated.`,
      });
      
      handleModalClose();

    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Upload failed',
        description: error.message || 'An unknown error occurred.',
      });
    } finally {
      setIsLoading(false);
      setUploadProgress(0);
    }
  };
  
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setIsCropping(true);
    setStartCoords({ x, y });
    setCrop({ x, y, width: 0, height: 0 });
  };
  
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isCropping || !startCoords || !canvasRef.current || !imageRef.current) return;
      const canvas = canvasRef.current;
      const rect = canvas.getBoundingClientRect();
      const currentX = e.clientX - rect.left;
      const currentY = e.clientY - rect.top;
      
      const newCrop = {
          x: Math.min(startCoords.x, currentX),
          y: Math.min(startCoords.y, currentY),
          width: Math.abs(currentX - startCoords.x),
          height: Math.abs(currentY - startCoords.y),
      };
      setCrop(newCrop);
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(imageRef.current, 0, 0, canvas.width, canvas.height);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.clearRect(newCrop.x, newCrop.y, newCrop.width, newCrop.height);
          ctx.drawImage(imageRef.current, newCrop.x, newCrop.y, newCrop.width, newCrop.height, newCrop.x, newCrop.y, newCrop.width, newCrop.height);
          ctx.strokeStyle = '#fff';
          ctx.strokeRect(newCrop.x, newCrop.y, newCrop.width, newCrop.height);
      }
  };
  
  const handleMouseUp = () => {
      setIsCropping(false);
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleModalClose}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Upload & Crop Image for "{item.name}"</DialogTitle>
          <DialogDescription>
            Select a file, then click and drag on the image to select the area you want to use.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="relative h-80 w-full flex items-center justify-center bg-muted rounded-md border-2 border-dashed">
            {previewUrl ? (
                <canvas
                  ref={canvasRef}
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp} // Stop cropping if mouse leaves
                  className="cursor-crosshair"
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
        <DialogFooter className="sm:justify-between">
          <div className='flex gap-2'>
            <Button onClick={openFileDialog} variant="secondary" disabled={isLoading}>
              <Upload className="mr-2 h-4 w-4" />
              Choose File
            </Button>
            {previewUrl && (
              <Button onClick={() => handleFileChange({ target: { files: [selectedFile!] } } as any)} variant="outline" disabled={isLoading}>
                Reset Crop
              </Button>
            )}
          </div>
          <div className='flex gap-2'>
            <Button variant="outline" onClick={handleModalClose} disabled={isLoading}>
              Cancel
            </Button>
            <Button onClick={handleUpload} disabled={!selectedFile || isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Crop className="mr-2 h-4 w-4" />}
              {isLoading ? 'Uploading...' : 'Crop & Save'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
