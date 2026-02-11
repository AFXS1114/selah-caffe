"use client";

import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetClose,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useCart } from "@/context/CartContext";
import CartItemComponent from "./CartItem";
import { Separator } from "../ui/separator";
import { Loader2 } from "lucide-react";

export default function CartSheet() {
  const { cartItems, isCartOpen, setCartOpen, getCartTotal, clearCart, menuItems, isMenuLoading, placeOrder } = useCart();
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const total = getCartTotal();

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(price);
  };

  const handlePlaceOrder = async () => {
    setIsPlacingOrder(true);
    await placeOrder();
    setIsPlacingOrder(false);
  };

  return (
    <Sheet open={isCartOpen} onOpenChange={setCartOpen}>
      <SheetContent className="flex flex-col">
        <SheetHeader>
          <SheetTitle className="font-headline text-2xl">Your Order</SheetTitle>
        </SheetHeader>
        {cartItems.length > 0 ? (
          <>
            <div className="flex-grow overflow-y-auto pr-4 -mr-4">
              {isMenuLoading && <p>Loading item details...</p>}
              {!isMenuLoading && menuItems && cartItems.map((cartItem) => {
                const menuItem = menuItems.find((item) => item.id === cartItem.id);
                if (!menuItem) return null;
                return (
                  <CartItemComponent
                    key={cartItem.id}
                    cartItem={cartItem}
                    menuItem={menuItem}
                  />
                );
              })}
            </div>
            <Separator className="my-4" />
            <SheetFooter className="mt-auto">
              <div className="flex w-full flex-col gap-4">
                <div className="flex items-center justify-between text-lg font-semibold">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
                <Button size="lg" className="w-full" onClick={handlePlaceOrder} disabled={isPlacingOrder}>
                  {isPlacingOrder && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isPlacingOrder ? 'Placing Order...' : 'Proceed to Checkout'}
                </Button>
                <Button variant="outline" onClick={clearCart} disabled={isPlacingOrder}>
                  Clear Cart
                </Button>
              </div>
            </SheetFooter>
          </>
        ) : (
          <div className="flex flex-grow flex-col items-center justify-center text-center">
            <p className="text-lg text-muted-foreground">Your cart is empty.</p>
            <SheetClose asChild>
              <Button variant="link" className="mt-2 text-primary">
                Start adding items
              </Button>
            </SheetClose>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
