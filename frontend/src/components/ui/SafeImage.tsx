'use client';

import { useCallback, useState, type ImgHTMLAttributes } from 'react';
import { FALLBACK_IMAGES } from '@/lib/images';
import { cn } from '@/lib/utils';

export interface SafeImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  fallback?: string;
  /** Yuklanguncha rasm o'rnida fon (konteyner rangi) turadi, yuklangach rasm yumshoq paydo bo'ladi */
  shimmer?: boolean;
}

/**
 * Tashqi rasm (Pinterest / Unsplash / admin kiritgan URL) yuklanmasa,
 * avtomatik /public/images/ dagi fallback rasmga almashadi.
 *
 * Muhim: "yuklandi" holati src'ga bog'langan va useEffect'da qayta tiklanmaydi —
 * aks holda keshdan tez yuklangan rasmda holat "yuklanmoqda"da qotib qolib,
 * rasm to'xtovsiz miltillardi (oldingi animate-pulse xatosi).
 */
export function SafeImage({
  src,
  fallback = FALLBACK_IMAGES.pizza,
  alt = '',
  className,
  shimmer = false,
  onLoad,
  onError,
  ...rest
}: SafeImageProps) {
  const primary = src || fallback;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  const current = failedSrc === primary ? fallback : primary;
  const loaded = loadedSrc === current;

  // Keshdan oniy yuklangan rasm uchun onLoad React ulanishidan oldin o'tib ketishi mumkin
  const imgRef = useCallback(
    (img: HTMLImageElement | null) => {
      if (img && img.complete && img.naturalWidth > 0) setLoadedSrc(current);
    },
    [current]
  );

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={imgRef}
      src={current}
      alt={alt}
      loading="lazy"
      decoding="async"
      draggable={false}
      referrerPolicy="no-referrer"
      onLoad={(event) => {
        setLoadedSrc(current);
        onLoad?.(event);
      }}
      onError={(event) => {
        if (current !== fallback) setFailedSrc(primary);
        else setLoadedSrc(current); // fallback ham yuklanmasa — baribir ko'rinadigan qilamiz
        onError?.(event);
      }}
      className={cn('transition-opacity duration-300', shimmer && !loaded && 'opacity-0', className)}
      {...rest}
    />
  );
}
