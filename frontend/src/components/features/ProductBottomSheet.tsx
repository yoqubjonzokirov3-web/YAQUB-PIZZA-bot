'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Flame, Rocket, Sparkles, Star, X } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SafeImage } from '@/components/ui/SafeImage';
import { toast } from '@/components/ui/Toast';
import { useFirstOrderPromo } from '@/hooks/usePromo';
import { useT } from '@/hooks/useT';
import { localizeProduct } from '@/lib/i18n';
import { fallbackFor } from '@/lib/images';
import { haptic } from '@/lib/telegram';
import type { Product } from '@/lib/types';
import { cn, displayPrices, formatPrice, getDefaultSize } from '@/lib/utils';
import { useCartStore } from '@/store/cartStore';
import { QuantityStepper } from './CartItem';

interface ProductBottomSheetProps {
  product: Product | null;
  open: boolean;
  onClose: () => void;
}

/**
 * Mahsulot tafsilotlari: katta rasm, o'lcham (25/30/35 sm — narx dinamik),
 * tarkibi, afzalliklari, kafolat nishonlari va sticky CTA tugma.
 */
export function ProductBottomSheet({ product, open, onClose }: ProductBottomSheetProps) {
  const addItem = useCartStore((s) => s.addItem);
  const promo = useFirstOrderPromo();
  const { t, lang } = useT();
  // Yopilish animatsiyasi davomida kontent yo'qolmasligi uchun oxirgi mahsulotni saqlaymiz
  const [current, setCurrent] = useState<Product | null>(product);
  const [size, setSize] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product) {
      setCurrent(product);
      setSize(getDefaultSize(product)?.size ?? null);
      setQuantity(1);
    }
  }, [product]);

  if (!current) return <BottomSheet open={false} onClose={onClose}>{null}</BottomSheet>;

  const sizes = current.sizes ?? [];
  const sizePrice = (size !== null && sizes.find((s) => s.size === size)?.price) || current.price;
  const { price: unitPrice, oldPrice: oldUnitPrice, discount } = displayPrices(current, sizePrice, promo);
  const total = unitPrice * quantity;
  const sizeLabelPrice = (promoPrice: number) => displayPrices(current, promoPrice, promo).price;
  const view = localizeProduct(current, lang);
  const cm = t('common.cm');

  const handleAdd = () => {
    addItem(current, size, quantity);
    haptic.notification('success');
    toast.success(t('product.addedQty', { name: `${view.name}${size ? ` (${size} ${cm})` : ''}`, qty: quantity }));
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      bare
      footer={
        <Button size="xl" fullWidth onClick={handleAdd} className="px-4 text-[15px] tracking-tight">
          {t('product.addToCart', { price: formatPrice(total) })}
        </Button>
      }
    >
      {/* Katta rasm */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-brand-700">
        <SafeImage
          src={current.image}
          fallback={fallbackFor(current.category)}
          alt={view.name}
          loading="eager"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-900 via-brand-900/10 to-black/30" />
        <button
          type="button"
          onClick={onClose}
          aria-label={t('common.close')}
          className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-black/40 text-white backdrop-blur-md ring-1 ring-white/20"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="absolute left-4 top-4 flex gap-1.5">
          {discount > 0 && (
            <Badge variant="hot" size="md">
              -{discount}%
            </Badge>
          )}
          {current.tags.includes('bestseller') && (
            <Badge variant="gold" size="md">
              {t('product.hit')}
            </Badge>
          )}
        </div>
      </div>

      <div className="relative -mt-8 space-y-5 px-5 pb-4">
        {/* Nomi va narx */}
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-muted">
            <span className="flex items-center gap-1 text-cream">
              <Star className="h-3.5 w-3.5 fill-gold text-gold" /> {current.rating.toFixed(1)}
            </span>
            <span>·</span>
            <span>{t(`category.${current.category}`)}</span>
            {view.weight && (
              <>
                <span>·</span>
                <span>{view.weight}</span>
              </>
            )}
          </div>
          <h2 className="mt-1 text-[26px] font-extrabold leading-tight">{view.name}</h2>
          <div className="mt-2 flex items-baseline gap-2.5">
            <motion.span
              key={unitPrice}
              initial={{ scale: 0.9, opacity: 0.4 }}
              animate={{ scale: 1, opacity: 1 }}
              className={cn('text-[26px] font-extrabold', oldUnitPrice ? 'text-hot' : 'text-gold')}
            >
              {formatPrice(unitPrice)}
            </motion.span>
            {oldUnitPrice && <span className="text-base font-semibold text-muted line-through decoration-hot/70">{formatPrice(oldUnitPrice)}</span>}
          </div>
          {oldUnitPrice && <p className="mt-1 text-xs font-semibold text-gold/90">{t('product.promoNote')}</p>}
          {view.description && <p className="mt-3 text-[14px] leading-relaxed text-cream/80">{view.description}</p>}
        </div>

        {/* O'lcham */}
        {sizes.length > 0 && (
          <div>
            <p className="mb-2 text-[13px] font-bold uppercase tracking-wider text-muted">{t('product.chooseSize')}</p>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t('product.sizeLabel')}>
              {sizes.map((s, index) => {
                const active = s.size === size;
                const scale = 0.62 + (index / Math.max(sizes.length - 1, 1)) * 0.38;
                return (
                  <button
                    key={s.size}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      haptic.selection();
                      setSize(s.size);
                    }}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-2xl px-2 py-3 ring-1 transition',
                      active ? 'bg-gold/15 ring-2 ring-gold' : 'bg-white/[0.04] ring-white/10 hover:bg-white/[0.07]'
                    )}
                  >
                    <span className="grid h-9 w-9 place-items-center">
                      {/* Tanlangan o'lcham — oltin doira ichida galochka; qolganlari — o'lchamga mos bo'sh doira */}
                      <span
                        className={cn(
                          'grid place-items-center rounded-full border-[3px] transition-colors',
                          active ? 'border-gold bg-gold text-brand-900 shadow-glow' : 'border-muted/60 bg-white/5'
                        )}
                        style={{ width: `${scale * 36}px`, height: `${scale * 36}px` }}
                      >
                        {active && (
                          <motion.span initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 22 }}>
                            <Check style={{ width: `${Math.max(scale * 20, 12)}px`, height: `${Math.max(scale * 20, 12)}px` }} strokeWidth={3.5} />
                          </motion.span>
                        )}
                      </span>
                    </span>
                    <span className={cn('text-[15px] font-extrabold', active ? 'text-gold' : 'text-cream')}>
                      {s.size} {cm}
                    </span>
                    <span className="text-[11px] font-semibold text-muted">{formatPrice(sizeLabelPrice(s.price))}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Soni */}
        <div className="flex items-center justify-between rounded-2xl bg-white/[0.04] p-3 pl-4 ring-1 ring-white/10">
          <div>
            <p className="font-bold">{t('product.qty')}</p>
            <p className="text-xs text-muted">{t('product.total', { price: formatPrice(total) })}</p>
          </div>
          <QuantityStepper
            value={quantity}
            min={1}
            size="md"
            onDecrement={() => setQuantity((q) => Math.max(1, q - 1))}
            onIncrement={() => setQuantity((q) => Math.min(50, q + 1))}
          />
        </div>

        {/* Tarkibi */}
        {view.ingredients.length > 0 && (
          <div>
            <p className="mb-2 text-[13px] font-bold uppercase tracking-wider text-muted">{t('product.ingredients')}</p>
            <ul className="grid grid-cols-1 gap-1.5">
              {view.ingredients.map((ingredient) => (
                <li key={ingredient} className="flex items-center gap-2.5 text-[14px]">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-gold/15 text-gold">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {ingredient}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Afzalliklari */}
        {view.benefits.length > 0 && (
          <div>
            <p className="mb-2 text-[13px] font-bold uppercase tracking-wider text-muted">{t('product.benefits')}</p>
            <ul className="space-y-1.5">
              {view.benefits.map((benefit) => (
                <li key={benefit} className="flex items-center gap-2.5 text-[14px]">
                  <Sparkles className="h-4 w-4 shrink-0 text-gold" />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Xavfni yopish bloki */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-500/10 p-3 ring-1 ring-emerald-400/25">
            <Rocket className="h-5 w-5 shrink-0 text-emerald-300" />
            <p className="text-[12.5px] font-bold leading-tight text-emerald-100">{t('product.freeDelivery')}</p>
          </div>
          <div className="flex items-center gap-2.5 rounded-2xl bg-hot/10 p-3 ring-1 ring-hot/25">
            <Flame className="h-5 w-5 shrink-0 text-hot-soft" />
            <p className="text-[12.5px] font-bold leading-tight text-orange-100">{t('product.hotGuarantee')}</p>
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
