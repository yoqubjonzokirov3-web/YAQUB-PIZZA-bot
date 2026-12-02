'use client';

import { useEffect, useRef } from 'react';
import { useTelegramContext } from '@/providers/TelegramProvider';
import { alertDialog, confirmDialog, haptic, openExternalLink, requestPhoneContact } from '@/lib/telegram';

/**
 * window.Telegram.WebApp obyekti, foydalanuvchi, HapticFeedback va dialoglar
 */
export function useTelegram() {
  const ctx = useTelegramContext();
  return {
    ...ctx,
    haptic,
    confirm: confirmDialog,
    alert: alertDialog,
    openLink: openExternalLink,
    requestContact: requestPhoneContact,
    close: () => {
      try {
        ctx.webApp?.close();
      } catch {
        /* noop */
      }
    },
  };
}

/**
 * Telegram BackButton. Bir nechta komponent (sahifa + bottom sheet) bir vaqtda
 * ishlatsa, eng oxirgi ochilgani ishlaydi (stek).
 */
export function useBackButton(onBack: () => void, enabled = true) {
  const { registerBackHandler } = useTelegramContext();
  const handlerRef = useRef(onBack);
  handlerRef.current = onBack;

  useEffect(() => {
    if (!enabled) return;
    return registerBackHandler(() => handlerRef.current());
  }, [enabled, registerBackHandler]);
}

interface MainButtonOptions {
  text: string;
  onClick: () => void;
  visible?: boolean;
  disabled?: boolean;
  loading?: boolean;
  color?: string;
  textColor?: string;
}

/**
 * Telegram MainButton (pastki native tugma). Telegram ichida true qaytaradi —
 * shunda sahifa o'zining HTML tugmasini yashirishi mumkin.
 */
export function useMainButton({
  text,
  onClick,
  visible = true,
  disabled = false,
  loading = false,
  color = '#FFB21E',
  textColor = '#1E0707',
}: MainButtonOptions): boolean {
  const { webApp, isTelegram } = useTelegramContext();
  const handlerRef = useRef(onClick);
  handlerRef.current = onClick;
  const active = isTelegram && !!webApp;

  useEffect(() => {
    if (!active || !webApp) return;
    const button = webApp.MainButton;
    const handler = () => {
      if (!button.isActive) return;
      handlerRef.current();
    };
    button.onClick(handler);
    return () => {
      button.offClick(handler);
      try {
        button.hideProgress();
        button.hide();
      } catch {
        /* noop */
      }
    };
  }, [active, webApp]);

  useEffect(() => {
    if (!active || !webApp) return;
    const button = webApp.MainButton;
    try {
      button.setParams({
        text,
        color: disabled ? '#5A2A22' : color,
        text_color: disabled ? '#C9A79C' : textColor,
        is_visible: visible,
        is_active: !disabled && !loading,
      });
      if (loading) button.showProgress(false);
      else button.hideProgress();
    } catch {
      /* noop */
    }
  }, [active, webApp, text, visible, disabled, loading, color, textColor]);

  return active;
}

export { haptic };
