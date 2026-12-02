'use client';

import { motion } from 'framer-motion';
import { Bike, CheckCircle2, ClipboardCheck, Flame, XCircle, type LucideIcon } from 'lucide-react';
import { useT } from '@/hooks/useT';
import { ORDER_STEPS } from '@/lib/constants';
import type { Order, OrderStatus } from '@/lib/types';
import { cn, formatTime } from '@/lib/utils';

const STEP_ICONS: Record<Exclude<OrderStatus, 'cancelled'>, LucideIcon> = {
  accepted: ClipboardCheck,
  cooking: Flame,
  delivering: Bike,
  delivered: CheckCircle2,
};

/** Buyurtma holati: Qabul qilindi → Pishmoqda → Kuryerda → Yetkazildi */
export function OrderTracker({ order }: { order: Order }) {
  const { t } = useT();

  if (order.status === 'cancelled') {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-hot/10 p-3 ring-1 ring-hot/30">
        <XCircle className="h-6 w-6 shrink-0 text-hot-soft" />
        <div>
          <p className="text-sm font-bold text-hot-soft">{t('tracker.cancelled')}</p>
          <p className="text-xs text-muted">{t('tracker.cancelledHint')}</p>
        </div>
      </div>
    );
  }

  const currentIndex = Math.max(ORDER_STEPS.indexOf(order.status), 0);
  const timeOf = (status: OrderStatus) => {
    const entry = [...(order.statusHistory ?? [])].reverse().find((h) => h.status === status);
    if (entry) return formatTime(entry.at);
    if (status === 'accepted') return formatTime(order.createdAt);
    return '';
  };

  return (
    <div className="relative" aria-label={t('tracker.label', { status: t(`status.${order.status}`) })}>
      <div className="absolute left-[12.5%] right-[12.5%] top-5 h-1 rounded-full bg-white/10" />
      <motion.div
        className="absolute left-[12.5%] top-5 h-1 rounded-full bg-gold-gradient"
        initial={{ width: 0 }}
        animate={{ width: `${(currentIndex / (ORDER_STEPS.length - 1)) * 75}%` }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      />
      <ol className="relative flex">
        {ORDER_STEPS.map((status, index) => {
          const Icon = STEP_ICONS[status as Exclude<OrderStatus, 'cancelled'>];
          const done = index <= currentIndex;
          const isCurrent = index === currentIndex && status !== 'delivered';
          const time = done ? timeOf(status) : '';
          return (
            <li key={status} className="flex w-1/4 flex-col items-center gap-1.5 text-center">
              <span
                className={cn(
                  'relative grid h-10 w-10 place-items-center rounded-full ring-4 ring-brand-800 transition-colors',
                  done ? 'bg-gold-gradient text-brand-900' : 'bg-brand-700 text-muted'
                )}
              >
                {isCurrent && <span className="absolute inset-0 animate-pulse-ring rounded-full bg-gold/60" />}
                <Icon className="relative h-5 w-5" strokeWidth={2.3} />
              </span>
              <span className={cn('px-0.5 text-[11px] font-bold leading-tight', done ? 'text-cream' : 'text-muted')}>{t(`status.${status}`)}</span>
              {time && <span className="text-[10px] font-medium text-muted">{time}</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
