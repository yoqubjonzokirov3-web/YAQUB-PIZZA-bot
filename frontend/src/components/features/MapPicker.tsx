'use client';

import { useState } from 'react';
import { ExternalLink, LocateFixed, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useT } from '@/hooks/useT';
import type { TKey } from '@/lib/i18n';
import { haptic, openExternalLink, requestTelegramLocation } from '@/lib/telegram';
import type { LatLng } from '@/lib/types';
import { mapsUrl } from '@/lib/utils';
import type { Lang } from '@/store/langStore';

interface MapPickerProps {
  value: LatLng | null;
  onChange: (value: LatLng | null) => void;
  /** Foydalanuvchi botga yuborgan oxirgi lokatsiya */
  botLocation?: LatLng | null;
}

/**
 * Yandex Maps vidjeti (API kalitisiz ishlaydi). O'zbekistonda Google'ga qaraganda aniqroq.
 * ll / pt formatida avval uzunlik (lng), keyin kenglik (lat) yoziladi.
 */
function yandexEmbedUrl({ lat, lng }: LatLng, lang: Lang): string {
  const point = `${lng.toFixed(6)},${lat.toFixed(6)}`;
  return `https://yandex.uz/map-widget/v1/?ll=${point}&z=16&pt=${point},pm2rdm&l=map&lang=${lang === 'ru' ? 'ru_RU' : 'uz_UZ'}`;
}

function getBrowserLocation(t: (key: TKey) => string): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error(t('map.err.unsupported')));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: Number(pos.coords.latitude.toFixed(6)), lng: Number(pos.coords.longitude.toFixed(6)) }),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) reject(new Error(t('map.err.denied')));
        else if (err.code === err.TIMEOUT) reject(new Error(t('map.err.timeout')));
        else reject(new Error(t('map.err.failed')));
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  });
}

const sameLocation = (a: LatLng | null | undefined, b: LatLng | null | undefined) =>
  !!a && !!b && Math.abs(a.lat - b.lat) < 1e-5 && Math.abs(a.lng - b.lng) < 1e-5;

/**
 * Lokatsiya tanlash: Telegram LocationManager (8.0+) → brauzer geolocation → botga yuborilgan lokatsiya.
 * Tanlangan nuqta Yandex xaritasida ko'rsatiladi.
 */
export function MapPicker({ value, onChange, botLocation }: MapPickerProps) {
  const { t, lang } = useT();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const detect = async () => {
    setLoading(true);
    setError('');
    try {
      const fromTelegram = await requestTelegramLocation();
      const location = fromTelegram ?? (await getBrowserLocation(t));
      onChange(location);
      haptic.notification('success');
    } catch (err) {
      setError((err as Error).message);
      haptic.notification('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2.5">
      {value && (
        <div className="overflow-hidden rounded-2xl ring-1 ring-white/10">
          <iframe
            key={`${value.lat},${value.lng}`}
            title={t('map.title')}
            src={yandexEmbedUrl(value, lang)}
            className="h-44 w-full border-0 bg-brand-700"
            loading="lazy"
            allowFullScreen
          />
          <div className="flex items-center justify-between gap-2 bg-white/[0.05] px-3 py-2 text-xs">
            <span className="truncate font-medium text-muted">
              📍 {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
            </span>
            <div className="flex shrink-0 gap-1">
              <button
                type="button"
                onClick={() => openExternalLink(mapsUrl(value.lat, value.lng))}
                className="flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-gold hover:bg-white/5"
              >
                <ExternalLink className="h-3.5 w-3.5" /> {t('map.open')}
              </button>
              <button
                type="button"
                onClick={() => onChange(null)}
                aria-label={t('map.remove')}
                className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-cream"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={detect} loading={loading} leftIcon={<LocateFixed className="h-[18px] w-[18px] text-gold" />} className="flex-1">
          {value ? t('map.redetect') : t('map.detect')}
        </Button>
        {botLocation && !sameLocation(botLocation, value) && (
          <Button variant="outline" onClick={() => onChange(botLocation)} leftIcon={<Send className="h-4 w-4" />}>
            {t('map.fromBot')}
          </Button>
        )}
      </div>

      {error && <p className="pl-1 text-xs font-medium text-hot-soft">{error}</p>}
      <p className="pl-1 text-xs text-muted/80">{t('map.hint')}</p>
    </div>
  );
}
