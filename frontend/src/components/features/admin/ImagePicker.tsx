'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, ImagePlus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SafeImage } from '@/components/ui/SafeImage';
import { toast } from '@/components/ui/Toast';
import { useT } from '@/hooks/useT';
import { api } from '@/lib/api';
import type { TKey } from '@/lib/i18n';
import { FALLBACK_IMAGES } from '@/lib/images';
import type { LibraryImage } from '@/lib/types';
import { cn } from '@/lib/utils';

const GROUPS: { id: LibraryImage['group'] | 'all'; label: TKey }[] = [
  { id: 'all', label: 'adm.img.all' },
  { id: 'pizza', label: 'category.pizza' },
  { id: 'combo', label: 'category.combo' },
  { id: 'snack', label: 'category.snack' },
  { id: 'drink', label: 'category.drink' },
  { id: 'story', label: 'adm.img.story' },
  { id: 'review', label: 'adm.img.review' },
];

interface ImagePickerProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  preferGroup?: LibraryImage['group'];
  round?: boolean;
}

/** Rasm URL kiritish (Pinterest i.pinimg.com ham) yoki tayyor rasmlar kutubxonasidan tanlash */
export function ImagePicker({ value, onChange, label, preferGroup, round = false }: ImagePickerProps) {
  const { t } = useT();
  const [images, setImages] = useState<LibraryImage[]>([]);
  const [loading, setLoading] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [group, setGroup] = useState<LibraryImage['group'] | 'all'>(preferGroup ?? 'all');

  useEffect(() => {
    if (!showLibrary || images.length > 0) return;
    setLoading(true);
    api.admin
      .getImages()
      .then(({ images: list }) => setImages(list))
      .catch((err: Error) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [showLibrary, images.length]);

  const filtered = useMemo(() => (group === 'all' ? images : images.filter((img) => img.group === group)), [images, group]);

  return (
    <div className="space-y-2.5">
      <p className="pl-1 text-[13px] font-semibold text-muted">{label ?? t('adm.img.label')}</p>
      <div className="flex items-start gap-3">
        <SafeImage
          src={value || null}
          fallback={FALLBACK_IMAGES.pizza}
          alt={t('adm.img.selected')}
          className={cn('h-[84px] w-[84px] shrink-0 object-cover ring-1 ring-white/10', round ? 'rounded-full' : 'rounded-2xl')}
        />
        <div className="min-w-0 flex-1 space-y-2">
          <Input
            value={value}
            onChange={(event) => onChange(event.target.value.trim())}
            placeholder={t('adm.img.placeholder')}
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
          />
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<ImagePlus className="h-4 w-4 text-gold" />}
            onClick={() => setShowLibrary((v) => !v)}
          >
            {showLibrary ? t('adm.img.closeLib') : t('adm.img.openLib')}
          </Button>
        </div>
      </div>

      {showLibrary && (
        <div className="rounded-2xl bg-white/[0.03] p-2.5 ring-1 ring-white/10">
          <div className="no-scrollbar -mx-1 mb-2.5 flex gap-1.5 overflow-x-auto px-1">
            {GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGroup(g.id)}
                className={cn('chip h-8 px-3 text-xs', group === g.id ? 'bg-gold text-brand-900' : 'bg-white/[0.06] text-cream')}
              >
                {t(g.label)}
              </button>
            ))}
          </div>
          {loading ? (
            <div className="grid h-24 place-items-center text-muted">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : (
            <div className="grid max-h-64 grid-cols-4 gap-2 overflow-y-auto">
              {filtered.map((img) => {
                const active = img.url === value;
                return (
                  <button
                    key={img.id}
                    type="button"
                    title={img.label}
                    onClick={() => onChange(img.url)}
                    className={cn('relative aspect-square overflow-hidden rounded-xl ring-2 transition', active ? 'ring-gold' : 'ring-transparent')}
                  >
                    <SafeImage src={img.url} alt={img.label} className="h-full w-full object-cover" />
                    {active && (
                      <span className="absolute inset-0 grid place-items-center bg-black/40">
                        <Check className="h-6 w-6 text-gold" strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
      <p className="pl-1 text-[11px] leading-relaxed text-muted/80">{t('adm.img.hint')}</p>
    </div>
  );
}
