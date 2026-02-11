"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import type { CartItem, MenuItem } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import CustomerInfoModal from "@/components/cart/CustomerInfoModal";

interface CartContextType {
  cartItems: CartItem[];
  customerInfo: string | null;
  isCartOpen: boolean;
  menuItems: MenuItem[] | null;
  isMenuLoading: boolean;
  setCartOpen: (isOpen: boolean) => void;
  addToCart: (item: MenuItem) => void;
  updateItemQuantity: (itemId: string, quantity: number) => void;
  removeFromCart: (itemId: string) => void;
  getCartCount: () => number;
  getCartTotal: () => number;
  clearCart: () => void;
  placeOrder: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setCartOpen] = useState(false);
  const [customerInfo, setCustomerInfo] = useState<string | null>(null);
  const [isCustomerInfoModalOpen, setCustomerInfoModalOpen] = useState(false);
  const [itemToAdd, setItemToAdd] = useState<MenuItem | null>(null);
  const { toast } = useToast();

  const firestore = useFirestore();
  const menuItemsCollection = useMemoFirebase(
    () => (firestore ? collection(firestore, 'menu_items') : null),
    [firestore]
  );
  const { data: menuItems, isLoading: isMenuLoading } = useCollection<MenuItem>(menuItemsCollection);

  useEffect(() => {
    try {
      const storedCart = localStorage.getItem("selah_cart");
      if (storedCart) {
        setCartItems(JSON.parse(storedCart));
      }
      const storedCustomerInfo = localStorage.getItem("selah_customer_info");
      if (storedCustomerInfo) {
        setCustomerInfo(JSON.parse(storedCustomerInfo));
      }
    } catch (error) {
      console.error("Failed to parse from localStorage", error);
      setCartItems([]);
      setCustomerInfo(null);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("selah_cart", JSON.stringify(cartItems));
      if (customerInfo) {
        localStorage.setItem("selah_customer_info", JSON.stringify(customerInfo));
      } else {
        localStorage.removeItem("selah_customer_info");
      }
    } catch (error) {
      console.error("Failed to save to localStorage", error);
    }
  }, [cartItems, customerInfo]);

  const internalAddToCart = (item: MenuItem) => {
    setCartItems((prevItems) => {
      const existingItem = prevItems.find((cartItem) => cartItem.id === item.id);
      if (existingItem) {
        return prevItems.map((cartItem) =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        );
      }
      return [...prevItems, { id: item.id, quantity: 1 }];
    });
    toast({
      title: "Added to order",
      description: `${item.name} is now in your order.`,
    });
  };

  const addToCart = (item: MenuItem) => {
    if (cartItems.length === 0 && !customerInfo) {
      setItemToAdd(item);
      setCustomerInfoModalOpen(true);
    } else {
      internalAddToCart(item);
    }
  };

  const handleCustomerInfoConfirm = (info: string) => {
    setCustomerInfo(info);
    toast({
      title: 'Order Started',
      description: `Your order is for ${info}.`,
    });
    if (itemToAdd) {
      internalAddToCart(itemToAdd);
      setItemToAdd(null);
    }
    setCustomerInfoModalOpen(false);
  };
  
  const closeCustomerInfoModal = () => {
    setItemToAdd(null);
    setCustomerInfoModalOpen(false);
  };

  const updateItemQuantity = (itemId: string, quantity: number) => {
    setCartItems((prevItems) => {
      if (quantity <= 0) {
        return prevItems.filter((item) => item.id !== itemId);
      }
      return prevItems.map((item) =>
        item.id === itemId ? { ...item, quantity } : item
      );
    });
  };

  const removeFromCart = (itemId: string) => {
    setCartItems((prevItems) => prevItems.filter((item) => item.id !== itemId));
  };

  const getCartCount = () => {
    return cartItems.reduce((total, item) => total + item.quantity, 0);
  };
  
  const getCartTotal = () => {
    if (!menuItems) return 0;
    return cartItems.reduce((total, cartItem) => {
        const menuItem = menuItems.find((item: MenuItem) => item.id === cartItem.id);
        return total + (menuItem?.price || 0) * cartItem.quantity;
    }, 0);
  }

  const clearCart = () => {
    setCartItems([]);
    setCustomerInfo(null);
    localStorage.removeItem("selah_customer_info");
    toast({
      title: "Session Ended",
      description: "Your cart and customer information have been cleared.",
    });
  };

  const placeOrder = async () => {
    if (!firestore || !customerInfo || cartItems.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Cannot place order',
        description: 'Your cart is empty or customer info is missing.'
      });
      return;
    }

    const orderItems = cartItems.map(cartItem => {
      const menuItem = menuItems?.find(item => item.id === cartItem.id);
      return {
        menuItemId: cartItem.id,
        quantity: cartItem.quantity,
        name: menuItem?.name || 'Unknown Item',
        price: menuItem?.price || 0
      };
    });

    const total = getCartTotal();

    try {
      await addDoc(collection(firestore, 'orders'), {
        customerInfo,
        items: orderItems,
        total,
        status: 'pending',
        createdAt: serverTimestamp()
      });

      toast({
        title: 'Order Placed!',
        description: 'Your order has been sent. You can add more items to a new order.'
      });

      setCartItems([]); // Only clear items, not customer info
      setCartOpen(false);

    } catch (e: any) {
      toast({
        variant: 'destructive',
        title: 'Order Failed',
        description: e.message || 'Could not place your order.'
      });
    }
  };

  const value: CartContextType = {
    cartItems,
    isCartOpen,
    menuItems,
    isMenuLoading,
    setCartOpen,
    addToCart,
    updateItemQuantity,
    removeFromCart,
    getCartCount,
    getCartTotal,
    clearCart,
    customerInfo,
    placeOrder,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
       <CustomerInfoModal 
        isOpen={isCustomerInfoModalOpen}
        onClose={closeCustomerInfoModal}
        onConfirm={handleCustomerInfoConfirm}
      />
    </CartContext.Provider>
  );
}
