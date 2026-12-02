'use client';

import { motion } from 'framer-motion';
import { Badge } from '@/components/ui/Badge';
import { Rich } from '@/components/ui/Rich';
import { SafeImage } from '@/components/ui/SafeImage';
import { Switch } from '@/components/ui/Switch';
import { useT } from '@/hooks/useT';
import { localizeProduct } from '@/lib/i18n';
import { FALLBACK_IMAGES } from '@/lib/images';
import { haptic } from '@/lib/telegram';
import type { Product } from '@/lib/types';
import { cn } from '@/lib/utils';

interface OrderBumpProps {
  /** null — taklif yo'q (masalan, mijoz 3 tadan ko'p buyurtma bergan) */
  product: Product | null;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/**
 * Order Bump: "Bunga qo'shimcha ravishda muzdek Pepsi 1.5L qo'shasizmi? BEPUL"
 * Bitta yoqib/o'chirish (Switch) tugmasi.
 */
export function OrderBump({ product, checked, onChange }: OrderBumpProps) {
  const { t, lang } = useT();
  if (!product) return null;
  const view = localizeProduct(product, lang);

  return (
    <motion.div
      layout
      role="button"
      tabIndex={0}
      onClick={() => {
        haptic.selection();
        onChange(!checked);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') onChange(!checked);
      }}
      className={cn(
        'relative cursor-pointer overflow-hidden rounded-3xl border-2 border-dashed p-3 transition-colors duration-200',
        checked ? 'border-gold bg-gold/10' : 'border-gold/40 bg-brand-800/70'
      )}
    >
      <div className="flex items-center gap-3">
        <SafeImage
          src={product.image}
          fallback={FALLBACK_IMAGES.drink}
          alt={view.name}
          className="h-16 w-16 shrink-0 rounded-2xl object-cover"
        />
        <div className="min-w-0 flex-1">
          <Badge variant="hot">{t('bump.badge')}</Badge>
          <p className="mt-1.5 text-[13.5px] font-semibold leading-snug">
            <Rich text={t('bump.text', { name: view.name })} />
          </p>
          <p className="mt-1 text-sm font-extrabold text-gold">{t('bump.free')}</p>
        </div>
        <Switch checked={checked} onChange={onChange} label={t('bump.toggle', { name: view.name })} />
      </div>
    </motion.div>
  );
}
