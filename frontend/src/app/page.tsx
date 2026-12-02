'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ChevronRight, Clock, ShieldCheck, Truck } from 'lucide-react';
import { HeroBanner } from '@/components/features/HeroBanner';
import { OnboardingSlider } from '@/components/features/OnboardingSlider';
import { ProductBottomSheet } from '@/components/features/ProductBottomSheet';
import { ProductCard, ProductCardSkeleton } from '@/components/features/ProductCard';
import { StoriesBar } from '@/components/features/StoriesBar';
import { Header } from '@/components/layout/Header';
import { PageShell } from '@/components/layout/PageShell';
import { Splash } from '@/components/layout/Splash';
import { Button } from '@/components/ui/Button';
import { SafeImage } from '@/components/ui/SafeImage';
import { useFirstOrderPromo } from '@/hooks/usePromo';
import { useT } from '@/hooks/useT';
import { useTelegram } from '@/hooks/useTelegram';
import { api } from '@/lib/api';
import { BRAND } from '@/lib/constants';
import { localizeProduct, type TKey } from '@/lib/i18n';
import { FALLBACK_IMAGES } from '@/lib/images';
import { haptic } from '@/lib/telegram';
import type { Product, Story } from '@/lib/types';
import { displayPrices, formatPrice } from '@/lib/utils';

const QUICK_CATEGORIES: { filter: string; emoji: string; label: TKey }[] = [
  { filter: 'all', emoji: '🍕', label: 'home.qc.pizza' },
  { filter: 'combo', emoji: '🎁', label: 'home.qc.combo' },
  { filter: 'snack', emoji: '🍟', label: 'home.qc.snack' },
  { filter: 'drink', emoji: '🥤', label: 'home.qc.drink' },
];

const TRUST_ITEMS: { icon: typeof Clock; label: TKey }[] = [
  { icon: Clock, label: 'common.minutes' },
  { icon: Truck, label: 'home.trust.free' },
  { icon: ShieldCheck, label: 'home.trust.hot' },
];

export default function HomePage() {
  const router = useRouter();
  const { t, lang } = useT();
  const { isReady, isOnboarded, completeOnboarding } = useTelegram();
  const promo = useFirstOrderPromo();

  const [stories, setStories] = useState<Story[]>([]);
  const [storiesLoading, setStoriesLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Product | null>(null);

  const loadProducts = () => {
    setProductsLoading(true);
    setError('');
    api
      .getProducts()
      .then(({ products: list }) => setProducts(list))
      .catch((err: Error) => setError(err.message))
      .finally(() => setProductsLoading(false));
  };

  useEffect(() => {
    api
      .getStories()
      .then(({ stories: list }) => setStories(list))
      .catch(() => setStories([]))
      .finally(() => setStoriesLoading(false));
    loadProducts();
  }, []);

  // TOP-4 pitsa: avval "Mashhur" belgilanganlar, keyin reyting bo'yicha
  const popular = useMemo(() => {
    const pizzas = products.filter((p) => p.category === 'pizza');
    const top = pizzas.filter((p) => p.isPopular);
    const rest = pizzas.filter((p) => !p.isPopular).sort((a, b) => b.rating - a.rating);
    return [...top, ...rest].slice(0, 4);
  }, [products]);

  const special = useMemo(() => products.find((p) => p.category === 'combo') ?? null, [products]);
  const specialView = special ? localizeProduct(special, lang) : null;

  if (!isReady) return <Splash />;
  if (!isOnboarded) return <OnboardingSlider onFinish={() => void completeOnboarding()} />;

  return (
    <PageShell>
      <Header />
      <StoriesBar stories={stories} loading={storiesLoading} />
      <HeroBanner />

      {/* Ishonch qatori */}
      <div className="mt-3 grid grid-cols-3 gap-2 px-4">
        {TRUST_ITEMS.map(({ icon: Icon, label }) => (
          <div key={label} className="flex items-center justify-center gap-1.5 rounded-2xl bg-white/[0.04] py-2.5 text-[11.5px] font-semibold text-cream/90 ring-1 ring-white/[0.06]">
            <Icon className="h-4 w-4 text-gold" />
            {t(label, { min: BRAND.deliveryMinutes })}
          </div>
        ))}
      </div>

      {/* Kategoriyalar */}
      <section className="mt-6 px-4">
        <h2 className="section-title mb-3">{t('home.categories')}</h2>
        <div className="grid grid-cols-4 gap-2.5">
          {QUICK_CATEGORIES.map((c) => (
            <Link
              key={c.filter}
              href={c.filter === 'all' ? '/catalog' : `/catalog?filter=${c.filter}`}
              onClick={() => haptic.selection()}
              className="flex flex-col items-center gap-1.5 rounded-2xl bg-brand-800/80 py-3 ring-1 ring-white/[0.06] transition active:scale-95"
            >
              <span className="text-[28px] leading-none">{c.emoji}</span>
              <span className="text-[11.5px] font-semibold">{t(c.label)}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Mashhur pitsalar */}
      <section className="mt-6 px-4">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="section-title">{t('home.popular')}</h2>
          <Link href="/catalog" className="flex items-center gap-0.5 text-sm font-semibold text-gold">
            {t('home.all')} <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {error ? (
          <div className="rounded-3xl bg-brand-800/70 p-5 text-center ring-1 ring-white/[0.06]">
            <p className="text-sm text-muted">{error}</p>
            <Button variant="secondary" size="sm" className="mt-3" onClick={loadProducts}>
              {t('common.retry')}
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {productsLoading
              ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : popular.map((product) => <ProductCard key={product.id} product={product} onOpen={setSelected} />)}
          </div>
        )}
      </section>

      {/* Siz uchun maxsus (kombo) */}
      {special && specialView && (
        <section className="mt-6 px-4">
          <h2 className="section-title mb-3">{t('home.special')}</h2>
          <button
            type="button"
            onClick={() => {
              haptic.selection();
              setSelected(special);
            }}
            className="flex w-full items-center gap-3 rounded-3xl bg-gradient-to-r from-brand-700 to-brand-800 p-2.5 pr-4 text-left shadow-card ring-1 ring-gold/20"
          >
            <SafeImage src={special.image} fallback={FALLBACK_IMAGES.pizza} alt={specialView.name} className="h-20 w-20 shrink-0 rounded-2xl object-cover" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gold">{t('home.comboOffer')}</p>
              <p className="truncate text-[15px] font-extrabold">{specialView.name}</p>
              <p className="line-clamp-1 text-xs text-muted">{specialView.description}</p>
              <p className="mt-0.5 text-sm font-extrabold text-hot">{formatPrice(displayPrices(special, special.price, promo).price)}</p>
            </div>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold-gradient text-brand-900 shadow-glow">
              <ArrowRight className="h-5 w-5" />
            </span>
          </button>
        </section>
      )}

      <div className="mt-6 px-4">
        <Button variant="outline" fullWidth size="lg" onClick={() => router.push('/catalog')}>
          {t('home.fullMenu')}
        </Button>
      </div>

      <ProductBottomSheet product={selected} open={!!selected} onClose={() => setSelected(null)} />
    </PageShell>
  );
}
