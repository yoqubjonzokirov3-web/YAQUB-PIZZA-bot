'use client';

import { useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { Flame, MapPin, Pizza, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Rich } from '@/components/ui/Rich';
import { SafeImage } from '@/components/ui/SafeImage';
import { useT } from '@/hooks/useT';
import { BRAND } from '@/lib/constants';
import type { TKey } from '@/lib/i18n';
import { FALLBACK_IMAGES, UI_IMAGES } from '@/lib/images';
import { haptic } from '@/lib/telegram';
import { cn } from '@/lib/utils';

const SLIDE_COUNT = 3;

const STEPS: { icon: LucideIcon; title: TKey; text: TKey }[] = [
  { icon: Pizza, title: 'onb.step1.title', text: 'onb.step1.text' },
  { icon: MapPin, title: 'onb.step2.title', text: 'onb.step2.text' },
  { icon: Flame, title: 'onb.step3.title', text: 'onb.step3.text' },
];

const variants = {
  enter: (direction: number) => ({ x: direction > 0 ? '100%' : '-100%', opacity: 0.5 }),
  center: { x: 0, opacity: 1 },
  exit: (direction: number) => ({ x: direction > 0 ? '-30%' : '30%', opacity: 0 }),
};

function SlideContent({ index }: { index: number }) {
  const { t } = useT();
  const min = BRAND.deliveryMinutes;

  if (index === 0) {
    return (
      <>
        <h1 className="text-balance text-[30px] font-extrabold leading-[1.1] text-shadow">{t('onb.s1.title')}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-cream/85">
          <Rich text={t('onb.s1.text', { min })} />
        </p>
      </>
    );
  }

  if (index === 1) {
    return (
      <>
        <h1 className="text-[30px] font-extrabold leading-[1.1] text-shadow">{t('onb.s2.title')}</h1>
        <ol className="mt-5 space-y-2.5">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="flex items-center gap-3.5 rounded-2xl bg-black/40 p-3 ring-1 ring-white/10 backdrop-blur-md">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold-gradient text-brand-900 shadow-glow">
                <Icon className="h-5 w-5" strokeWidth={2.4} />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-gold">{t('onb.step', { n: i + 1 })}</p>
                <p className="font-bold leading-tight">{t(title)}</p>
                <p className="truncate text-xs text-cream/70">{t(text, { min })}</p>
              </div>
            </li>
          ))}
        </ol>
      </>
    );
  }

  return (
    <>
      <div className="flex items-center gap-3">
        <div className="flex -space-x-3">
          {UI_IMAGES.teasers.map((src) => (
            <SafeImage key={src} src={src} alt="" fallback={FALLBACK_IMAGES.pizza} className="h-10 w-10 rounded-full object-cover ring-2 ring-brand-950" />
          ))}
        </div>
        <p className="text-xs font-semibold leading-snug text-cream/85">
          {t('onb.s3.teaser1')}
          <br />
          {t('onb.s3.teaser2')}
        </p>
      </div>
      <h1 className="mt-4 text-balance text-[30px] font-extrabold leading-[1.1] text-shadow">
        <Rich text={t('onb.s3.title', { count: BRAND.happyCustomers })} goldClassName="font-extrabold" />
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-cream/85">{t('onb.s3.text')}</p>
    </>
  );
}

/**
 * Onboarding: faqat birinchi marta ko'rinadi (isOnboarded bazada va localStorage'da saqlanadi).
 * Asosiy (katta) tugma — "Keyingi", oxirgi slaydda — "Boshlash"; pastdagi havola — darhol boshlash.
 */
export function OnboardingSlider({ onFinish }: { onFinish: () => void }) {
  const { t } = useT();
  const [[index, direction], setPage] = useState<[number, number]>([0, 0]);
  const isLast = index === SLIDE_COUNT - 1;

  const goTo = (next: number) => {
    if (next < 0 || next >= SLIDE_COUNT || next === index) return;
    haptic.selection();
    setPage([next, next > index ? 1 : -1]);
  };

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    const power = info.offset.x + info.velocity.x * 0.2;
    if (power < -60) goTo(index + 1);
    else if (power > 60) goTo(index - 1);
  };

  const start = () => {
    haptic.notification('success');
    onFinish();
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col overflow-hidden bg-brand-950">
      <AnimatePresence initial={false} custom={direction}>
        <motion.div
          key={index}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ x: { type: 'spring', stiffness: 260, damping: 32 }, opacity: { duration: 0.25 } }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.6}
          onDragEnd={handleDragEnd}
          className="absolute inset-0 touch-pan-y"
        >
          <SafeImage
            src={UI_IMAGES.onboarding[index]}
            fallback={FALLBACK_IMAGES.banner}
            alt=""
            loading="eager"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-brand-950/30 via-brand-950/60 to-brand-950" />
          <div className="absolute inset-x-0 bottom-0 px-6 pb-[calc(env(safe-area-inset-bottom)+196px)]">
            <SlideContent index={index} />
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Slayd raqami */}
      <div className="pointer-events-none relative z-10 flex justify-end px-5 pt-[calc(env(safe-area-inset-top)+18px)]">
        <span className="rounded-full bg-black/40 px-2.5 py-1 text-xs font-bold text-cream/90 backdrop-blur-md">
          {index + 1}/{SLIDE_COUNT}
        </span>
      </div>

      {/* Boshqaruv */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-6 pb-[calc(env(safe-area-inset-bottom)+20px)]">
        <div className="mb-5 flex items-center justify-center gap-2">
          {Array.from({ length: SLIDE_COUNT }).map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={t('onb.slide', { n: i + 1 })}
              onClick={() => goTo(i)}
              className={cn('h-2 rounded-full transition-all duration-300', i === index ? 'w-8 bg-gold' : 'w-2 bg-white/30')}
            />
          ))}
        </div>
        <Button size="xl" fullWidth onClick={() => (isLast ? start() : goTo(index + 1))}>
          {isLast ? t('onb.start') : t('onb.next')}
        </Button>
        {/* Oxirgi slaydda katta tugmaning o'zi "Boshlash" — havola joyi saqlanadi (tugma sakramasligi uchun) */}
        <button
          type="button"
          onClick={start}
          tabIndex={isLast ? -1 : 0}
          aria-hidden={isLast}
          className={cn(
            'mt-2 w-full py-2.5 text-sm font-semibold text-muted transition-colors hover:text-cream',
            isLast && 'invisible'
          )}
        >
          {t('onb.start')}
        </button>
      </div>
    </div>
  );
}
