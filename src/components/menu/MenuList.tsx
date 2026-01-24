"use client";

import { menuItems } from "@/lib/menu";
import MenuItemCard from "./MenuItemCard";

export default function MenuList() {
  return (
    <section id="menu" className="py-16 md:py-24 bg-secondary/30">
      <div className="container mx-auto px-4 md:px-6">
        <div className="mb-12 text-center">
          <h2 className="font-headline text-4xl md:text-5xl text-primary">
            Today's Menu
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Handcrafted with passion, just for you.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {menuItems.map((item) => (
            <MenuItemCard key={item.id} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}
