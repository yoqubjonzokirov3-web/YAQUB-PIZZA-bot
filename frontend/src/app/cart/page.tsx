'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, MessageSquare, Phone, Plus, Send, Trash2, Truck } from 'lucide-react';
import { addressLabelText } from '@/components/features/AddressSheet';
import { CartItem } from '@/components/features/CartItem';
import { MapPicker } from '@/components/features/MapPicker';
import { OrderBump } from '@/components/features/OrderBump';
import { PaymentMethods } from '@/components/features/PaymentMethods';
import { PageHeader } from '@/components/layout/Header';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input, Textarea } from '@/components/ui/Input';
import { Rich } from '@/components/ui/Rich';
import { toast } from '@/components/ui/Toast';
import { useCart } from '@/hooks/useCart';
import { useT } from '@/hooks/useT';
import { useBackButton, useMainButton, useTelegram } from '@/hooks/useTelegram';
import { api } from '@/lib/api';
import { BRAND } from '@/lib/constants';
import { localizeProduct } from '@/lib/i18n';
import { confirmDialog, haptic } from '@/lib/telegram';
import type { Order } from '@/lib/types';
import { cn, formatPhone, formatPrice, isValidPhone, normalizePhone } from '@/lib/utils';
import { useCartStore } from '@/store/cartStore';

interface FormErrors {
  phone?: string;
  address?: string;
}

/** Buyurtma muvaffaqiyatli qabul qilingan ekran */
function OrderSuccess({ order }: { order: Order }) {
  const router = useRouter();
  const { t } = useT();
  useBackButton(() => router.push('/'));
  const discount = order.items.reduce(
    (sum, item) => sum + Math.max((item.regularPrice ?? item.price) - item.price, 0) * item.quantity,
    0
  );

  return (
    <PageShell withNav={false} className="flex flex-col items-center justify-center px-6 text-center">
      <motion.div
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        className="relative grid h-28 w-28 place-items-center rounded-full bg-gold-gradient shadow-glow"
      >
        <span className="absolute inset-0 animate-pulse-ring rounded-full bg-gold/50" />
        <CheckCircle2 className="relative h-14 w-14 text-brand-900" strokeWidth={2.4} />
      </motion.div>
      <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 }}>
        <h1 className="mt-6 text-[26px] font-extrabold leading-tight">{t('success.title', { id: order.id })}</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-cream/80">
          <Rich text={t('success.text', { min: BRAND.deliveryMinutes })} />
        </p>
        <div className="mx-auto mt-5 w-full max-w-xs space-y-1.5 rounded-3xl bg-brand-800/80 p-4 text-left text-sm ring-1 ring-white/[0.06]">
          <div className="flex justify-between">
            <span className="text-muted">{t('success.total')}</span>
            <b className="text-gold">{formatPrice(order.totalPrice)}</b>
          </div>
          {discount > 0 && (
            <div className="flex justify-between gap-3">
              <span className="text-muted">{t('success.promo')}</span>
              <b className="text-gold">−{formatPrice(discount)}</b>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-muted">{t('success.delivery')}</span>
            <b>{t('common.free')}</b>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-muted">{t('success.payment')}</span>
            <b className="text-right">{t(`pay.${order.paymentMethod}`)}</b>
          </div>
        </div>
      </motion.div>
      <div className="mt-6 w-full max-w-xs space-y-2.5">
        <Button size="lg" fullWidth onClick={() => router.push('/profile')}>
          {t('success.track')}
        </Button>
        <Button variant="ghost" fullWidth onClick={() => router.push('/')}>
          {t('success.home')}
        </Button>
      </div>
    </PageShell>
  );
}

export default function CartPage() {
  const router = useRouter();
  const { t, lang } = useT();
  useBackButton(() => router.push('/catalog'));

  const { user, isTelegram, requestContact, refreshUser } = useTelegram();
  const cart = useCart();

  const phone = useCartStore((s) => s.phone);
  const address = useCartStore((s) => s.address);
  const location = useCartStore((s) => s.location);
  const comment = useCartStore((s) => s.comment);
  const paymentMethod = useCartStore((s) => s.paymentMethod);
  const setDelivery = useCartStore((s) => s.setDelivery);
  const setPaymentMethod = useCartStore((s) => s.setPaymentMethod);

  const [placing, setPlacing] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const deliveryRef = useRef<HTMLElement>(null);

  // Profil ma'lumotlaridan avtomatik to'ldirish
  useEffect(() => {
    if (!user) return;
    const patch: Parameters<typeof setDelivery>[0] = {};
    if (!phone && user.phone) patch.phone = user.phone;
    if (!address && user.address) patch.address = user.address;
    if (!location && user.location) patch.location = user.location;
    if (Object.keys(patch).length) setDelivery(patch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!isValidPhone(phone)) next.phone = t('cart.err.phone');
    if (address.trim().length < 3) next.address = t('cart.err.address');
    return next;
  };

  const placeOrder = async () => {
    if (placing || cart.isEmpty) return;
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      haptic.notification('error');
      toast.error(found.phone || found.address || t('cart.err.check'));
      deliveryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    setPlacing(true);
    try {
      const { order } = await api.createOrder({
        items: cart.buildOrderItems(),
        orderBump: cart.orderBump,
        phone: normalizePhone(phone),
        address: address.trim(),
        location,
        comment: comment.trim(),
        paymentMethod,
      });

      // To'lov shlyuzi ulanganda shu yerda paymentMethod bo'yicha invoice ochiladi
      // (Click/Payme — redirect, Telegram Stars — webApp.openInvoice).

      haptic.notification('success');
      cart.clearCart();
      setPlacedOrder(order);
      window.scrollTo({ top: 0 });
      void refreshUser();
    } catch (err) {
      haptic.notification('error');
      toast.error((err as Error).message);
    } finally {
      setPlacing(false);
    }
  };

  const nativeButton = useMainButton({
    text: t('cart.placeNative', { price: formatPrice(cart.total) }),
    onClick: () => void placeOrder(),
    visible: !cart.isEmpty && !placedOrder,
    loading: placing,
  });

  const sharePhone = async () => {
    const result = await requestContact();
    if (result === null) {
      toast.info(t('cart.phoneNotShared'));
      return;
    }
    if (result) {
      setDelivery({ phone: normalizePhone(result) });
      setErrors((e) => ({ ...e, phone: undefined }));
      toast.success(t('cart.phoneAdded'));
      return;
    }
    // Ba'zi klientlar raqamni faqat botga yuboradi — bot saqlagach profildan olamiz
    window.setTimeout(async () => {
      const me = await refreshUser();
      if (me?.phone) {
        setDelivery({ phone: me.phone });
        setErrors((e) => ({ ...e, phone: undefined }));
        toast.success(t('cart.phoneAdded'));
      }
    }, 1500);
  };

  const clearAll = async () => {
    const ok = await confirmDialog(t('cart.clearConfirm'));
    if (ok) {
      cart.clearCart();
      haptic.impact('medium');
    }
  };

  if (placedOrder) return <OrderSuccess order={placedOrder} />;

  if (cart.isEmpty) {
    return (
      <PageShell>
        <PageHeader title={t('cart.title')} backHref="/" />
        <EmptyState
          emoji="🛒"
          title={t('cart.empty')}
          text={t('cart.emptyText', { min: BRAND.deliveryMinutes })}
          action={
            <Button size="lg" fullWidth onClick={() => router.push('/catalog')}>
              {t('cart.toMenu')}
            </Button>
          }
        />
      </PageShell>
    );
  }

  return (
    <PageShell withNav={false} className={cn(nativeButton ? 'pb-10' : 'pb-[calc(env(safe-area-inset-bottom)+112px)]')}>
      <PageHeader
        title={t('cart.title')}
        subtitle={t('cart.count', { n: cart.count })}
        backHref="/catalog"
        right={
          <button
            type="button"
            onClick={() => void clearAll()}
            className="flex items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-2 text-xs font-semibold text-muted ring-1 ring-white/10 hover:text-cream"
          >
            <Trash2 className="h-3.5 w-3.5" /> {t('cart.clear')}
          </button>
        }
      />

      <div className="space-y-6 px-4">
        {/* Order Stack */}
        <section aria-label={t('cart.items')}>
          <ul className="space-y-2.5">
            <AnimatePresence initial={false}>
              {cart.items.map((item) => (
                <CartItem key={item.key} item={item} />
              ))}
            </AnimatePresence>
          </ul>
          <Link
            href="/catalog"
            className="mt-2.5 flex items-center justify-center gap-1.5 rounded-2xl border border-dashed border-white/15 py-3 text-sm font-semibold text-muted transition hover:text-cream"
          >
            <Plus className="h-4 w-4" /> {t('cart.addMore')}
          </Link>
        </section>

        {/* Order Bump */}
        <OrderBump product={cart.bumpProduct} checked={cart.orderBump} onChange={cart.setOrderBump} />

        {/* Yetkazib berish */}
        <section ref={deliveryRef} className="scroll-mt-4 space-y-3.5">
          <h2 className="section-title">{t('cart.delivery')}</h2>

          <Input
            label={t('cart.phone')}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+998 90 123 45 67"
            value={phone}
            onChange={(e) => {
              setDelivery({ phone: e.target.value });
              if (errors.phone) setErrors((x) => ({ ...x, phone: undefined }));
            }}
            onBlur={() => phone && isValidPhone(phone) && setDelivery({ phone: formatPhone(normalizePhone(phone)) })}
            icon={<Phone className="h-[18px] w-[18px]" />}
            error={errors.phone}
            rightSlot={
              isTelegram ? (
                <button
                  type="button"
                  onClick={() => void sharePhone()}
                  className="flex h-9 items-center gap-1 rounded-xl bg-gold/15 px-2.5 text-xs font-bold text-gold"
                >
                  <Send className="h-3.5 w-3.5" /> Telegram
                </button>
              ) : undefined
            }
          />

          {user && user.addresses.length > 0 && (
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
              {user.addresses.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    haptic.selection();
                    setDelivery({ address: a.address, location: a.location });
                    setErrors((x) => ({ ...x, address: undefined }));
                  }}
                  className={cn(
                    'chip h-9 max-w-[220px]',
                    a.address === address ? 'bg-gold text-brand-900' : 'bg-white/[0.06] text-cream ring-1 ring-white/10'
                  )}
                >
                  <span className="truncate">
                    {addressLabelText(a.label, t)}: {a.address}
                  </span>
                </button>
              ))}
            </div>
          )}

          <Textarea
            label={t('cart.address')}
            placeholder={t('cart.addressPh')}
            value={address}
            onChange={(e) => {
              setDelivery({ address: e.target.value });
              if (errors.address) setErrors((x) => ({ ...x, address: undefined }));
            }}
            error={errors.address}
            rows={2}
          />

          <div>
            <p className="mb-2 pl-1 text-[13px] font-semibold text-muted">{t('cart.location')}</p>
            <MapPicker value={location} onChange={(value) => setDelivery({ location: value })} botLocation={user?.location ?? null} />
          </div>

          <Textarea
            label={t('cart.comment')}
            placeholder={t('cart.commentPh')}
            value={comment}
            onChange={(e) => setDelivery({ comment: e.target.value })}
            rows={2}
            maxLength={500}
          />

          <div className="flex items-center gap-3 rounded-2xl bg-emerald-500/10 p-3.5 ring-1 ring-emerald-400/25">
            <Truck className="h-6 w-6 shrink-0 text-emerald-300" />
            <div className="flex-1">
              <p className="text-sm font-bold text-emerald-100">{t('cart.delivery')}</p>
              <p className="text-xs text-emerald-200/70">{t('cart.deliveryEta', { min: BRAND.deliveryMinutes })}</p>
            </div>
            <p className="text-sm font-extrabold text-emerald-200">{t('cart.deliveryFree')}</p>
          </div>
        </section>

        {/* To'lov */}
        <section className="space-y-3">
          <h2 className="section-title">{t('pay.label')}</h2>
          <PaymentMethods value={paymentMethod} onChange={setPaymentMethod} />
        </section>

        {/* Jami */}
        <section className="rounded-3xl bg-brand-800/80 p-4 ring-1 ring-white/[0.06]">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">{t('cart.subtotal', { n: cart.count })}</span>
              <span className="font-semibold tabular-nums">{formatPrice(cart.subtotal)}</span>
            </div>
            {cart.orderBump && cart.bumpProduct && (
              <div className="flex justify-between">
                <span className="text-muted">🎁 {localizeProduct(cart.bumpProduct, lang).name}</span>
                <span className="font-semibold text-emerald-300">{t('common.free')}</span>
              </div>
            )}
            {cart.savings > 0 && (
              <div className="flex justify-between gap-3">
                <span className="text-gold">{t('cart.promo')}</span>
                <span className="shrink-0 font-semibold tabular-nums text-gold">−{formatPrice(cart.savings)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted">{t('cart.delivery')}</span>
              <span className="font-semibold text-emerald-300">{t('common.free')}</span>
            </div>
            {user?.fullName && (
              <div className="flex justify-between gap-3">
                <span className="text-muted">{t('cart.recipient')}</span>
                <span className="truncate font-semibold">{user.fullName}</span>
              </div>
            )}
          </div>
          <div className="my-3 border-t border-dashed border-white/15" />
          <div className="flex items-end justify-between">
            <span className="text-base font-bold">{t('cart.total')}</span>
            <motion.span key={cart.total} initial={{ scale: 0.92 }} animate={{ scale: 1 }} className="text-[28px] font-extrabold leading-none text-gold tabular-nums">
              {formatPrice(cart.total)}
            </motion.span>
          </div>
        </section>

        {!user && (
          <p className="text-center text-xs text-muted">{t('cart.openInBot')}</p>
        )}
      </div>

      {/* Telegram'dan tashqarida — HTML tugma (Telegram ichida native MainButton ishlatiladi) */}
      {!nativeButton && (
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md border-t border-white/[0.06] bg-brand-950/95 px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+14px)] backdrop-blur">
          <Button size="xl" fullWidth loading={placing} onClick={() => void placeOrder()} className="px-4 text-[15px] tracking-tight">
            {t('cart.place', { price: formatPrice(cart.total) })}
          </Button>
        </div>
      )}
    </PageShell>
  );
}
