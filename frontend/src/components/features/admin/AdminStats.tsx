'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, Banknote, ReceiptText, RefreshCw, ShoppingBag, TrendingUp, Users, type LucideIcon } from 'lucide-react';
import { SafeImage } from '@/components/ui/SafeImage';
import { useT } from '@/hooks/useT';
import { api } from '@/lib/api';
import { localizedName } from '@/lib/i18n';
import type { AdminStats as Stats, OrderStatus } from '@/lib/types';
import { cn, formatCompact, formatNumber, formatPrice } from '@/lib/utils';

interface StatTileProps {
  icon: LucideIcon;
  label: string;
  value: string;
  suffix?: string;
  hint?: string;
  accent?: boolean;
}

function StatTile({ icon: Icon, label, value, suffix, hint, accent = false }: StatTileProps) {
  return (
    <div className={cn('flex flex-col rounded-3xl p-3.5 ring-1', accent ? 'bg-gold/10 ring-gold/30' : 'bg-brand-800/80 ring-white/[0.06]')}>
      <div className="flex items-start gap-2 text-[12px] font-semibold leading-tight text-muted">
        <Icon className="h-4 w-4 shrink-0 text-gold" />
        <span>{label}</span>
      </div>
      <p className="mt-auto pt-2 text-[20px] font-extrabold leading-tight tabular-nums text-cream">
        {value}
        {suffix && <span className="ml-1 text-[12px] font-semibold text-muted">{suffix}</span>}
      </p>
      {hint && <p className="mt-0.5 truncate text-[11px] text-muted">{hint}</p>}
    </div>
  );
}

/** Oxirgi 7 kun tushumi — bitta seriya, bar chart, tap/hover tooltip */
function RevenueChart({ days }: { days: Stats['last7Days'] }) {
  const { t } = useT();
  const [selected, setSelected] = useState(days.length - 1);
  const max = Math.max(...days.map((d) => d.revenue), 1);
  const active = days[selected] ?? days[days.length - 1];

  return (
    <div className="rounded-3xl bg-brand-800/80 p-4 ring-1 ring-white/[0.06]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] font-semibold text-muted">{t('adm.st.chartTitle')}</p>
          <p className="mt-1 text-xl font-extrabold tabular-nums">{formatPrice(active?.revenue ?? 0)}</p>
          <p className="text-xs text-muted">
            {active?.label} · {t('adm.st.ordersN', { n: active?.orders ?? 0 })}
          </p>
        </div>
        <TrendingUp className="h-5 w-5 text-gold" />
      </div>

      <div className="relative mt-6 h-36">
        {/* Yengil grid: faqat yuqori chiziq (maksimum) + baza */}
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-white/[0.08]" />
        <span className="absolute -top-4 right-0 text-[10px] leading-none text-muted/70">max {formatCompact(max)}</span>
        <div className="absolute inset-x-0 bottom-0 border-t border-white/15" />

        <div className="absolute inset-0 flex items-end gap-2">
          {days.map((day, index) => {
            const height = day.revenue > 0 ? Math.max((day.revenue / max) * 100, 3) : 0;
            const isActive = index === selected;
            return (
              <button
                key={day.date}
                type="button"
                onClick={() => setSelected(index)}
                onMouseEnter={() => setSelected(index)}
                aria-label={`${day.label}: ${formatPrice(day.revenue)}, ${t('adm.st.ordersN', { n: day.orders })}`}
                className="group relative flex h-full flex-1 items-end justify-center"
              >
                <motion.span
                  initial={{ height: 0 }}
                  animate={{ height: `${height}%` }}
                  transition={{ duration: 0.6, delay: index * 0.04, ease: 'easeOut' }}
                  className={cn(
                    'w-full max-w-[28px] rounded-t-[4px] bg-gold transition-opacity',
                    isActive ? 'opacity-100' : 'opacity-60 group-hover:opacity-85'
                  )}
                />
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-2 flex gap-2">
        {days.map((day, index) => (
          <span key={day.date} className={cn('flex-1 text-center text-[10px] tabular-nums', index === selected ? 'font-bold text-cream' : 'text-muted')}>
            {day.label}
          </span>
        ))}
      </div>

      {/* Ekran o'quvchilar uchun jadval ko'rinishi */}
      <table className="sr-only">
        <caption>{t('adm.st.tableCaption')}</caption>
        <thead>
          <tr>
            <th>{t('adm.st.date')}</th>
            <th>{t('adm.st.orders')}</th>
            <th>{t('adm.st.revenue')}</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.date}>
              <td>{day.label}</td>
              <td>{day.orders}</td>
              <td>{formatPrice(day.revenue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const STATUS_ORDER: OrderStatus[] = ['accepted', 'cooking', 'delivering', 'delivered', 'cancelled'];

export function AdminStats() {
  const { t, lang } = useT();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { stats: data } = await api.admin.getStats();
      setStats(data);
      setError('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 30_000);
    return () => window.clearInterval(timer);
  }, [load]);

  if (!stats) {
    return (
      <div className="space-y-3">
        {error ? (
          <div className="rounded-2xl bg-hot/10 p-4 text-sm text-hot-soft ring-1 ring-hot/30">{error}</div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton h-[92px] rounded-3xl" />
            ))}
          </div>
        )}
      </div>
    );
  }

  const totalByStatus = STATUS_ORDER.reduce((sum, s) => sum + (stats.byStatus[s] ?? 0), 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold text-muted">{t('adm.st.auto')}</p>
        <button
          type="button"
          onClick={() => void load()}
          className="flex items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-1.5 text-xs font-semibold ring-1 ring-white/10"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} /> {t('adm.refresh')}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <StatTile icon={ShoppingBag} label={t('adm.st.todayOrders')} value={formatNumber(stats.today.orders)} suffix={t('adm.st.pcs')} accent />
        <StatTile icon={Banknote} label={t('adm.st.todayRevenue')} value={formatNumber(stats.today.revenue)} suffix={t('common.currency')} accent />
        <StatTile
          icon={Activity}
          label={t('adm.st.activeOrders')}
          value={formatNumber(stats.activeOrders)}
          suffix={t('adm.st.pcs')}
          hint={t('adm.st.activeHint')}
        />
        <StatTile icon={Users} label={t('adm.st.customers')} value={formatNumber(stats.total.users)} hint={t('adm.st.todayNew', { n: stats.today.newUsers })} />
        <StatTile
          icon={TrendingUp}
          label={t('adm.st.totalRevenue')}
          value={formatNumber(stats.total.revenue)}
          suffix={t('common.currency')}
          hint={t('adm.st.ordersN', { n: formatNumber(stats.total.orders) })}
        />
        <StatTile icon={ReceiptText} label={t('adm.st.avgCheck')} value={formatNumber(stats.total.avgCheck)} suffix={t('common.currency')} />
      </div>

      <RevenueChart days={stats.last7Days} />

      <div className="rounded-3xl bg-brand-800/80 p-4 ring-1 ring-white/[0.06]">
        <p className="mb-3 text-[13px] font-semibold text-muted">{t('adm.st.byStatus')}</p>
        <ul className="space-y-2.5">
          {STATUS_ORDER.map((status) => {
            const count = stats.byStatus[status] ?? 0;
            const share = totalByStatus > 0 ? (count / totalByStatus) * 100 : 0;
            return (
              <li key={status}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold">{t(`status.${status}`)}</span>
                  <span className="tabular-nums text-muted">{formatNumber(count)}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="h-full rounded-full bg-gold/70" style={{ width: `${share}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="rounded-3xl bg-brand-800/80 p-4 ring-1 ring-white/[0.06]">
        <p className="mb-3 text-[13px] font-semibold text-muted">{t('adm.st.top')}</p>
        {stats.topProducts.length === 0 ? (
          <p className="text-sm text-muted">{t('adm.st.noOrders')}</p>
        ) : (
          <ol className="space-y-2.5">
            {stats.topProducts.map((p, index) => (
              <li key={`${p.productId}-${index}`} className="flex items-center gap-3">
                <span className="w-5 text-center text-sm font-extrabold text-gold">{index + 1}</span>
                <SafeImage src={p.image} alt={localizedName(p, lang)} className="h-10 w-10 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{localizedName(p, lang)}</p>
                  <p className="text-xs text-muted">{t('adm.st.sold', { n: formatNumber(p.quantity) })}</p>
                </div>
                <span className="text-sm font-bold tabular-nums">{formatPrice(p.revenue)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
