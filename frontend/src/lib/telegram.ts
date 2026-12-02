import type WebAppSDK from '@twa-dev/sdk';

/**
 * Telegram WebApp turi @twa-dev/sdk dan olinadi.
 * Runtime obyekt esa layout.tsx da yuklangan rasmiy telegram-web-app.js skriptidan
 * (window.Telegram.WebApp) olinadi — SSR bilan muammo bo'lmasligi uchun.
 */
export type TelegramWebApp = typeof WebAppSDK;

type HapticImpact = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft';
type HapticNotification = 'error' | 'success' | 'warning';

export function getWebApp(): TelegramWebApp | null {
  if (typeof window === 'undefined') return null;
  const tg = (window as unknown as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram;
  return tg?.WebApp ?? null;
}

/** Ilova haqiqatan Telegram ichida ochilganmi (initData mavjud) */
export function isInsideTelegram(webApp: TelegramWebApp | null): webApp is TelegramWebApp {
  return !!webApp && typeof webApp.initData === 'string' && webApp.initData.length > 0;
}

export function supportsVersion(webApp: TelegramWebApp | null, version: string): boolean {
  if (!webApp) return false;
  try {
    return webApp.isVersionAtLeast(version);
  } catch {
    return false;
  }
}

function activeWebApp(): TelegramWebApp | null {
  const webApp = getWebApp();
  return isInsideTelegram(webApp) ? webApp : null;
}

/** Xavfsiz HapticFeedback (Telegram'dan tashqarida jim) */
export const haptic = {
  impact(style: HapticImpact = 'light') {
    try {
      const webApp = activeWebApp();
      if (webApp && supportsVersion(webApp, '6.1')) webApp.HapticFeedback.impactOccurred(style);
    } catch {
      /* noop */
    }
  },
  notification(type: HapticNotification) {
    try {
      const webApp = activeWebApp();
      if (webApp && supportsVersion(webApp, '6.1')) webApp.HapticFeedback.notificationOccurred(type);
    } catch {
      /* noop */
    }
  },
  selection() {
    try {
      const webApp = activeWebApp();
      if (webApp && supportsVersion(webApp, '6.1')) webApp.HapticFeedback.selectionChanged();
    } catch {
      /* noop */
    }
  },
};

/** Tasdiqlash oynasi: Telegram showConfirm yoki brauzer confirm */
export function confirmDialog(message: string): Promise<boolean> {
  const webApp = activeWebApp();
  if (webApp && supportsVersion(webApp, '6.2')) {
    return new Promise((resolve) => {
      try {
        webApp.showConfirm(message, (ok: boolean) => resolve(!!ok));
      } catch {
        resolve(window.confirm(message));
      }
    });
  }
  return Promise.resolve(typeof window !== 'undefined' ? window.confirm(message) : false);
}

export function alertDialog(message: string): Promise<void> {
  const webApp = activeWebApp();
  if (webApp && supportsVersion(webApp, '6.2')) {
    return new Promise((resolve) => {
      try {
        webApp.showAlert(message, () => resolve());
      } catch {
        window.alert(message);
        resolve();
      }
    });
  }
  if (typeof window !== 'undefined') window.alert(message);
  return Promise.resolve();
}

export function openExternalLink(url: string) {
  const webApp = activeWebApp();
  if (webApp) {
    try {
      webApp.openLink(url);
      return;
    } catch {
      /* fallback */
    }
  }
  if (typeof window !== 'undefined') window.open(url, '_blank', 'noopener,noreferrer');
}

/**
 * Telefon raqamni Telegram orqali so'rash (Bot API 6.9+).
 * Kontakt botga ham yuboriladi va bot uni bazaga saqlaydi.
 */
export function requestPhoneContact(): Promise<string | null> {
  const webApp = activeWebApp();
  if (!webApp || !supportsVersion(webApp, '6.9') || typeof webApp.requestContact !== 'function') {
    return Promise.resolve(null);
  }
  // Yangi klientlar callback'ga ikkinchi argument sifatida kontaktni ham beradi
  const requestContact = webApp.requestContact as unknown as (
    cb: (shared: boolean, response?: { responseUnsafe?: { contact?: { phone_number?: string } } }) => void
  ) => void;
  return new Promise((resolve) => {
    try {
      requestContact.call(webApp, (shared, response) => {
        if (!shared) return resolve(null);
        resolve(response?.responseUnsafe?.contact?.phone_number ?? '');
      });
    } catch {
      resolve(null);
    }
  });
}

interface LocationManagerLike {
  isInited: boolean;
  isLocationAvailable: boolean;
  init: (cb?: () => void) => void;
  getLocation: (cb: (data: { latitude: number; longitude: number } | null) => void) => void;
}

/** Telegram LocationManager (Bot API 8.0+) — mavjud bo'lmasa null */
export function requestTelegramLocation(): Promise<{ lat: number; lng: number } | null> {
  const webApp = activeWebApp();
  const manager = (webApp as unknown as { LocationManager?: LocationManagerLike } | null)?.LocationManager;
  if (!webApp || !manager || !supportsVersion(webApp, '8.0')) return Promise.resolve(null);

  return new Promise((resolve) => {
    const read = () => {
      if (!manager.isLocationAvailable) return resolve(null);
      manager.getLocation((data) => resolve(data ? { lat: data.latitude, lng: data.longitude } : null));
    };
    try {
      if (manager.isInited) read();
      else manager.init(read);
    } catch {
      resolve(null);
    }
  });
}
