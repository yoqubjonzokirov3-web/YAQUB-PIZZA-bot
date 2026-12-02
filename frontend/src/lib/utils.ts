import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';
import { getLang } from '@/store/langStore';
import type { Product, ProductSize } from './types';

// Loyihadagi maxsus Tailwind tokenlari (tailwind.config.ts) ham to'g'ri birlashishi uchun
const twMerge = extendTailwindMerge<'text-shadow'>({
  extend: {
    classGroups: {
      shadow: ['shadow-glow', 'shadow-card', 'shadow-inner-line'],
      'bg-image': ['bg-gold-gradient', 'bg-brand-radial', 'bg-story-ring'],
      'text-shadow': ['text-shadow'],
    },
  },
});

/** Klasslarni birlashtirish: keyingi Tailwind klassi oldingisini bekor qiladi (masalan h-14 → h-12) */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** 85000 -> "85 000" */
export function formatNumber(value: number): string {
  const n = Math.round(Number(value) || 0);
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** 85000 -> "85 000 so'm" (ruschada "85 000 сум") */
export function formatPrice(value: number): string {
  return `${formatNumber(value)} ${getLang() === 'ru' ? 'сум' : "so'm"}`;
}

/** Katta summalar uchun qisqa ko'rinish: 1 250 000 -> "1.25 mln" */
export function formatCompact(value: number): string {
  const n = Number(value) || 0;
  const ru = getLang() === 'ru';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 1 : 2).replace(/\.?0+$/, '')} ${ru ? 'млн' : 'mln'}`;
  if (n >= 1_000) return `${Math.round(n / 1_000)} ${ru ? 'тыс.' : 'ming'}`;
  return String(n);
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (x: number) => String(x).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const roundTo = (value: number, step = 1000) => Math.round(value / step) * step;

/** Standart (o'rta) o'lcham: product.price ga teng bo'lgani yoki o'rtadagisi */
export function getDefaultSize(product: Product): ProductSize | null {
  if (!product.sizes || product.sizes.length === 0) return null;
  return (
    product.sizes.find((s) => s.price === product.price) ?? product.sizes[Math.floor((product.sizes.length - 1) / 2)]
  );
}

/**
 * Tanlangan o'lcham narxiga mos eski (chizilgan) — ya'ni ODATIY narx.
 * Backend'dagi regularPriceFor (backend/src/utils/pricing.js) bilan bir xil formula.
 */
export function getOldPriceFor(product: Product, price: number): number | null {
  if (!product.oldPrice || product.oldPrice <= product.price || product.price <= 0) return null;
  if (price === product.price) return product.oldPrice;
  const ratio = product.oldPrice / product.price;
  return roundTo(price * ratio);
}

/** Odatiy narx: aksiyasiz mahsulotda — shu narxning o'zi */
export function getRegularPriceFor(product: Product, price: number): number {
  return getOldPriceFor(product, price) ?? price;
}

/**
 * Kartochka/bottom sheet uchun narxlar: aksiya faqat birinchi buyurtmaga.
 * promo=false bo'lsa — odatiy narx, chizilgan narx va chegirma belgisi ko'rsatilmaydi.
 */
export function displayPrices(product: Product, promoPrice: number, promo: boolean) {
  const regular = getRegularPriceFor(product, promoPrice);
  if (!promo) return { price: regular, oldPrice: null, discount: 0 };
  const oldPrice = getOldPriceFor(product, promoPrice);
  return { price: promoPrice, oldPrice, discount: discountPercent(oldPrice, promoPrice) };
}

export function discountPercent(oldPrice: number | null, price: number): number {
  if (!oldPrice || oldPrice <= price) return 0;
  return Math.round(((oldPrice - price) / oldPrice) * 100);
}

/** "+998901234567" -> "+998 90 123 45 67" */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('998')) {
    return `+998 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 10)} ${digits.slice(10, 12)}`;
  }
  return phone.startsWith('+') ? phone : `+${digits}`;
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 9) return `+998${digits}`;
  return `+${digits}`;
}

export function isValidPhone(raw: string): boolean {
  return /^\+\d{9,15}$/.test(normalizePhone(raw));
}

export function initials(name: string | null | undefined): string {
  if (!name) return 'YP';
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? '').join('') || 'YP';
}

/** Yandex Maps havolasi (pt = uzunlik,kenglik) */
export function mapsUrl(lat: number, lng: number): string {
  return `https://yandex.uz/maps/?pt=${lng},${lat}&z=17&l=map`;
}

export function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
