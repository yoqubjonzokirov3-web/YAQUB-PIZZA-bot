import { getLang } from '@/store/langStore';
import { translate } from './i18n';
import { getWebApp } from './telegram';
import type {
  AdminStats,
  AppUser,
  CreateOrderPayload,
  LibraryImage,
  Order,
  OrderStatus,
  Product,
  SavedAddress,
  Story,
  LatLng,
} from './types';

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, '');
const DEV_USER_ID = process.env.NEXT_PUBLIC_DEV_USER_ID || '';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/** Har bir so'rovga Telegram initData header qo'shiladi (backend HMAC bilan tekshiradi) */
function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  const webApp = getWebApp();
  if (webApp?.initData) headers['x-telegram-init-data'] = webApp.initData;
  else if (DEV_USER_ID) headers['x-dev-user-id'] = DEV_USER_ID;
  return headers;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

async function request<T>(path: string, { method = 'GET', body, signal }: RequestOptions = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
      cache: 'no-store',
    });
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') throw err;
    throw new ApiError(translate(getLang(), 'api.offline'), 0);
  }

  const data = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) throw new ApiError(data?.error || translate(getLang(), 'api.error', { status: response.status }), response.status);
  return data as T;
}

/* ---------- Oddiy kesh (sahifalar orasida qayta yuklamaslik uchun) ---------- */
const cache = new Map<string, { at: number; promise: Promise<unknown> }>();
const CACHE_TTL = 60_000;

function cached<T>(key: string, fetcher: () => Promise<T>, ttl = CACHE_TTL): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.promise as Promise<T>;
  const promise = fetcher().catch((err) => {
    cache.delete(key);
    throw err;
  });
  cache.set(key, { at: Date.now(), promise });
  return promise;
}

export function invalidateCache(prefix = '') {
  [...cache.keys()].forEach((key) => {
    if (key.startsWith(prefix)) cache.delete(key);
  });
}

export interface ProductPayload extends Partial<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>> {}
export interface StoryPayload extends Partial<Omit<Story, 'id'>> {}

export const api = {
  /* ---------- Foydalanuvchi ---------- */
  getMe: () => request<{ user: AppUser }>('/me'),
  updateMe: (patch: {
    fullName?: string;
    phone?: string | null;
    address?: string | null;
    location?: LatLng | null;
    addresses?: SavedAddress[];
    language?: 'uz' | 'ru';
  }) => request<{ user: AppUser }>('/me', { method: 'PATCH', body: patch }),
  completeOnboarding: () => request<{ user: AppUser }>('/me/onboarding', { method: 'POST' }),

  /* ---------- Katalog ---------- */
  getProducts: () => cached('products', () => request<{ products: Product[] }>('/products')),
  getPopular: () => cached('popular', () => request<{ products: Product[] }>('/products/popular')),
  getOrderBump: () => cached('order-bump', () => request<{ product: Product | null }>('/products/order-bump')),
  getProduct: (id: number) => request<{ product: Product }>(`/products/${id}`),
  getStories: () => cached('stories', () => request<{ stories: Story[] }>('/stories')),

  /* ---------- Buyurtmalar ---------- */
  createOrder: (payload: CreateOrderPayload) => request<{ order: Order }>('/orders', { method: 'POST', body: payload }),
  getMyOrders: () => request<{ orders: Order[] }>('/orders/my'),
  getOrder: (id: number) => request<{ order: Order }>(`/orders/${id}`),

  /* ---------- Admin ---------- */
  admin: {
    getStats: () => request<{ stats: AdminStats }>('/admin/stats'),
    getImages: () => cached('admin-images', () => request<{ images: LibraryImage[] }>('/admin/images'), 10 * 60_000),

    getProducts: () => request<{ products: Product[] }>('/admin/products'),
    createProduct: (data: ProductPayload) => request<{ product: Product }>('/admin/products', { method: 'POST', body: data }),
    updateProduct: (id: number, data: ProductPayload) =>
      request<{ product: Product }>(`/admin/products/${id}`, { method: 'PUT', body: data }),
    deleteProduct: (id: number) => request<{ ok: true }>(`/admin/products/${id}`, { method: 'DELETE' }),

    getStories: () => request<{ stories: Story[] }>('/admin/stories'),
    createStory: (data: StoryPayload) => request<{ story: Story }>('/admin/stories', { method: 'POST', body: data }),
    updateStory: (id: number, data: StoryPayload) =>
      request<{ story: Story }>(`/admin/stories/${id}`, { method: 'PUT', body: data }),
    deleteStory: (id: number) => request<{ ok: true }>(`/admin/stories/${id}`, { method: 'DELETE' }),

    getOrders: (status?: OrderStatus | 'active' | '') =>
      request<{ orders: Order[]; total: number }>(`/admin/orders${status ? `?status=${status}` : ''}`),
    updateOrderStatus: (id: number, status: OrderStatus) =>
      request<{ order: Order }>(`/admin/orders/${id}/status`, { method: 'PATCH', body: { status } }),
  },
};
