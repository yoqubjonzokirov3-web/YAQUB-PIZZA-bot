'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Home, Search, Settings, ShoppingCart, User, type LucideIcon } from 'lucide-react';
import { useCartCount } from '@/hooks/useCart';
import { useT } from '@/hooks/useT';
import { useTelegram } from '@/hooks/useTelegram';
import type { TKey } from '@/lib/i18n';
import { haptic } from '@/lib/telegram';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: TKey;
  icon: LucideIcon;
  withBadge?: boolean;
}

const BASE_ITEMS: NavItem[] = [
  { href: '/', label: 'nav.home', icon: Home },
  { href: '/catalog', label: 'nav.menu', icon: Search },
  { href: '/cart', label: 'nav.cart', icon: ShoppingCart, withBadge: true },
  { href: '/profile', label: 'nav.profile', icon: User },
];

const ADMIN_ITEM: NavItem = { href: '/admin', label: 'nav.admin', icon: Settings };

export function BottomNavigation() {
  const { t } = useT();
  const pathname = usePathname();
  const cartCount = useCartCount();
  const { isAdmin } = useTelegram();
  const items = isAdmin ? [...BASE_ITEMS, ADMIN_ITEM] : BASE_ITEMS;

  return (
    <nav
      aria-label={t('nav.label')}
      className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md px-3 pb-[calc(env(safe-area-inset-bottom)+10px)]"
    >
      <div className="glass flex items-stretch justify-between rounded-[26px] px-1.5 py-1.5 shadow-card ring-1 ring-white/[0.08]">
        {items.map(({ href, label, icon: Icon, withBadge }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={() => haptic.selection()}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[20px] py-2 text-[10.5px] font-semibold transition-colors',
                active ? 'text-brand-900' : 'text-muted hover:text-cream'
              )}
            >
              {active && (
                <motion.span
                  layoutId="nav-active-pill"
                  className="absolute inset-0 rounded-[20px] bg-gold-gradient shadow-glow"
                  transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                />
              )}
              <span className="relative">
                <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.5 : 2} />
                {withBadge && cartCount > 0 && (
                  <motion.span
                    key={cartCount}
                    initial={{ scale: 0.4 }}
                    animate={{ scale: 1 }}
                    className={cn(
                      'absolute -right-2.5 -top-2 grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[10px] font-extrabold ring-2',
                      active ? 'bg-brand-900 text-gold ring-gold' : 'bg-hot text-white ring-brand-900'
                    )}
                  >
                    {cartCount > 99 ? '99+' : cartCount}
                  </motion.span>
                )}
              </span>
              <span className="relative max-w-full truncate px-0.5">{t(label)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
