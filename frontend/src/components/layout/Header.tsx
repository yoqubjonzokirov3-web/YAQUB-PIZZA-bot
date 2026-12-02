'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronDown, ChevronLeft, MapPin, ShoppingBag } from 'lucide-react';
import { AddressSheet } from '@/components/features/AddressSheet';
import { SafeImage } from '@/components/ui/SafeImage';
import { useCartCount } from '@/hooks/useCart';
import { useT } from '@/hooks/useT';
import { useTelegram } from '@/hooks/useTelegram';
import { FALLBACK_IMAGES } from '@/lib/images';
import { cn, initials } from '@/lib/utils';
import { useCartStore } from '@/store/cartStore';
import { LangSwitch } from './LangSwitch';

/** Bosh sahifa header'i: "Salom, [Ism]! 👋" + manzil tanlagich + UZ/RU + savatcha */
export function Header() {
  const { t } = useT();
  const { tgUser, user } = useTelegram();
  const address = useCartStore((s) => s.address);
  const cartCount = useCartCount();
  const [addressOpen, setAddressOpen] = useState(false);

  const firstName = tgUser?.first_name || user?.fullName?.split(' ')[0] || t('common.guest');
  const photo = tgUser?.photo_url || user?.photoUrl || null;

  return (
    <header className="flex items-center gap-2.5 px-4 pt-[calc(env(safe-area-inset-top)+16px)]">
      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl bg-gold-gradient p-[2px] shadow-glow">
        <div className="grid h-full w-full place-items-center overflow-hidden rounded-[14px] bg-brand-800 text-sm font-extrabold text-gold">
          {photo ? (
            <SafeImage src={photo} alt={firstName} fallback={FALLBACK_IMAGES.logo} className="h-full w-full object-cover" />
          ) : (
            initials(user?.fullName || firstName)
          )}
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[17px] font-extrabold leading-tight">{t('header.hello', { name: firstName })}</p>
        <button
          type="button"
          onClick={() => setAddressOpen(true)}
          className="mt-0.5 flex max-w-full items-center gap-1 text-[13px] font-medium text-muted transition-colors hover:text-cream"
        >
          <MapPin className="h-3.5 w-3.5 shrink-0 text-gold" />
          <span className="truncate">{address || t('header.pickAddress')}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0" />
        </button>
      </div>

      <LangSwitch />

      <Link
        href="/cart"
        aria-label={t('nav.cart')}
        className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/[0.06] ring-1 ring-white/10 transition hover:bg-white/10"
      >
        <ShoppingBag className="h-[22px] w-[22px]" />
        {cartCount > 0 && (
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-hot px-1 text-[10px] font-extrabold text-white ring-2 ring-brand-900">
            {cartCount}
          </span>
        )}
      </Link>

      <AddressSheet open={addressOpen} onClose={() => setAddressOpen(false)} />
    </header>
  );
}

interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  right?: ReactNode;
  /** Telegram'dan tashqarida ko'rinadigan orqaga tugmasi */
  backHref?: string;
  className?: string;
}

/** Ichki sahifalar sarlavhasi (Katalog, Savatcha, Profil, Admin) */
export function PageHeader({ title, subtitle, right, backHref, className }: PageHeaderProps) {
  const router = useRouter();
  const { isTelegram } = useTelegram();
  const { t } = useT();

  return (
    <header className={cn('flex items-center gap-3 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+16px)]', className)}>
      {backHref && !isTelegram && (
        <button
          type="button"
          onClick={() => router.push(backHref)}
          aria-label={t('common.back')}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/[0.06] ring-1 ring-white/10"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[22px] font-extrabold tracking-tight">{title}</h1>
        {subtitle && <div className="text-[13px] text-muted">{subtitle}</div>}
      </div>
      {right}
    </header>
  );
}
