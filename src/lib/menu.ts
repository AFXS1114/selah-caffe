import type { MenuItem } from "@/types";

export const menuItems: MenuItem[] = [
  {
    id: "1",
    name: "Espresso",
    description: "A rich and aromatic shot of pure espresso.",
    price: 3.00,
    image: "espresso",
  },
  {
    id: "2",
    name: "Latte",
    description: "Smooth espresso with steamed milk and a light layer of foam.",
    price: 4.50,
    image: "latte",
  },
  {
    id: "3",
    name: "Cappuccino",
    description: "A perfect balance of espresso, steamed milk, and airy foam.",
    price: 4.50,
    image: "cappuccino",
  },
  {
    id: "4",
    name: "Americano",
    description: "Espresso diluted with hot water, for a rich, robust flavor.",
    price: 3.50,
    image: "americano",
  },
  {
    id: "5",
    name: "Mocha",
    description: "A decadent blend of rich espresso, steamed milk, and chocolate.",
    price: 5.00,
    image: "mocha",
  },
  {
    id: "6",
    name: "Macchiato",
    description: "Espresso with just a dollop of steamed milk foam.",
    price: 3.75,
    image: "macchiato",
  },
];
