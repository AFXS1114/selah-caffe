"use client";

import { CartProvider } from "@/context/CartContext";
import { FirebaseClientProvider } from "@/firebase/client-provider";
import { ThemeProvider as NextThemesProvider } from 'next-themes';
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      disableTransitionOnChange
    >
      <FirebaseClientProvider>
        <CartProvider>{children}</CartProvider>
      </FirebaseClientProvider>
    </NextThemesProvider>
  );
}
