'use client';

import { useTelegramContext } from '@/providers/TelegramProvider';

/**
 * Aksiya narxlari faqat mijozning birinchi buyurtmasiga amal qiladi.
 * Backend /api/me javobidagi `firstOrderPromo` ga tayanadi; foydalanuvchi hali
 * aniqlanmagan bo'lsa (mehmon) — yangi mijoz sifatida aksiya ko'rsatiladi.
 * Yakuniy narxni baribir backend hisoblaydi.
 */
export function useFirstOrderPromo(): boolean {
  const { user } = useTelegramContext();
  return user ? user.firstOrderPromo !== false : true;
}

/**
 * Savatchadagi bepul "Maxsus taklif" (Order Bump) faqat dastlabki 3 ta buyurtmaga.
 * Backend /api/me javobidagi `orderBumpAvailable` ga tayanadi; buyurtmada ham backend tekshiradi.
 */
export function useOrderBumpAvailable(): boolean {
  const { user } = useTelegramContext();
  return user ? user.orderBumpAvailable !== false : true;
}
