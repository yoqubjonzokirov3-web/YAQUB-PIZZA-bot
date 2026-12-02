'use client';

import type { MouseEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, Star } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { SafeImage } from '@/components/ui/SafeImage';
import { toast } from '@/components/ui/Toast';
import { useFirstOrderPromo } from '@/hooks/usePromo';
import { useT } from '@/hooks/useT';
import { localizeProduct, type TKey } from '@/lib/i18n';
import { fallbackFor } from '@/lib/images';
import { haptic } from '@/lib/telegram';
import type { Product } from '@/lib/types';
import { cn, displayPrices, formatNumber, formatPrice, getDefaultSize } from '@/lib/utils';
import { useCartStore } from '@/store/cartStore';

interface ProductCardProps {
  product: Product;
  onOpen: (product: Product) => void;
  className?: string;
}

const MAX_QTY = 50;

function subtitleFor(product: Product, t: (key: TKey) => string): string {
  const tags = product.tags.filter((tag) => tag !== 'bestseller').map((tag) => t(`tag.${tag}`));
  if (tags.length) return tags.join(' · ');
  const category = t(`category.${product.category}`);
  return product.weight ? `${category} · ${product.weight}` : category;
}

/**
 * Katalog kartochkasi: rasm, nom, narx va tezkor ➕.
 * Mahsulot savatchada bo'lsa ➕ o'rnida "− 1 +" hisoblagich chiqadi.
 * Chizilgan eski narx va chegirma belgisi faqat birinchi buyurtma aksiyasida ko'rsatiladi.
 */
export function ProductCard({ product, onOpen, className }: ProductCardProps) {
  const addItem = useCartStore((s) => s.addItem);
  const decrementProduct = useCartStore((s) => s.decrementProduct);
  // Shu mahsulotning savatchadagi umumiy soni (barcha o'lchamlar)
  const quantity = useCartStore((s) => s.items.reduce((sum, item) => (item.productId === product.id ? sum + item.quantity : sum), 0));
  const promo = useFirstOrderPromo();
  const { t, lang } = useT();
  const view = localizeProduct(product, lang);

  const defaultSize = getDefaultSize(product);
  const sizeValue = defaultSize?.size ?? null;
  const { price, oldPrice, discount } = displayPrices(product, defaultSize?.price ?? product.price, promo);

  const handleAdd = (event: MouseEvent) => {
    event.stopPropagation();
    if (quantity >= MAX_QTY) return;
    addItem(product, sizeValue);
    haptic.impact(quantity === 0 ? 'medium' : 'light');
    if (quantity === 0) {
      const name = `${view.name}${defaultSize ? ` (${defaultSize.size} ${t('common.cm')})` : ''}`;
      toast.success(t('product.added', { name }));
    }
  };

  const handleRemove = (event: MouseEvent) => {
    event.stopPropagation();
    decrementProduct(product.id, sizeValue);
    haptic.impact('light');
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileTap={{ scale: 0.97 }}
      onClick={() => {
        haptic.selection();
        onOpen(product);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onOpen(product);
      }}
      tabIndex={0}
      role="button"
      aria-label={`${view.name}, ${formatPrice(price)}`}
      className={cn(
        'group relative flex cursor-pointer flex-col overflow-hidden rounded-[26px] bg-brand-800/80 p-2 shadow-card ring-1 ring-white/[0.06]',
        className
      )}
    >
      <div className="relative aspect-square overflow-hidden rounded-[20px] bg-brand-700">
        <SafeImage
          src={product.image}
          fallback={fallbackFor(product.category)}
          alt={view.name}
          shimmer
          className="h-full w-full object-cover transition-[opacity,transform] duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/40 to-transparent" />
        {discount > 0 && (
          <Badge variant="hot" className="absolute left-2 top-2 shadow">
            -{discount}%
          </Badge>
        )}
        {product.tags.includes('bestseller') && (
          <Badge variant="gold" className="absolute right-2 top-2 shadow">
            {t('product.hit')}
          </Badge>
        )}
      </div>

      <div className="flex flex-1 flex-col px-1.5 pb-1 pt-2.5">
        <div className="flex items-center gap-1 text-[11px] font-semibold text-muted">
          <Star className="h-3 w-3 fill-gold text-gold" />
          <span className="text-cream/90">{product.rating.toFixed(1)}</span>
          {defaultSize && (
            <span>
              · {defaultSize.size} {t('common.cm')}
            </span>
          )}
        </div>
        <h3 className="mt-0.5 line-clamp-1 text-[15px] font-extrabold leading-snug">{view.name}</h3>
        <p className="line-clamp-1 text-[11px] text-muted">{subtitleFor(view, t)}</p>

        <div className="relative mt-auto flex min-h-[44px] items-end pt-2">
          <AnimatePresence initial={false} mode="popLayout">
            {quantity > 0 ? (
              <motion.div
                key="stepper"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.15 }}
                onClick={(event) => event.stopPropagation()}
                className="flex h-9 w-full items-center justify-between gap-1 rounded-full bg-gold/15 p-0.5 ring-1 ring-gold/40"
              >
                <button
                  type="button"
                  onClick={handleRemove}
                  aria-label={t('product.dec', { name: view.name })}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/[0.1] text-cream transition active:scale-90"
                >
                  <Minus className="h-4 w-4" strokeWidth={3} />
                </button>
                <div className="min-w-0 text-center leading-none">
                  <motion.p
                    key={quantity}
                    initial={{ y: -5, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="text-[15px] font-extrabold tabular-nums text-gold"
                  >
                    {quantity}
                  </motion.p>
                  <p className="mt-0.5 truncate text-[10px] font-semibold tabular-nums text-muted">{formatNumber(price * quantity)}</p>
                </div>
                <button
                  type="button"
                  onClick={handleAdd}
                  disabled={quantity >= MAX_QTY}
                  aria-label={t('product.inc', { name: view.name })}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold-gradient text-brand-900 shadow-glow transition active:scale-90 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" strokeWidth={3} />
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="price"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="flex w-full items-end justify-between gap-1"
              >
                <div className="min-w-0 leading-tight">
                  {oldPrice && <p className="text-[11px] font-medium text-muted line-through decoration-hot/70">{formatPrice(oldPrice)}</p>}
                  <p className={cn('truncate text-[14.5px] font-extrabold', oldPrice ? 'text-hot' : 'text-cream')}>{formatPrice(price)}</p>
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.8 }}
                  onClick={handleAdd}
                  aria-label={t('product.add', { name: view.name })}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold-gradient text-brand-900 shadow-glow"
                >
                  <Plus className="h-5 w-5" strokeWidth={3} />
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col rounded-[26px] bg-brand-800/60 p-2 ring-1 ring-white/[0.04]">
      <div className="skeleton aspect-square rounded-[20px]" />
      <div className="space-y-2 px-1.5 pb-1 pt-3">
        <div className="skeleton h-2.5 w-12 rounded-full" />
        <div className="skeleton h-3.5 w-3/4 rounded-full" />
        <div className="flex items-end justify-between pt-2">
          <div className="skeleton h-4 w-20 rounded-full" />
          <div className="skeleton h-9 w-9 rounded-full" />
        </div>
      </div>
    </div>
  );
}
