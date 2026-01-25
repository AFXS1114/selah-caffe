export type MenuItem = {
  id: string;
  name: string;
  description?: string;
  price?: number;
  imageUrl?: string;
  showInTodaysMenu?: boolean;
};

export type CartItem = {
  id: string;
  quantity: number;
};
