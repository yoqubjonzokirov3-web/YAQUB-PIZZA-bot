import type { Category, OrderStatus, PaymentMethod, Product, ProductTag, StoredPaymentMethod, StoryType } from './types';

export const BRAND = {
  name: 'Yaqub Pizza',
  deliveryMinutes: 35,
  happyCustomers: '8,000+',
} as const;

export const ADMIN_TG_ID = process.env.NEXT_PUBLIC_ADMIN_TG_ID || '5795095215';
export const BOT_USERNAME = process.env.NEXT_PUBLIC_BOT_USERNAME || '';

export type CatalogFilterId =
  | 'all'
  | 'bestseller'
  | 'meat'
  | 'cheese'
  | 'spicy'
  | 'vegetarian'
  | 'combo'
  | 'snack'
  | 'drink';

export interface CatalogFilter {
  id: CatalogFilterId;
  label: string;
  emoji: string;
  match: (product: Product) => boolean;
}

export const CATALOG_FILTERS: CatalogFilter[] = [
  { id: 'all', label: 'Barchasi', emoji: '🍽', match: () => true },
  { id: 'bestseller', label: "Eng ko'p sotilganlar", emoji: '🏆', match: (p) => p.tags.includes('bestseller') },
  { id: 'meat', label: "Go'shtli", emoji: '🥩', match: (p) => p.tags.includes('meat') },
  { id: 'cheese', label: 'Pishloqli', emoji: '🧀', match: (p) => p.tags.includes('cheese') },
  { id: 'spicy', label: 'Achchiq', emoji: '🌶', match: (p) => p.tags.includes('spicy') },
  { id: 'vegetarian', label: 'Vegetarian', emoji: '🥦', match: (p) => p.tags.includes('vegetarian') },
  { id: 'combo', label: 'Kombo', emoji: '🎁', match: (p) => p.category === 'combo' },
  { id: 'snack', label: 'Sneklar', emoji: '🍟', match: (p) => p.category === 'snack' },
  { id: 'drink', label: 'Ichimliklar', emoji: '🥤', match: (p) => p.category === 'drink' },
];

export const PAYMENT_METHODS: { id: PaymentMethod; label: string; hint: string }[] = [
  { id: 'cash', label: 'Naqd pul', hint: "Kuryerga to'lov" },
  { id: 'click_payme', label: 'Click / Payme / Paynet', hint: 'Karta orqali' },
  { id: 'stars', label: 'Telegram Stars', hint: 'Stars bilan' },
];

export const PAYMENT_METHOD_IDS = PAYMENT_METHODS.map((m) => m.id);

/** Buyurtmalar tarixida ko'rsatish uchun (eski 'crypto' buyurtmalar ham to'g'ri chiqadi) */
export const PAYMENT_LABELS: Record<StoredPaymentMethod, string> = {
  cash: 'Naqd pul',
  click_payme: 'Click / Payme / Paynet',
  stars: 'Telegram Stars',
  crypto: 'Kripto',
};

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; tone: 'gold' | 'hot' | 'success' | 'muted' | 'info' }> = {
  accepted: { label: 'Qabul qilindi', tone: 'info' },
  cooking: { label: 'Pishmoqda 🔥', tone: 'hot' },
  delivering: { label: 'Kuryerda 🛵', tone: 'gold' },
  delivered: { label: 'Yetkazildi ✅', tone: 'success' },
  cancelled: { label: 'Bekor qilindi', tone: 'muted' },
};

/** Profil sahifasidagi kuzatuv bosqichlari */
export const ORDER_STEPS: OrderStatus[] = ['accepted', 'cooking', 'delivering', 'delivered'];

export const ACTIVE_STATUSES: OrderStatus[] = ['accepted', 'cooking', 'delivering'];

export const CATEGORY_LABELS: Record<Category, string> = {
  pizza: 'Pitsa',
  combo: 'Kombo',
  snack: 'Snek',
  drink: 'Ichimlik',
};

export const TAG_LABELS: Record<ProductTag, string> = {
  bestseller: 'Hit',
  meat: "Go'shtli",
  cheese: 'Pishloqli',
  spicy: 'Achchiq',
  vegetarian: 'Vegetarian',
};

export const STORY_TYPE_LABELS: Record<StoryType, string> = {
  promo: 'Aksiya',
  combo: 'Kombo',
  review: 'Sharh',
  news: 'Yangilik',
};

export const DEFAULT_PIZZA_SIZES = [25, 30, 35];
