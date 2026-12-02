'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, ChevronDown, Home, MapPin, Pencil, Phone, Plus, RotateCcw, Settings, Trash2 } from 'lucide-react';
import { AddressSheet, addressLabelText } from '@/components/features/AddressSheet';
import { OrderTracker } from '@/components/features/OrderTracker';
import { PageHeader } from '@/components/layout/Header';
import { PageShell } from '@/components/layout/PageShell';
import { Badge } from '@/components/ui/Badge';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { SafeImage } from '@/components/ui/SafeImage';
import { toast } from '@/components/ui/Toast';
import { useBackButton, useTelegram } from '@/hooks/useTelegram';
import { useT } from '@/hooks/useT';
import { api } from '@/lib/api';
import { ACTIVE_STATUSES, BOT_USERNAME, BRAND, ORDER_STATUS_META } from '@/lib/constants';
import { localizedName } from '@/lib/i18n';
import { FALLBACK_IMAGES, fallbackFor } from '@/lib/images';
import { confirmDialog, haptic, openExternalLink } from '@/lib/telegram';
import type { Order } from '@/lib/types';
import { cn, formatDateTime, formatPhone, formatPrice, initials, isValidPhone, normalizePhone } from '@/lib/utils';
import { useCartStore } from '@/store/cartStore';

const TONE_TO_BADGE = { gold: 'gold', hot: 'hot', success: 'success', muted: 'muted', info: 'info' } as const;

function EditProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useT();
  const { user, setUser } = useTelegram();
  const setDelivery = useCartStore((s) => s.setDelivery);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open && user) {
      setFullName(user.fullName);
      setPhone(user.phone ? formatPhone(user.phone) : '');
      setError('');
    }
  }, [open, user]);

  const save = async () => {
    if (phone && !isValidPhone(phone)) {
      setError(t('profile.phoneInvalid'));
      return;
    }
    setSaving(true);
    try {
      const { user: updated } = await api.updateMe({ fullName: fullName.trim(), phone: phone ? normalizePhone(phone) : null });
      setUser(updated);
      if (updated.phone) setDelivery({ phone: updated.phone });
      haptic.notification('success');
      toast.success(t('profile.saved'));
      onClose();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('profile.edit')}
      footer={
        <Button size="lg" fullWidth onClick={save} loading={saving}>
          {t('common.save')}
        </Button>
      }
    >
      <div className="space-y-4">
        <Input label={t('profile.name')} value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
        <Input
          label={t('profile.phone')}
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            setError('');
          }}
          placeholder="+998 90 123 45 67"
          icon={<Phone className="h-[18px] w-[18px]" />}
          error={error}
        />
      </div>
    </BottomSheet>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { t, lang } = useT();
  useBackButton(() => router.push('/'));

  const { user, setUser, tgUser, isAdmin, isReady } = useTelegram();
  const addItem = useCartStore((s) => s.addItem);
  const setOrderBump = useCartStore((s) => s.setOrderBump);
  const setDelivery = useCartStore((s) => s.setDelivery);

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [addressOpen, setAddressOpen] = useState(false);
  const [repeating, setRepeating] = useState<number | null>(null);

  const loadOrders = useCallback(async (silent = false) => {
    if (!silent) setOrdersLoading(true);
    try {
      const { orders: list } = await api.getMyOrders();
      setOrders(list);
    } catch {
      if (!silent) setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isReady) return;
    if (!user) {
      setOrdersLoading(false);
      return;
    }
    void loadOrders();
  }, [isReady, user, loadOrders]);

  const activeOrders = useMemo(() => orders.filter((o) => ACTIVE_STATUSES.includes(o.status)), [orders]);

  // Faol buyurtma bo'lsa holatni har 20 soniyada yangilaymiz
  useEffect(() => {
    if (activeOrders.length === 0) return;
    const timer = window.setInterval(() => void loadOrders(true), 20_000);
    return () => window.clearInterval(timer);
  }, [activeOrders.length, loadOrders]);

  const removeAddress = async (id: string) => {
    if (!user) return;
    const ok = await confirmDialog(t('profile.removeAddressConfirm'));
    if (!ok) return;
    try {
      const { user: updated } = await api.updateMe({ addresses: user.addresses.filter((a) => a.id !== id) });
      setUser(updated);
      toast.success(t('profile.addressRemoved'));
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const repeatOrder = async (order: Order) => {
    setRepeating(order.id);
    try {
      const { products } = await api.getProducts();
      let added = 0;
      order.items.forEach((item) => {
        if (item.isBump) return;
        const product = products.find((p) => p.id === item.productId);
        if (product) {
          addItem(product, item.size, item.quantity);
          added += 1;
        }
      });
      if (order.orderBump) setOrderBump(true);
      setDelivery({ address: order.address, location: order.location, phone: order.phone });
      if (added === 0) {
        toast.error(t('profile.repeatNone'));
        return;
      }
      haptic.notification('success');
      toast.success(t('profile.repeatDone'));
      router.push('/cart');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setRepeating(null);
    }
  };

  const name = user?.fullName || [tgUser?.first_name, tgUser?.last_name].filter(Boolean).join(' ') || t('common.guest');
  const photo = tgUser?.photo_url || user?.photoUrl || null;

  return (
    <PageShell>
      <PageHeader title={t('profile.title')} backHref="/" />

      <div className="space-y-5 px-4">
        {/* Mijoz ma'lumotlari */}
        <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-brand-600 via-brand-700 to-brand-800 p-4 shadow-card ring-1 ring-white/10">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gold/15 blur-3xl" />
          <div className="relative flex items-center gap-3.5">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-gold-gradient p-[2px]">
              <div className="grid h-full w-full place-items-center overflow-hidden rounded-[14px] bg-brand-800 text-lg font-extrabold text-gold">
                {photo ? <SafeImage src={photo} alt={name} fallback={FALLBACK_IMAGES.logo} className="h-full w-full object-cover" /> : initials(name)}
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-extrabold">{name}</p>
              {(user?.username || tgUser?.username) && <p className="truncate text-sm text-muted">@{user?.username || tgUser?.username}</p>}
              <p className="mt-0.5 flex items-center gap-1.5 text-sm">
                <Phone className="h-3.5 w-3.5 text-gold" />
                {user?.phone ? formatPhone(user.phone) : <span className="text-muted">{t('profile.noPhone')}</span>}
              </p>
            </div>
            {user && (
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                aria-label={t('profile.edit')}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/15"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="relative mt-4 flex items-center justify-between rounded-2xl bg-black/20 p-3">
            <p className="text-sm text-muted">{t('profile.orders')}</p>
            <p className="text-lg font-extrabold">{orders.filter((o) => o.status !== 'cancelled').length}</p>
          </div>
        </section>

        {!user && isReady && (
          <div className="rounded-3xl bg-white/[0.04] p-4 text-sm text-muted ring-1 ring-white/10">
            {t('profile.openInBot')}
            {BOT_USERNAME && (
              <Button variant="outline" size="sm" className="mt-3" onClick={() => openExternalLink(`https://t.me/${BOT_USERNAME}`)}>
                {t('profile.openBot', { bot: BOT_USERNAME })}
              </Button>
            )}
          </div>
        )}

        {isAdmin && (
          <button
            type="button"
            onClick={() => router.push('/admin')}
            className="flex w-full items-center gap-3 rounded-3xl bg-gold/10 p-4 text-left ring-1 ring-gold/40"
          >
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gold-gradient text-brand-900">
              <Settings className="h-5 w-5" />
            </span>
            <span className="flex-1">
              <span className="block font-extrabold">{t('profile.admin')}</span>
              <span className="block text-xs text-muted">{t('profile.adminHint')}</span>
            </span>
          </button>
        )}

        {/* Joriy buyurtma holati */}
        {activeOrders.map((order) => (
          <section key={order.id} className="rounded-3xl bg-brand-800/80 p-4 shadow-card ring-1 ring-gold/25">
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <p className="text-[12px] font-bold uppercase tracking-wider text-gold">{t('profile.current')}</p>
                <p className="text-lg font-extrabold">#{order.id}</p>
                <p className="text-xs text-muted">
                  {formatDateTime(order.createdAt)} · ~{t('common.minutes', { min: BRAND.deliveryMinutes })}
                </p>
              </div>
              <p className="text-lg font-extrabold text-gold">{formatPrice(order.totalPrice)}</p>
            </div>
            <OrderTracker order={order} />
          </section>
        ))}

        {/* Manzillar */}
        {user && (
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="section-title">{t('profile.addresses')}</h2>
              <button type="button" onClick={() => setAddressOpen(true)} className="flex items-center gap-1 text-sm font-semibold text-gold">
                <Plus className="h-4 w-4" /> {t('common.add')}
              </button>
            </div>
            {user.addresses.length === 0 ? (
              <button
                type="button"
                onClick={() => setAddressOpen(true)}
                className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-white/15 p-4 text-left text-sm text-muted"
              >
                <MapPin className="h-5 w-5 text-gold" /> {t('profile.firstAddress')}
              </button>
            ) : (
              <ul className="space-y-2">
                {user.addresses.map((a) => (
                  <li key={a.id} className="flex items-center gap-3 rounded-2xl bg-brand-800/80 p-3 ring-1 ring-white/[0.06]">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.06]">
                      {a.label === 'Uy' ? (
                        <Home className="h-[18px] w-[18px] text-gold" />
                      ) : a.label === 'Ish' ? (
                        <Briefcase className="h-[18px] w-[18px] text-gold" />
                      ) : (
                        <MapPin className="h-[18px] w-[18px] text-gold" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold">
                        {addressLabelText(a.label, t)} {a.location && <span className="text-xs font-normal text-muted">· 📍</span>}
                      </p>
                      <p className="truncate text-xs text-muted">{a.address}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeAddress(a.id)}
                      aria-label={t('profile.removeAddress')}
                      className="grid h-9 w-9 place-items-center rounded-xl text-muted hover:bg-hot/10 hover:text-hot-soft"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* Buyurtmalar tarixi */}
        <section>
          <h2 className="section-title mb-2.5">{t('profile.history')}</h2>
          {ordersLoading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="skeleton h-20 rounded-3xl" />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <EmptyState
              emoji="📦"
              title={t('profile.noOrders')}
              text={t('profile.noOrdersText')}
              action={
                <Button fullWidth onClick={() => router.push('/catalog')}>
                  {t('profile.openMenu')}
                </Button>
              }
              className="py-6"
            />
          ) : (
            <ul className="space-y-2.5">
              {orders.map((order) => {
                const meta = ORDER_STATUS_META[order.status];
                const isOpen = expanded === order.id;
                return (
                  <li key={order.id} className="overflow-hidden rounded-3xl bg-brand-800/80 ring-1 ring-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => setExpanded(isOpen ? null : order.id)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center gap-3 p-3 text-left"
                    >
                      <div className="flex -space-x-3">
                        {order.items.slice(0, 3).map((item, index) => (
                          <SafeImage
                            key={`${item.productId}-${index}`}
                            src={item.image}
                            fallback={fallbackFor(item.category)}
                            alt=""
                            className="h-11 w-11 rounded-full object-cover ring-2 ring-brand-800"
                          />
                        ))}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold">
                          #{order.id} <span className="text-sm font-semibold text-gold">· {formatPrice(order.totalPrice)}</span>
                        </p>
                        <p className="text-xs text-muted">{formatDateTime(order.createdAt)}</p>
                      </div>
                      <Badge variant={TONE_TO_BADGE[meta.tone]}>{t(`status.${order.status}`)}</Badge>
                      <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted transition-transform', isOpen && 'rotate-180')} />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="space-y-3 border-t border-white/[0.06] p-3 text-sm">
                            <ul className="space-y-1">
                              {order.items.map((item, index) => (
                                <li key={`${item.productId}-${index}`} className="flex justify-between gap-2">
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
                            </ul>
                            <div className="space-y-1 text-xs text-muted">
                              <p>📍 {order.address}</p>
                              <p>
                                💳 {t(`pay.${order.paymentMethod}`)} · {t('profile.freeDelivery')}
                              </p>
                              {order.comment && <p>💬 {order.comment}</p>}
                            </div>
                            <Button
                              variant="secondary"
                              size="sm"
                              fullWidth
                              loading={repeating === order.id}
                              leftIcon={<RotateCcw className="h-4 w-4 text-gold" />}
                              onClick={() => void repeatOrder(order)}
                            >
                              {t('profile.repeat')}
                            </Button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <EditProfileSheet open={editOpen} onClose={() => setEditOpen(false)} />
      <AddressSheet open={addressOpen} onClose={() => setAddressOpen(false)} />
    </PageShell>
  );
}
