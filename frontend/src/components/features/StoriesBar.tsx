'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { SafeImage } from '@/components/ui/SafeImage';
import { useT } from '@/hooks/useT';
import { localizeStory } from '@/lib/i18n';
import { FALLBACK_IMAGES } from '@/lib/images';
import { haptic } from '@/lib/telegram';
import type { Story } from '@/lib/types';
import { cn } from '@/lib/utils';
import { StoryViewer } from './StoryViewer';

const SEEN_KEY = 'yp_seen_stories';

interface StoriesBarProps {
  stories: Story[];
  loading?: boolean;
}

/** Instagram Stories kabi dumaloq avatarlar (Aksiyalar, Kombo setlar, Sharhlar) */
export function StoriesBar({ stories: rawStories, loading = false }: StoriesBarProps) {
  const { t, lang } = useT();
  const stories = useMemo(() => rawStories.map((story) => localizeStory(story, lang)), [rawStories, lang]);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [seen, setSeen] = useState<number[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SEEN_KEY);
      if (raw) setSeen(JSON.parse(raw) as number[]);
    } catch {
      /* noop */
    }
  }, []);

  const markSeen = useCallback((id: number) => {
    setSeen((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        window.localStorage.setItem(SEEN_KEY, JSON.stringify(next));
      } catch {
        /* noop */
      }
      return next;
    });
  }, []);

  const handleClose = useCallback(() => setOpenIndex(null), []);

  if (loading) {
    return (
      <div className="no-scrollbar mt-5 flex gap-3.5 overflow-x-hidden px-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex w-[72px] shrink-0 flex-col items-center gap-1.5">
            <div className="skeleton h-[72px] w-[72px] rounded-full" />
            <div className="skeleton h-2.5 w-12 rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  if (stories.length === 0) return null;

  return (
    <section className="mt-5" aria-label={t('stories.label')}>
      <div className="no-scrollbar flex gap-3.5 overflow-x-auto px-4 pb-1">
        {stories.map((story, index) => {
          const isSeen = seen.includes(story.id);
          return (
            <button
              key={story.id}
              type="button"
              onClick={() => {
                haptic.impact('light');
                setOpenIndex(index);
              }}
              className="flex w-[72px] shrink-0 flex-col items-center gap-1.5"
            >
              <span className={cn('rounded-full p-[2.5px] transition-transform active:scale-95', isSeen ? 'bg-white/20' : 'bg-story-ring')}>
                <span className="block rounded-full bg-brand-950 p-[2.5px]">
                  <SafeImage
                    src={story.cover}
                    fallback={FALLBACK_IMAGES.story}
                    alt={story.title}
                    className="h-[62px] w-[62px] rounded-full object-cover"
                  />
                </span>
              </span>
              <span className={cn('w-full truncate text-center text-[11.5px] font-semibold', isSeen ? 'text-muted' : 'text-cream')}>
                {story.title}
              </span>
            </button>
          );
        })}
      </div>

      <StoryViewer
        stories={stories}
        startIndex={openIndex ?? 0}
        open={openIndex !== null}
        onClose={handleClose}
        onSeen={markSeen}
      />
    </section>
  );
}
