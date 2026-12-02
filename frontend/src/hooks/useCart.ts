'use client';

import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import type { CreateOrderPayload, Product } from '@/lib/types';
import { useCartStore, type CartLine } from '@/store/cartStore';
import { useFirstOrderPromo, useOrderBumpAvailable } from './usePromo';

/** Pozitsiyaning amaldagi narxi: birinchi buyurtmada aksiya narxi, keyin odatiy narx */
export const linePrice = (line: CartLine, promo: boolean) => (promo ? line.price : line.regularPrice ?? line.price);

const DELIVERY_FEE = 0; // Yetkazib berish har doim BEPUL

let bumpCache: Product | null | undefined;

/**
 * Savat hisob-kitoblari va Order Bump ("Maxsus taklif": Pepsi 1.5L BEPUL, faqat dastlabki 3 ta buyurtmada) logikasi
 */
export function useCart() {
  const items = useCartStore((s) => s.items);
  const orderBump = useCartStore((s) => s.orderBump);
  const setOrderBump = useCartStore((s) => s.setOrderBump);
  const addItem = useCartStore((s) => s.addItem);
  const increment = useCartStore((s) => s.increment);
  const decrement = useCartStore((s) => s.decrement);
  const remove = useCartStore((s) => s.remove);
  const clearCart = useCartStore((s) => s.clearCart);
  const promo = useFirstOrderPromo();
  const bumpAvailable = useOrderBumpAvailable();

  const [bumpProduct, setBumpProduct] = useState<Product | null>(bumpCache ?? null);
  const [bumpLoading, setBumpLoading] = useState(bumpCache === undefined);

  // Narxlarni joriy menyu bilan moslashtirish (api.getProducts 60 s keshlanadi — qo'shimcha so'rov deyarli yo'q)
  const syncWithProducts = useCartStore((s) => s.syncWithProducts);
  const hasItems = items.length > 0;
  useEffect(() => {
    if (!hasItems) return;
    let cancelled = false;
    api
      .getProducts()
      .then(({ products }) => {
        if (!cancelled) syncWithProducts(products);
      })
      .catch(() => {
        /* oflayn — saqlangan narxlar qoladi, yakuniy narxni baribir server hisoblaydi */
      });
    return () => {
      cancelled = true;
    };
  }, [hasItems, syncWithProducts]);

  useEffect(() => {
    if (bumpCache !== undefined) return;
    let cancelled = false;
    api
      .getOrderBump()
      .then(({ product }) => {
        bumpCache = product;
        if (!cancelled) setBumpProduct(product);
      })
      .catch(() => {
        if (!cancelled) setBumpProduct(null);
      })
      .finally(() => {
        if (!cancelled) setBumpLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // 3 ta buyurtmadan keyin maxsus taklif ko'rsatilmaydi
  const offeredBump = bumpAvailable ? bumpProduct : null;

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, item) => sum + linePrice(item, promo) * item.quantity, 0);
    const regularSubtotal = items.reduce((sum, item) => sum + (item.regularPrice ?? item.price) * item.quantity, 0);
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    // Birinchi buyurtma aksiyasi tufayli tejalgan summa (maxsus taklif BEPUL — jamiga qo'shilmaydi)
    const savings = promo ? regularSubtotal - subtotal : 0;
    const total = subtotal + DELIVERY_FEE;
    return { subtotal, count, savings, deliveryFee: DELIVERY_FEE, total };
  }, [items, promo]);

  const buildOrderItems = (): CreateOrderPayload['items'] =>
    items.map((item) => ({ productId: item.productId, size: item.size, quantity: item.quantity }));

  return {
    items,
    promo,
    isEmpty: items.length === 0,
    ...totals,
    orderBump: orderBump && !!offeredBump,
    setOrderBump,
    bumpProduct: offeredBump,
    bumpLoading,
    addItem,
    increment,
    decrement,
    remove,
    clearCart,
    buildOrderItems,
  };
}

/** Pastki navigatsiya va header uchun yengil hisoblagich */
export function useCartCount(): number {
  return useCartStore((s) => s.items.reduce((sum, item) => sum + item.quantity, 0));
}
