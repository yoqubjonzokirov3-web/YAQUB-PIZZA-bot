'use client';

import { useRouter } from 'next/navigation';
import { ArrowRight, Truck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Rich } from '@/components/ui/Rich';
import { SafeImage } from '@/components/ui/SafeImage';
import { useT } from '@/hooks/useT';
import { BRAND } from '@/lib/constants';
import { FALLBACK_IMAGES, UI_IMAGES } from '@/lib/images';
import { haptic } from '@/lib/telegram';

/** Asosiy vidjet: "35 daqiqada BEPUL yetkazib berish!" + "Menyuni ko'rish" */
export function HeroBanner() {
  const router = useRouter();
  const { t } = useT();
  const min = BRAND.deliveryMinutes;

  return (
    <section className="mt-5 px-4">
      <div className="relative min-h-[214px] overflow-hidden rounded-[28px] shadow-card ring-1 ring-white/10">
        <SafeImage
          src={UI_IMAGES.hero}
          fallback={FALLBACK_IMAGES.banner}
          alt={t('hero.alt')}
          loading="eager"
          className="absolute inset-0 h-full w-full scale-110 object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-950 via-brand-950/80 to-brand-950/5" />
        <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-gold/20 blur-3xl" />

        <div className="relative flex flex-col items-start p-5">
          <h2 className="mt-1 max-w-[235px] text-[26px] font-extrabold leading-[1.08] text-shadow">
            <Rich text={t('hero.title', { min })} goldClassName="font-extrabold" />
          </h2>
          <p className="mt-2 flex max-w-[220px] items-center gap-1.5 text-[13px] text-cream/80">
            <Truck className="h-4 w-4 shrink-0 text-gold" /> {t('hero.text')}
          </p>
          <Button
            size="lg"
            className="mt-4 h-12"
            rightIcon={<ArrowRight className="h-5 w-5" />}
            onClick={() => {
              haptic.impact('medium');
              router.push('/catalog');
            }}
          >
            {t('hero.cta')}
          </Button>
        </div>
      </div>
    </section>
  );
}
