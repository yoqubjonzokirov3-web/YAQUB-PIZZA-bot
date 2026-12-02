export type Category = 'pizza' | 'combo' | 'snack' | 'drink';
export type ProductTag = 'bestseller' | 'meat' | 'cheese' | 'spicy' | 'vegetarian';
export type PaymentMethod = 'cash' | 'click_payme' | 'stars';
/** Eski buyurtmalarda saqlangan usullar ham bo'lishi mumkin (masalan 'crypto') */
export type StoredPaymentMethod = PaymentMethod | 'crypto';
export type OrderStatus = 'accepted' | 'cooking' | 'delivering' | 'delivered' | 'cancelled';
export type StoryType = 'promo' | 'combo' | 'review' | 'news';
export type UserRole = 'user' | 'admin';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface ProductSize {
  size: number;
  price: number;
}

/** Mahsulotning boshqa tildagi matnlari (bo'sh maydon — o'zbekcha ko'rsatiladi) */
export interface ProductTranslation {
  name?: string;
  description?: string;
  ingredients?: string[];
  benefits?: string[];
  weight?: string | null;
}

export interface StoryTranslation {
  title?: string;
  buttonText?: string | null;
  /** Slaydlar tartibi asosiy slaydlar bilan bir xil */
  slides?: { title?: string; text?: string }[];
}

export interface Product {
  id: number;
  translations?: { ru?: ProductTranslation };
  name: string;
  description: string;
  oldPrice: number | null;
  price: number;
  category: Category;
  tags: ProductTag[];
  image: string;
  ingredients: string[];
  benefits: string[];
  sizes: ProductSize[];
  weight: string | null;
  rating: number;
  isPopular: boolean;
  isOrderBump: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface StorySlide {
  image: string;
  title?: string;
  text?: string;
}

export interface Story {
  id: number;
  title: string;
  type: StoryType;
  cover: string;
  slides: StorySlide[];
  buttonText: string | null;
  buttonLink: string | null;
  isActive: boolean;
  sortOrder: number;
  translations?: { ru?: StoryTranslation };
}

export interface SavedAddress {
  id: string;
  label: string;
  address: string;
  location: LatLng | null;
}

export interface AppUser {
  id: number;
  telegramId: string;
  fullName: string;
  username: string | null;
  phone: string | null;
  address: string | null;
  location: LatLng | null;
  addresses: SavedAddress[];
  photoUrl: string | null;
  role: UserRole;
  isOnboarded: boolean;
  /** Aksiya narxlari faqat birinchi buyurtmaga: hali buyurtma bermagan bo'lsa true */
  firstOrderPromo?: boolean;
  /** Savatchadagi bepul "Maxsus taklif" faqat dastlabki 3 ta buyurtmaga: undan keyin false */
  orderBumpAvailable?: boolean;
  /** Ilova va bot tili (null — hali tanlanmagan, o'zbekcha) */
  language?: 'uz' | 'ru' | null;
  createdAt?: string;
}

export interface OrderItem {
  productId: number;
  name: string;
  nameRu?: string | null;
  image: string;
  category?: Category;
  size: number | null;
  price: number;
  /** Odatiy narx (aksiya qo'llangan bo'lsa price dan katta) */
  regularPrice?: number;
  quantity: number;
  total: number;
  isBump?: boolean;
}

export interface StatusHistoryEntry {
  status: OrderStatus;
  at: string;
}

export interface Order {
  id: number;
  userId: number;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  totalPrice: number;
  customerName: string | null;
  phone: string;
  address: string;
  location: LatLng | null;
  comment: string | null;
  paymentMethod: StoredPaymentMethod;
  paymentStatus: 'pending' | 'paid' | 'refunded';
  status: OrderStatus;
  statusHistory: StatusHistoryEntry[];
  orderBump: boolean;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: number;
    telegramId: string;
    fullName: string;
    username: string | null;
    phone: string | null;
  };
}

export interface CreateOrderPayload {
  items: { productId: number; size: number | null; quantity: number }[];
  orderBump: boolean;
  phone: string;
  address: string;
  location: LatLng | null;
  comment: string;
  paymentMethod: PaymentMethod;
}

export interface AdminStats {
  today: { orders: number; revenue: number; newUsers: number };
  total: { orders: number; revenue: number; users: number; avgCheck: number };
  activeOrders: number;
  byStatus: Record<OrderStatus, number>;
  last7Days: { date: string; label: string; orders: number; revenue: number }[];
  topProducts: { productId: number; name: string; nameRu?: string | null; image: string; quantity: number; revenue: number }[];
}

export interface LibraryImage {
  id: string;
  label: string;
  group: 'pizza' | 'combo' | 'story' | 'snack' | 'drink' | 'review';
  url: string;
}

/** Telegram initDataUnsafe.user */
export interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  photo_url?: string;
  is_premium?: boolean;
}
