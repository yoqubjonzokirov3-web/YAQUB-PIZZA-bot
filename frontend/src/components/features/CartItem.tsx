'use client';

import { motion } from 'framer-motion';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { SafeImage } from '@/components/ui/SafeImage';
import { linePrice } from '@/hooks/useCart';
import { useFirstOrderPromo } from '@/hooks/usePromo';
import { useT } from '@/hooks/useT';
import { localizedName } from '@/lib/i18n';
import { fallbackFor } from '@/lib/images';
import { haptic } from '@/lib/telegram';
import { cn, formatPrice } from '@/lib/utils';
import { useCartStore, type CartLine } from '@/store/cartStore';

interface QuantityStepperProps {
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
  min?: number;
  max?: number;
  size?: 'sm' | 'md';
  className?: string;
}

/** `-` / `+` soni o'zgartirgich */
export function QuantityStepper({ value, onDecrement, onIncrement, min = 0, max = 50, size = 'sm', className }: QuantityStepperProps) {
  const btn = size === 'sm' ? 'h-8 w-8' : 'h-11 w-11';
  const { t } = useT();
  return (
    <div className={cn('inline-flex items-center gap-1 rounded-full bg-white/[0.06] p-1 ring-1 ring-white/10', className)}>
      <button
        type="button"
        aria-label={t('qty.dec')}
        disabled={value <= min}
        onClick={(event) => {
          event.stopPropagation();
          haptic.selection();
          onDecrement();
        }}
        className={cn(btn, 'grid place-items-center rounded-full bg-white/[0.08] text-cream transition active:scale-90 disabled:opacity-40')}
      >
        <Minus className="h-4 w-4" strokeWidth={2.6} />
      </button>
      <motion.span
        key={value}
        initial={{ y: -6, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className={cn('min-w-[28px] text-center font-extrabold tabular-nums', size === 'md' && 'min-w-[36px] text-lg')}
      >
        {String(value).padStart(2, '0')}
      </motion.span>
      <button
        type="button"
        aria-label={t('qty.inc')}
        disabled={value >= max}
        onClick={(event) => {
          event.stopPropagation();
          haptic.selection();
          onIncrement();
        }}
        className={cn(btn, 'grid place-items-center rounded-full bg-gold text-brand-900 transition active:scale-90 disabled:opacity-40')}
      >
        <Plus className="h-4 w-4" strokeWidth={2.8} />
      </button>
    </div>
  );
}

/** Savatchadagi bitta pozitsiya (Order Stack elementi) */
export function CartItem({ item }: { item: CartLine }) {
  const increment = useCartStore((s) => s.increment);
  const decrement = useCartStore((s) => s.decrement);
  const remove = useCartStore((s) => s.remove);
  const promo = useFirstOrderPromo();
  const { t, lang } = useT();
  const name = localizedName(item, lang);
  const unitPrice = linePrice(item, promo);
  const crossed = promo && item.regularPrice > unitPrice ? item.regularPrice : null;

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -60, transition: { duration: 0.2 } }}
      className="flex items-center gap-3 rounded-3xl bg-brand-800/80 p-2.5 pr-3 shadow-card ring-1 ring-white/[0.06]"
    >
      <SafeImage
        src={item.image}
        fallback={fallbackFor(item.category)}
        alt={name}
        className="h-[76px] w-[76px] shrink-0 rounded-2xl object-cover"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="line-clamp-2 text-[15px] font-bold leading-snug">{name}</p>
          <button
            type="button"
            aria-label={t('cartItem.remove', { name })}
            onClick={() => {
              haptic.impact('light');
              remove(item.key);
            }}
            className="-mr-1 -mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-hot/10 hover:text-hot-soft"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
        <p className="text-xs text-muted">
          {item.size ? `${item.size} ${t('common.cm')}` : t(`category.${item.category}`)} · {formatPrice(unitPrice)}
          {crossed && <span className="ml-1.5 line-through decoration-hot/70">{formatPrice(crossed)}</span>}
        </p>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <p className="text-[15px] font-extrabold text-gold">{formatPrice(unitPrice * item.quantity)}</p>
          <QuantityStepper value={item.quantity} min={1} onDecrement={() => decrement(item.key)} onIncrement={() => increment(item.key)} />
        </div>
      </div>
    </motion.li>
  );
}
