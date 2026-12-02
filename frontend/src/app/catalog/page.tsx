'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Search, ShoppingCart, X } from 'lucide-react';
import { ProductBottomSheet } from '@/components/features/ProductBottomSheet';
import { ProductCard, ProductCardSkeleton } from '@/components/features/ProductCard';
import { PageHeader } from '@/components/layout/Header';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { useCart } from '@/hooks/useCart';
import { useBackButton, useTelegram } from '@/hooks/useTelegram';
import { useT } from '@/hooks/useT';
import { api } from '@/lib/api';
import { BRAND, CATALOG_FILTERS, type CatalogFilterId } from '@/lib/constants';
import { haptic } from '@/lib/telegram';
import type { Product } from '@/lib/types';
import { cn, formatPrice } from '@/lib/utils';

export default function CatalogPage() {
  const router = useRouter();
  useBackButton(() => router.push('/'));

  const { t } = useT();
  const { count, subtotal } = useCart();
  // Narxlar foydalanuvchiga bog'liq (aksiya faqat birinchi buyurtmaga) — profil yuklanguncha skeleton
  const { isReady } = useTelegram();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<CatalogFilterId>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Product | null>(null);
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const load = () => {
    setLoading(true);
    setError('');
    api
      .getProducts()
      .then(({ products: list }) => setProducts(list))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    // ?filter=combo kabi havolalarni qo'llab-quvvatlash (story CTA, bosh sahifa kategoriyalari)
    const param = new URLSearchParams(window.location.search).get('filter');
    if (param && CATALOG_FILTERS.some((f) => f.id === param)) setFilter(param as CatalogFilterId);
    load();
  }, []);

  useEffect(() => {
    chipRefs.current[filter]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [filter]);

  const selectFilter = (id: CatalogFilterId) => {
    haptic.selection();
    setFilter(id);
    try {
      const url = id === 'all' ? '/catalog' : `/catalog?filter=${id}`;
      window.history.replaceState(window.history.state, '', url);
    } catch {
      /* noop */
    }
  };

  const counts = useMemo(
    () => Object.fromEntries(CATALOG_FILTERS.map((f) => [f.id, products.filter(f.match).length])) as Record<CatalogFilterId, number>,
    [products]
  );

  const visibleFilters = useMemo(
    () => (products.length ? CATALOG_FILTERS.filter((f) => f.id === 'all' || counts[f.id] > 0) : CATALOG_FILTERS),
    [products.length, counts]
  );

  const filtered = useMemo(() => {
    const active = CATALOG_FILTERS.find((f) => f.id === filter) ?? CATALOG_FILTERS[0];
    const q = query.trim().toLowerCase();
    // Qidiruv ikkala tilda ham ishlaydi
    const haystack = (p: Product) => {
      const ru = p.translations?.ru;
      return [p.name, p.description, ...p.ingredients, ru?.name, ru?.description, ...(ru?.ingredients ?? [])]
        .filter(Boolean)
        .join('\n')
        .toLowerCase();
    };
    return products.filter((p) => active.match(p) && (!q || haystack(p).includes(q)));
  }, [products, filter, query]);

  return (
    <PageShell>
      <PageHeader title={t('catalog.title')} subtitle={t('catalog.subtitle', { min: BRAND.deliveryMinutes })} backHref="/" />

      <div className="px-4">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('catalog.search')}
          icon={<Search className="h-[18px] w-[18px]" />}
          rightSlot={
            query ? (
              <button type="button" onClick={() => setQuery('')} aria-label={t('catalog.clear')} className="grid h-8 w-8 place-items-center rounded-full text-muted">
                <X className="h-4 w-4" />
              </button>
            ) : undefined
          }
          enterKeyHint="search"
        />
      </div>

      {/* Gorizontal filtr teglari */}
      <div className="glass sticky top-0 z-20 mt-3 border-b border-white/[0.04] py-2.5">
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4" role="tablist" aria-label={t('catalog.filters')}>
          {visibleFilters.map((f) => {
            const active = f.id === filter;
            return (
              <button
                key={f.id}
                ref={(el) => {
                  chipRefs.current[f.id] = el;
                }}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectFilter(f.id)}
                className={cn(
                  'chip relative',
                  active ? 'text-brand-900' : 'bg-white/[0.06] text-cream ring-1 ring-white/10 hover:bg-white/[0.1]'
                )}
              >
                {active && (
                  <motion.span layoutId="catalog-chip" className="absolute inset-0 rounded-full bg-gold-gradient shadow-glow" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />
                )}
                <span className="relative">{f.emoji}</span>
                <span className="relative">{t(`filter.${f.id}`)}</span>
                {products.length > 0 && <span className={cn('relative text-xs', active ? 'text-brand-900/70' : 'text-muted')}>{counts[f.id]}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-4 pt-4">
        {error ? (
          <EmptyState
            emoji="😕"
            title={t('catalog.error')}
            text={error}
            action={
              <Button fullWidth onClick={load}>
                {t('common.retry')}
              </Button>
            }
          />
        ) : loading || !isReady ? (
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState emoji="🔍" title={t('catalog.empty')} text={t('catalog.emptyText')} />
        ) : (
          <motion.div layout className="grid grid-cols-2 gap-3">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} onOpen={setSelected} />
            ))}
          </motion.div>
        )}
      </div>

      {/* Mini savatcha paneli */}
      <AnimatePresence>
        {count > 0 && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+92px)] z-30 mx-auto max-w-md px-4"
          >
            <button
              type="button"
              onClick={() => {
                haptic.impact('medium');
                router.push('/cart');
              }}
              className="flex w-full items-center gap-3 rounded-2xl bg-gold-gradient px-4 py-3 text-brand-900 shadow-glow"
            >
              <span className="relative">
                <ShoppingCart className="h-6 w-6" />
                <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-brand-900 px-1 text-[10px] font-extrabold text-gold">
                  {count}
                </span>
              </span>
              <span className="flex-1 text-left text-[15px] font-extrabold">{formatPrice(subtotal)}</span>
              <span className="flex items-center gap-1 text-sm font-bold">
                {t('nav.cart')} <ArrowRight className="h-4 w-4" />
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      {count > 0 && <div className="h-20" aria-hidden />}

      <ProductBottomSheet product={selected} open={!!selected} onClose={() => setSelected(null)} />
    </PageShell>
  );
}
