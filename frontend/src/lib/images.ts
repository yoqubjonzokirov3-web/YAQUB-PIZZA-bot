/**
 * Interfeys rasmlari (onboarding, hero, bannerlar).
 * Pinterest uslubidagi, tekshirilgan Unsplash CDN rasmlari. Istalgan URL'ni
 * (masalan https://i.pinimg.com/...) shu yerda almashtirishingiz mumkin.
 * Rasm yuklanmasa SafeImage avtomatik ravishda /public/images/ dagi fallback'ni ko'rsatadi.
 */

const unsplash = (id: string, width = 1080) => `https://images.unsplash.com/${id}?w=${width}&q=80&auto=format&fit=crop`;

export const FALLBACK_IMAGES = {
  pizza: '/images/pizza-fallback.svg',
  drink: '/images/drink-fallback.svg',
  story: '/images/story-fallback.svg',
  banner: '/images/banner-fallback.svg',
  logo: '/images/logo.svg',
} as const;

export const UI_IMAGES = {
  onboarding: [
    unsplash('photo-1579751626657-72bc17010498'), // tosh pech va pitsa
    unsplash('photo-1526367790999-0150786686a2'), // kuryer
    unsplash('photo-1600628421055-4d30de868b8f'), // do'stlar pitsa bilan
  ],
  hero: unsplash('photo-1513104890138-7c749659a591', 1200),
  special: unsplash('photo-1571407970349-bc81e7e96d47', 600),
  emptyCart: unsplash('photo-1601924582970-9238bcb495d9', 600),
  // Onboarding 3-slayddagi kichik doiralar (menyudan namunalar)
  teasers: [
    unsplash('photo-1628840042765-356cda07504e', 120),
    unsplash('photo-1588315029754-2dd089d39a1a', 120),
    unsplash('photo-1571407970349-bc81e7e96d47', 120),
    unsplash('photo-1629203851122-3726ecdf080e', 120),
  ],
} as const;

export function fallbackFor(category?: string): string {
  return category === 'drink' ? FALLBACK_IMAGES.drink : FALLBACK_IMAGES.pizza;
}
