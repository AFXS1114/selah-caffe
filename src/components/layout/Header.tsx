"use client";

import Link from "next/link";
import { ShoppingCart, Coffee, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/context/CartContext";
import CartSheet from "@/components/cart/CartSheet";

export default function Header() {
  const { getCartCount, setCartOpen } = useCart();
  const cartCount = getCartCount();

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur-sm">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
          <Link href="/" className="flex items-center gap-2" aria-label="Selah Coffee Home">
            <Coffee className="h-6 w-6 text-primary" />
            <span className="font-headline text-2xl font-bold tracking-wider text-foreground">
              SELAH
            </span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-base">
            <Link href="/menu" className="font-medium text-foreground/80 transition-colors hover:text-foreground">
              Menu
            </Link>
          </nav>
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              onClick={() => setCartOpen(true)}
              aria-label={`Open cart with ${cartCount} items`}
            >
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  {cartCount}
                </span>
              )}
            </Button>
            <Link href="/login" passHref>
              <Button variant="ghost" size="icon" aria-label="Store Manager Login">
                <User className="h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>
      <CartSheet />
    </>
  );
}
