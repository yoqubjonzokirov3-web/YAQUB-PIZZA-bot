'use client';

import { useT } from '@/hooks/useT';
import { useTelegram } from '@/hooks/useTelegram';
import { api } from '@/lib/api';
import { haptic } from '@/lib/telegram';
import { cn } from '@/lib/utils';
import { LANGS, useLangStore, type Lang } from '@/store/langStore';

const LABELS = { uz: 'UZ', ru: 'RU' } as const;

/**
 * O'zbekcha / ruscha almashtirgich (bosh sahifa header'ida, savatcha belgisi oldida).
 * Tanlov serverga ham yoziladi — bot xabarlari va "/" menyusi shu tilga o'tadi.
 */
export function LangSwitch({ className }: { className?: string }) {
  const { t, lang } = useT();
  const { user, setUser } = useTelegram();
  const storeSetLang = useLangStore((s) => s.setLang);

  const setLang = (code: Lang) => {
    storeSetLang(code);
    if (user) {
      api
        .updateMe({ language: code })
        .then(({ user: updated }) => setUser(updated))
        .catch(() => undefined);
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={t('lang.switch')}
      className={cn('relative grid h-12 shrink-0 grid-cols-2 rounded-2xl bg-white/[0.06] p-1 ring-1 ring-white/10', className)}
    >
      <span
        aria-hidden
        className={cn(
          'absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-xl bg-gold-gradient shadow-glow transition-transform duration-300',
          lang === 'ru' && 'translate-x-full'
        )}
      />
      {LANGS.map((code) => {
        const active = code === lang;
        return (
          <button
            key={code}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => {
              if (active) return;
              haptic.selection();
              setLang(code);
            }}
            className={cn(
              'relative z-10 w-9 rounded-xl text-[12.5px] font-extrabold tracking-wide transition-colors',
              active ? 'text-brand-900' : 'text-muted hover:text-cream'
            )}
          >
            {LABELS[code]}
          </button>
        );
      })}
    </div>
  );
}
