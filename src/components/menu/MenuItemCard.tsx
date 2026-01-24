"use client";

import Image from "next/image";
import type { MenuItem } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useCart } from "@/context/CartContext";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Plus } from "lucide-react";

interface MenuItemCardProps {
  item: MenuItem;
}

export default function MenuItemCard({ item }: MenuItemCardProps) {
  const { addToCart } = useCart();
  const image = PlaceHolderImages.find((img) => img.id === item.image);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(price);
  };

  return (
    <Card className="flex flex-col overflow-hidden border-2 border-transparent transition-all hover:border-primary hover:shadow-lg">
      {image && (
        <div className="relative h-48 w-full">
          <Image
            src={image.imageUrl}
            alt={item.name}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            data-ai-hint={image.imageHint}
          />
        </div>
      )}
      <CardHeader>
        <CardTitle className="font-headline text-2xl">{item.name}</CardTitle>
        <CardDescription className="h-10">{item.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex-grow"></CardContent>
      <CardFooter className="flex items-center justify-between">
        <p className="text-xl font-semibold text-primary">{formatPrice(item.price || 0)}</p>
        <Button onClick={() => addToCart(item)} aria-label={`Add ${item.name} to cart`}>
          <Plus className="mr-2 h-4 w-4" /> Add to Order
        </Button>
      </CardFooter>
    </Card>
  );
}
