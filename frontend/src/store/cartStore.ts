import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { PAYMENT_METHOD_IDS } from '@/lib/constants';
import type { Category, LatLng, PaymentMethod, Product } from '@/lib/types';
import { getRegularPriceFor } from '@/lib/utils';

export interface CartLine {
  key: string;
  productId: number;
  name: string;
  /** Ruscha nom (tarjima bo'lsa) */
  nameRu?: string | null;
  image: string;
  category: Category;
  size: number | null;
  /** Aksiya narxi (faqat birinchi buyurtmada amal qiladi) */
  price: number;
  /** Odatiy narx (keyingi buyurtmalar uchun). Aksiyasiz mahsulotda price ga teng */
  regularPrice: number;
  quantity: number;
}

interface DeliveryInfo {
  phone: string;
  address: string;
  location: LatLng | null;
  comment: string;
}

interface CartState extends DeliveryInfo {
  items: CartLine[];
  orderBump: boolean;
  paymentMethod: PaymentMethod;

  addItem: (product: Product, size: number | null, quantity?: number) => void;
  increment: (key: string) => void;
  decrement: (key: string) => void;
  /** Kartochkadagi "−": avval standart o'lchamdagi pozitsiyani, bo'lmasa oxirgisini kamaytiradi */
  decrementProduct: (productId: number, preferredSize: number | null) => void;
  remove: (key: string) => void;
  /** Savatchadagi narx/nom/rasmni joriy menyu bilan moslashtirish (eski savatcha yoki admin narxni o'zgartirganda) */
  syncWithProducts: (products: Product[]) => void;
  clearCart: () => void;
  setOrderBump: (value: boolean) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  setDelivery: (patch: Partial<DeliveryInfo>) => void;
}

const MAX_QTY = 50;

export const lineKey = (productId: number, size: number | null) => `${productId}:${size ?? 'x'}`;

function priceFor(product: Product, size: number | null): number {
  if (size && product.sizes?.length) {
    const match = product.sizes.find((s) => s.size === size);
    if (match) return match.price;
  }
  return product.price;
}

const decrementLine = (items: CartLine[], key: string) =>
  items.map((item) => (item.key === key ? { ...item, quantity: item.quantity - 1 } : item)).filter((item) => item.quantity > 0);

const isPaymentMethod = (value: unknown): value is PaymentMethod =>
  typeof value === 'string' && (PAYMENT_METHOD_IDS as string[]).includes(value);

/**
 * Savatcha: mahsulotlar, tanlangan manzil, to'lov usuli va Order Bump holati.
 * localStorage'da saqlanadi (skipHydration — SSR bilan mos kelishi uchun
 * TelegramProvider ichida qo'lda rehydrate qilinadi).
 */
export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      orderBump: false,
      paymentMethod: 'cash',
      phone: '',
      address: '',
      location: null,
      comment: '',

      addItem: (product, size, quantity = 1) =>
        set((state) => {
          const key = lineKey(product.id, size);
          const existing = state.items.find((item) => item.key === key);
          if (existing) {
            return {
              items: state.items.map((item) =>
                item.key === key ? { ...item, quantity: Math.min(item.quantity + quantity, MAX_QTY) } : item
              ),
            };
          }
          const price = priceFor(product, size);
          const line: CartLine = {
            key,
            productId: product.id,
            name: product.name,
            nameRu: product.translations?.ru?.name || null,
            image: product.image,
            category: product.category,
            size,
            price,
            regularPrice: getRegularPriceFor(product, price),
            quantity: Math.min(Math.max(quantity, 1), MAX_QTY),
          };
          return { items: [...state.items, line] };
        }),

      increment: (key) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.key === key ? { ...item, quantity: Math.min(item.quantity + 1, MAX_QTY) } : item
          ),
        })),

      decrement: (key) => set((state) => ({ items: decrementLine(state.items, key) })),

      decrementProduct: (productId, preferredSize) =>
        set((state) => {
          const preferred = lineKey(productId, preferredSize);
          const lines = state.items.filter((item) => item.productId === productId);
          if (lines.length === 0) return {};
          const target = lines.find((item) => item.key === preferred) ?? lines[lines.length - 1];
          return { items: decrementLine(state.items, target.key) };
        }),

      remove: (key) => set((state) => ({ items: state.items.filter((item) => item.key !== key) })),

      syncWithProducts: (products) =>
        set((state) => {
          const byId = new Map(products.map((p) => [p.id, p]));
          let changed = false;
          const items = state.items.map((item) => {
            const product = byId.get(item.productId);
            if (!product) return item;
            const price = priceFor(product, item.size);
            const regularPrice = getRegularPriceFor(product, price);
            const nameRu = product.translations?.ru?.name || null;
            if (
              item.price === price &&
              item.regularPrice === regularPrice &&
              item.name === product.name &&
              (item.nameRu ?? null) === nameRu &&
              item.image === product.image
            ) {
              return item;
            }
            changed = true;
            return { ...item, price, regularPrice, name: product.name, nameRu, image: product.image };
          });
          return changed ? { items } : {};
        }),

      clearCart: () => set({ items: [], orderBump: false, comment: '' }),

      setOrderBump: (value) => set({ orderBump: value }),

      setPaymentMethod: (method) => set({ paymentMethod: method }),

      setDelivery: (patch) => set(patch),
    }),
    {
      name: 'yaqub-pizza-cart',
      version: 2,
      // Serverda (SSR) localStorage'ga umuman tegmaymiz
      storage: createJSONStorage(() => {
        if (typeof window === 'undefined') throw new Error('SSR: storage mavjud emas');
        return window.localStorage;
      }),
      skipHydration: true,
      // v1 → v2: pozitsiyalarga odatiy narx qo'shildi, "Kripto" to'lov usuli olib tashlandi
      migrate: (persisted) => {
        const state = (persisted ?? {}) as Partial<CartState> & { items?: Partial<CartLine>[] };
        const items = Array.isArray(state.items)
          ? state.items
              .filter((item) => item && typeof item.key === 'string' && typeof item.price === 'number')
              .map((item) => ({ ...item, regularPrice: typeof item.regularPrice === 'number' ? item.regularPrice : item.price }) as CartLine)
          : [];
        return { ...state, items, paymentMethod: isPaymentMethod(state.paymentMethod) ? state.paymentMethod : 'cash' } as CartState;
      },
      // Har tiklashda ham to'lov usulini tekshiramiz (masalan, keyinchalik usul olib tashlansa)
      merge: (persisted, current) => {
        const merged = { ...current, ...(persisted as Partial<CartState>) };
        if (!isPaymentMethod(merged.paymentMethod)) merged.paymentMethod = 'cash';
        return merged;
      },
      partialize: (state) => ({
        items: state.items,
        orderBump: state.orderBump,
        paymentMethod: state.paymentMethod,
        phone: state.phone,
        address: state.address,
        location: state.location,
        comment: state.comment,
      }),
    }
  )
);
