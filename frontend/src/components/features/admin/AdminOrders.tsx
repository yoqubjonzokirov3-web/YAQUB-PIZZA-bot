'use client';

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bike, CheckCircle2, Flame, MapPin, MessageSquare, Phone, RefreshCw, User, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { toast } from '@/components/ui/Toast';
import { useT } from '@/hooks/useT';
import { api } from '@/lib/api';
import { ORDER_STATUS_META } from '@/lib/constants';
import { localizedName, type TKey } from '@/lib/i18n';
import { confirmDialog, haptic, openExternalLink } from '@/lib/telegram';
import type { Order, OrderStatus } from '@/lib/types';
import { cn, formatDateTime, formatPhone, formatPrice, mapsUrl } from '@/lib/utils';

type Filter = OrderStatus | 'active' | '';

const FILTERS: { id: Filter; label: TKey }[] = [
  { id: 'active', label: 'adm.f.active' },
  { id: '', label: 'adm.f.all' },
  { id: 'accepted', label: 'status.accepted' },
  { id: 'cooking', label: 'status.cooking' },
  { id: 'delivering', label: 'status.delivering' },
  { id: 'delivered', label: 'status.delivered' },
  { id: 'cancelled', label: 'status.cancelled' },
];

const NEXT_STEP: Partial<Record<OrderStatus, { status: OrderStatus; label: TKey; icon: typeof Flame }>> = {
  accepted: { status: 'cooking', label: 'adm.next.cooking', icon: Flame },
  cooking: { status: 'delivering', label: 'adm.next.delivering', icon: Bike },
  delivering: { status: 'delivered', label: 'adm.next.delivered', icon: CheckCircle2 },
};

const TONE_TO_BADGE = { gold: 'gold', hot: 'hot', success: 'success', muted: 'muted', info: 'info' } as const;

function OrderCard({ order, busy, onStatus }: { order: Order; busy: boolean; onStatus: (order: Order, status: OrderStatus) => void }) {
  const { t, lang } = useT();
  const meta = ORDER_STATUS_META[order.status];
  const next = NEXT_STEP[order.status];
  const isFinal = order.status === 'delivered' || order.status === 'cancelled';
  const customer = order.user?.fullName || order.customerName || t('adm.customer');

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      className={cn('rounded-3xl bg-brand-800/80 p-4 ring-1', order.status === 'accepted' ? 'ring-gold/40' : 'ring-white/[0.06]')}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-extrabold">#{order.id}</p>
          <p className="text-xs text-muted">{formatDateTime(order.createdAt)}</p>
        </div>
        <Badge variant={TONE_TO_BADGE[meta.tone]} size="md">
          {t(`status.${order.status}`)}
        </Badge>
      </div>

      <div className="mt-3 space-y-1.5 text-[13.5px]">
        <p className="flex items-center gap-2">
          <User className="h-4 w-4 shrink-0 text-gold" />
          <span className="truncate font-semibold">{customer}</span>
          {order.user?.username && <span className="truncate text-muted">@{order.user.username}</span>}
        </p>
        <a href={`tel:${order.phone}`} className="flex items-center gap-2 font-semibold text-gold">
          <Phone className="h-4 w-4 shrink-0" />
          {formatPhone(order.phone)}
        </a>
        <p className="flex items-start gap-2">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
          <span className="flex-1">{order.address}</span>
        </p>
        {order.location && (
          <button
            type="button"
            onClick={() => openExternalLink(mapsUrl(order.location!.lat, order.location!.lng))}
            className="ml-6 text-xs font-semibold text-gold underline underline-offset-2"
          >
            {t('adm.openMap')}
          </button>
        )}
        {order.comment && (
          <p className="flex items-start gap-2 text-muted">
            <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            <span className="flex-1 italic">{order.comment}</span>
          </p>
        )}
      </div>

      <ul className="mt-3 space-y-1 rounded-2xl bg-white/[0.04] p-3 text-[13px] ring-1 ring-white/[0.06]">
        {order.items.map((item, index) => (
          <li key={`${item.productId}-${item.size}-${index}`} className="flex justify-between gap-2">
            <span className="min-w-0 truncate">
              {item.isBump && '🎁 '}
              {localizedName(item, lang)}
              {item.size ? ` (${item.size} ${t('common.cm')})` : ''} × {item.quantity}
            </span>
            <span className="shrink-0 tabular-nums text-muted">
              {item.isBump && item.total === 0 ? t('common.free') : formatPrice(item.total)}
            </span>
          </li>
        ))}
        <li className="mt-1.5 flex justify-between border-t border-white/10 pt-1.5 text-xs text-muted">
          <span>{t('cart.delivery')}</span>
          <span>{t('common.free')}</span>
        </li>
      </ul>

      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs text-muted">💳 {t(`pay.${order.paymentMethod}`)}</span>
        <span className="text-lg font-extrabold text-gold">{formatPrice(order.totalPrice)}</span>
      </div>

      {!isFinal && (
        <div className="mt-3 flex gap-2">
          {next && (
            <Button
              className="flex-1"
              loading={busy}
              leftIcon={<next.icon className="h-[18px] w-[18px]" />}
              onClick={() => onStatus(order, next.status)}
            >
              {t(next.label)}
            </Button>
          )}
          <Button variant="danger" disabled={busy} onClick={() => onStatus(order, 'cancelled')} aria-label={t('adm.cancel')}>
            <XCircle className="h-5 w-5" />
          </Button>
        </div>
      )}
    </motion.li>
  );
}

export function AdminOrders() {
  const { t } = useT();
  const [filter, setFilter] = useState<Filter>('active');
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const data = await api.admin.getOrders(filter);
        setOrders(data.orders);
        setTotal(data.total);
      } catch (err) {
        if (!silent) toast.error((err as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [filter]
  );

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(true), 15_000);
    return () => window.clearInterval(timer);
  }, [load]);

  const changeStatus = async (order: Order, status: OrderStatus) => {
    if (status === 'cancelled') {
      const ok = await confirmDialog(t('adm.cancelConfirm', { id: order.id }));
      if (!ok) return;
    }
    setBusyId(order.id);
    try {
      const { order: updated } = await api.admin.updateOrderStatus(order.id, status);
      haptic.notification('success');
      toast.success(`#${updated.id}: ${t(`status.${updated.status}`)}`);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? { ...o, ...updated, user: o.user } : o)));
      if (filter && filter !== updated.status && !(filter === 'active' && ['accepted', 'cooking', 'delivering'].includes(updated.status))) {
        window.setTimeout(() => setOrders((prev) => prev.filter((o) => o.id !== updated.id)), 600);
      }
    } catch (err) {
      haptic.notification('error');
      toast.error((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {FILTERS.map((f) => (
          <button
            key={f.id || 'all'}
            type="button"
            onClick={() => {
              haptic.selection();
              setFilter(f.id);
            }}
            className={cn('chip', filter === f.id ? 'bg-gold text-brand-900' : 'bg-white/[0.06] text-cream ring-1 ring-white/10')}
          >
            {t(f.label)}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold text-muted">{t('adm.ordersCount', { n: total })}</p>
        <button
          type="button"
          onClick={() => void load()}
          aria-label={t('adm.refresh')}
          className="grid h-9 w-9 place-items-center rounded-full bg-white/[0.06] ring-1 ring-white/10"
        >
          <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
        </button>
      </div>

      {loading && orders.length === 0 ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton h-56 rounded-3xl" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-3xl bg-brand-800/60 p-8 text-center ring-1 ring-white/[0.06]">
          <p className="text-4xl">🍕</p>
          <p className="mt-2 font-bold">{t('adm.noOrders')}</p>
          <p className="text-sm text-muted">{t('adm.noOrdersHint')}</p>
        </div>
      ) : (
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} busy={busyId === order.id} onStatus={changeStatus} />
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
