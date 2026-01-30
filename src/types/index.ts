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

export type Review = {
    id: string;
    name: string;
    reviewText: string;
    rating: number;
    showOnHomepage: boolean;
    createdAt: any; // Can be Firebase Timestamp
};

export type SiteSettings = {
    id: string;
    aboutContent: string;
};
