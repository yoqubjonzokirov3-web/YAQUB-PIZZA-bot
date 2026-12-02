'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api } from '@/lib/api';
import { ADMIN_TG_ID } from '@/lib/constants';
import { getWebApp, isInsideTelegram, supportsVersion, type TelegramWebApp } from '@/lib/telegram';
import type { AppUser, TelegramUser } from '@/lib/types';
import { useCartStore } from '@/store/cartStore';
import { useLangStore } from '@/store/langStore';
import { Toaster } from '@/components/ui/Toast';

const ONBOARDING_KEY = 'yp_onboarded';
const HEADER_COLOR = '#1E0707';
const BACKGROUND_COLOR = '#140404';

interface TelegramContextValue {
  webApp: TelegramWebApp | null;
  isTelegram: boolean;
  tgUser: TelegramUser | null;
  user: AppUser | null;
  setUser: (user: AppUser | null) => void;
  isReady: boolean;
  isAdmin: boolean;
  isOnboarded: boolean;
  completeOnboarding: () => Promise<void>;
  refreshUser: () => Promise<AppUser | null>;
  /** Telegram BackButton stek: oxirgi ro'yxatdan o'tgan handler ishlaydi */
  registerBackHandler: (handler: () => void) => () => void;
}

const TelegramContext = createContext<TelegramContextValue | null>(null);

/**
 * Mini App yuklanganini, Telegram foydalanuvchisini va onboarding holatini boshqaradi.
 */
export function TelegramProvider({ children }: { children: ReactNode }) {
  const [webApp, setWebApp] = useState<TelegramWebApp | null>(null);
  const [isTelegram, setIsTelegram] = useState(false);
  const [user, setUser] = useState<AppUser | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [localOnboarded, setLocalOnboarded] = useState(false);

  const webAppRef = useRef<TelegramWebApp | null>(null);
  const backStack = useRef<{ id: number; handler: () => void }[]>([]);
  const backSeq = useRef(0);

  // 1) Telegram WebApp ni ishga tushirish
  useEffect(() => {
    const wa = getWebApp();
    const inside = isInsideTelegram(wa);

    if (inside && wa) {
      try {
        wa.ready();
        wa.expand();
      } catch {
        /* noop */
      }
      try {
        if (supportsVersion(wa, '6.1')) {
          wa.setHeaderColor(HEADER_COLOR);
          wa.setBackgroundColor(BACKGROUND_COLOR);
        }
        if (supportsVersion(wa, '7.7')) wa.disableVerticalSwipes();
        if (supportsVersion(wa, '7.10')) wa.setBottomBarColor(BACKGROUND_COLOR);
      } catch {
        /* eski klientlar */
      }
    }

    webAppRef.current = inside ? wa : null;
    setWebApp(inside ? wa : null);
    setIsTelegram(inside);

    // Savatchani localStorage'dan tiklash (SSR'dan keyin)
    void useCartStore.persist?.rehydrate();

    try {
      setLocalOnboarded(window.localStorage.getItem(ONBOARDING_KEY) === '1');
    } catch {
      /* private mode */
    }

    let cancelled = false;
    api
      .getMe()
      .then(({ user: me }) => {
        if (cancelled) return;
        setUser(me);

        // Til: server (bot /lang yoki boshqa qurilma) ustun; server bo'sh bo'lsa — mahalliy tanlovni saqlab qo'yamiz
        const langStore = useLangStore.getState();
        if (me.language === 'uz' || me.language === 'ru') {
          if (me.language !== langStore.lang) langStore.setLang(me.language);
        } else if (langStore.lang === 'ru') {
          api
            .updateMe({ language: 'ru' })
            .then(({ user: updated }) => !cancelled && setUser(updated))
            .catch(() => undefined);
        }
        // Telefon/manzil hali kiritilmagan bo'lsa profildan to'ldiramiz
        const cart = useCartStore.getState();
        const patch: Parameters<typeof cart.setDelivery>[0] = {};
        if (!cart.phone && me.phone) patch.phone = me.phone;
        if (!cart.address && me.address) patch.address = me.address;
        if (!cart.location && me.location) patch.location = me.location;
        if (Object.keys(patch).length) cart.setDelivery(patch);
      })
      .catch(() => {
        /* Telegram'dan tashqarida yoki server ishlamayapti — mehmon rejimi */
      })
      .finally(() => {
        if (!cancelled) setIsReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // 2) BackButton — yagona onClick, stekdagi oxirgi handler chaqiriladi
  useEffect(() => {
    if (!webApp) return;
    const onBack = () => {
      const top = backStack.current[backStack.current.length - 1];
      top?.handler();
    };
    webApp.BackButton.onClick(onBack);
    return () => webApp.BackButton.offClick(onBack);
  }, [webApp]);

  const syncBackButton = useCallback(() => {
    const wa = webAppRef.current;
    if (!wa) return;
    try {
      if (backStack.current.length > 0) wa.BackButton.show();
      else wa.BackButton.hide();
    } catch {
      /* noop */
    }
  }, []);

  const registerBackHandler = useCallback(
    (handler: () => void) => {
      backSeq.current += 1;
      const id = backSeq.current;
      backStack.current.push({ id, handler });
      syncBackButton();
      return () => {
        backStack.current = backStack.current.filter((entry) => entry.id !== id);
        syncBackButton();
      };
    },
    [syncBackButton]
  );

  // webApp tayyor bo'lgach, avval ro'yxatdan o'tgan handlerlar uchun tugmani ko'rsatamiz
  useEffect(() => {
    syncBackButton();
  }, [webApp, syncBackButton]);

  const refreshUser = useCallback(async () => {
    try {
      const { user: me } = await api.getMe();
      setUser(me);
      return me;
    } catch {
      return null;
    }
  }, []);

  const completeOnboarding = useCallback(async () => {
    setLocalOnboarded(true);
    try {
      window.localStorage.setItem(ONBOARDING_KEY, '1');
    } catch {
      /* noop */
    }
    try {
      const { user: me } = await api.completeOnboarding();
      setUser(me);
    } catch {
      /* oflayn — localStorage yetarli */
    }
  }, []);

  const tgUser = (webApp?.initDataUnsafe?.user as TelegramUser | undefined) ?? null;
  const isAdmin = user?.role === 'admin' || (!!tgUser && String(tgUser.id) === ADMIN_TG_ID);
  const isOnboarded = Boolean(user?.isOnboarded) || localOnboarded;

  const value = useMemo<TelegramContextValue>(
    () => ({
      webApp,
      isTelegram,
      tgUser,
      user,
      setUser,
      isReady,
      isAdmin,
      isOnboarded,
      completeOnboarding,
      refreshUser,
      registerBackHandler,
    }),
    [webApp, isTelegram, tgUser, user, isReady, isAdmin, isOnboarded, completeOnboarding, refreshUser, registerBackHandler]
  );

  return (
    <TelegramContext.Provider value={value}>
      {children}
      <Toaster />
    </TelegramContext.Provider>
  );
}

export function useTelegramContext(): TelegramContextValue {
  const ctx = useContext(TelegramContext);
  if (!ctx) throw new Error('useTelegramContext TelegramProvider ichida ishlatilishi kerak');
  return ctx;
}
