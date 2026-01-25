"use client";

import Image from "next/image";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCart } from "@/context/CartContext";
import type { CartItem, MenuItem } from "@/types";
import { Coffee } from "lucide-react";

interface CartItemProps {
  cartItem: CartItem;
  menuItem: MenuItem;
}

export default function CartItemComponent({ cartItem, menuItem }: CartItemProps) {
  const { updateItemQuantity, removeFromCart } = useCart();

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(price);
  };
  
  return (
    <div className="flex items-center gap-4 py-4">
      <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md bg-muted flex items-center justify-center">
        {menuItem.imageUrl ? (
          <Image
            src={menuItem.imageUrl}
            alt={menuItem.name}
            fill
            className="object-cover"
            sizes="64px"
          />
        ) : (
          <Coffee className="h-8 w-8 text-muted-foreground" />
        )}
      </div>
      <div className="flex-grow">
        <h3 className="font-semibold">{menuItem.name}</h3>
        <p className="text-sm text-muted-foreground">{formatPrice(menuItem.price || 0)}</p>
        <div className="mt-2 flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => updateItemQuantity(cartItem.id, cartItem.quantity - 1)}
          >
            <Minus className="h-4 w-4" />
          </Button>
          <Input
            type="number"
            value={cartItem.quantity}
            onChange={(e) => updateItemQuantity(cartItem.id, parseInt(e.target.value) || 0)}
            className="h-8 w-14 text-center"
            aria-label={`${menuItem.name} quantity`}
          />
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => updateItemQuantity(cartItem.id, cartItem.quantity + 1)}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <Button variant="ghost" size="icon" onClick={() => removeFromCart(cartItem.id)}>
        <Trash2 className="h-4 w-4 text-muted-foreground" />
      </Button>
    </div>
  );
}
