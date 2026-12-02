'use client';

import { Banknote, CheckCircle2, CreditCard, Star, type LucideIcon } from 'lucide-react';
import { useT } from '@/hooks/useT';
import { PAYMENT_METHODS } from '@/lib/constants';
import { haptic } from '@/lib/telegram';
import type { PaymentMethod } from '@/lib/types';
import { cn } from '@/lib/utils';

const ICONS: Record<PaymentMethod, LucideIcon> = {
  cash: Banknote,
  click_payme: CreditCard,
  stars: Star,
};

interface PaymentMethodsProps {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
}

/**
 * To'lov usullari. Hozircha tashqi to'lov shlyuziga ulanmagan —
 * tanlangan usul `paymentMethod` sifatida buyurtmaga yoziladi.
 * Kelajakda shlyuz ulash uchun: cart sahifasidagi placeOrder() dan keyin
 * paymentMethod ga qarab invoice ochish kifoya.
 */
export function PaymentMethods({ value, onChange }: PaymentMethodsProps) {
  const { t } = useT();
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label={t('pay.label')}>
        {PAYMENT_METHODS.map((method) => {
          const Icon = ICONS[method.id];
          const active = value === method.id;
          return (
            <button
              key={method.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                haptic.selection();
                onChange(method.id);
              }}
              className={cn(
                'relative flex min-h-[84px] flex-col items-start justify-between gap-2 rounded-2xl p-3 text-left transition',
                active ? 'bg-gold/10 ring-2 ring-gold' : 'bg-white/[0.04] ring-1 ring-white/10 hover:bg-white/[0.07]'
              )}
            >
              <span
                className={cn(
                  'grid h-9 w-9 place-items-center rounded-xl transition-colors',
                  active ? 'bg-gold text-brand-900' : 'bg-white/[0.08] text-cream'
                )}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className="pr-5">
                <span className="block text-[13px] font-bold leading-tight">{t(`pay.${method.id}`)}</span>
                <span className="block text-[11px] text-muted">{t(`pay.${method.id}.hint`)}</span>
              </span>
              {active && <CheckCircle2 className="absolute right-2.5 top-2.5 h-5 w-5 text-gold" />}
            </button>
          );
        })}
      </div>
      {value !== 'cash' && (
        <p className="rounded-xl bg-white/[0.04] px-3 py-2 text-xs leading-relaxed text-muted ring-1 ring-white/[0.06]">
          {t('pay.note')}
        </p>
      )}
    </div>
  );
}
