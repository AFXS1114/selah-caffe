export type MenuItem = {
  id: string;
  name: string;
  description?: string;
  price?: number;
  image?: string;
};

export type CartItem = {
  id: string;
  quantity: number;
};
