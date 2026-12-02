'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { BarChart3, Camera, Lock, Pizza, ReceiptText, type LucideIcon } from 'lucide-react';
import { AdminOrders } from '@/components/features/admin/AdminOrders';
import { AdminProducts } from '@/components/features/admin/AdminProducts';
import { AdminStats } from '@/components/features/admin/AdminStats';
import { AdminStories } from '@/components/features/admin/AdminStories';
import { PageHeader } from '@/components/layout/Header';
import { LangSwitch } from '@/components/layout/LangSwitch';
import { PageShell } from '@/components/layout/PageShell';
import { Splash } from '@/components/layout/Splash';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useT } from '@/hooks/useT';
import { useBackButton, useTelegram } from '@/hooks/useTelegram';
import type { TKey } from '@/lib/i18n';
import { haptic } from '@/lib/telegram';
import { cn } from '@/lib/utils';

type Tab = 'stats' | 'orders' | 'products' | 'stories';

const TABS: { id: Tab; label: TKey; icon: LucideIcon }[] = [
  { id: 'stats', label: 'adm.tab.stats', icon: BarChart3 },
  { id: 'orders', label: 'adm.tab.orders', icon: ReceiptText },
  { id: 'products', label: 'adm.tab.products', icon: Pizza },
  { id: 'stories', label: 'adm.tab.stories', icon: Camera },
];

/**
 * Yopiq Admin Panel — faqat role === 'admin' (telegramId 5795095215) uchun.
 * Haqiqiy himoya backendda: /api/admin/* faqat admin initData bilan ishlaydi.
 */
export default function AdminPage() {
  const router = useRouter();
  const { t } = useT();
  useBackButton(() => router.push('/'));

  const { isReady, isAdmin, user } = useTelegram();
  const [tab, setTab] = useState<Tab>('stats');

  if (!isReady) return <Splash />;

  if (!isAdmin) {
    return (
      <PageShell>
        <PageHeader title={t('adm.title')} backHref="/" />
        <EmptyState
          icon={<Lock className="h-11 w-11 text-gold" />}
          title={t('adm.noAccess')}
          text={t('adm.noAccessText')}
          action={
            <Button fullWidth onClick={() => router.push('/')}>
              {t('success.home')}
            </Button>
          }
        />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageHeader title={t('adm.title')} subtitle={`👑 ${user?.fullName || 'Super Admin'}`} backHref="/" right={<LangSwitch />} />

      <div className="glass sticky top-0 z-30 border-b border-white/[0.04] px-4 py-2.5">
        <div className="grid grid-cols-4 gap-1 rounded-2xl bg-white/[0.04] p-1 ring-1 ring-white/[0.06]" role="tablist">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  haptic.selection();
                  setTab(id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={cn('relative flex flex-col items-center gap-1 rounded-xl py-2 text-[10.5px] font-bold transition-colors', active ? 'text-brand-900' : 'text-muted')}
              >
                {active && (
                  <motion.span layoutId="admin-tab" className="absolute inset-0 rounded-xl bg-gold-gradient" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />
                )}
                <Icon className="relative h-[18px] w-[18px]" />
                <span className="relative">{t(label)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-4 pt-4">
        {tab === 'stats' && <AdminStats />}
        {tab === 'orders' && <AdminOrders />}
        {tab === 'products' && <AdminProducts />}
        {tab === 'stories' && <AdminStories />}
      </div>
    </PageShell>
  );
}
