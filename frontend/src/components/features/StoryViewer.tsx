'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SafeImage } from '@/components/ui/SafeImage';
import { useBackButton } from '@/hooks/useTelegram';
import { useT } from '@/hooks/useT';
import { FALLBACK_IMAGES } from '@/lib/images';
import { haptic, openExternalLink } from '@/lib/telegram';
import type { Story, StorySlide } from '@/lib/types';

const SLIDE_DURATION = 5000;
const TAP_THRESHOLD_MS = 220;

interface StoryViewerProps {
  stories: Story[];
  startIndex: number;
  open: boolean;
  onClose: () => void;
  onSeen: (storyId: number) => void;
}

function slidesOf(story: Story | undefined): StorySlide[] {
  if (!story) return [];
  return story.slides?.length ? story.slides : [{ image: story.cover, title: story.title }];
}

/**
 * Instagram uslubidagi to'liq ekranli story ko'rish oynasi:
 * avtomatik o'tish, chap/o'ng tap, bosib turish — pauza, pastga sudrash — yopish.
 */
export function StoryViewer({ stories, startIndex, open, onClose, onSeen }: StoryViewerProps) {
  const router = useRouter();
  const { t } = useT();
  const [mounted, setMounted] = useState(false);
  const [position, setPosition] = useState({ story: startIndex, slide: 0 });
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const progressRef = useRef(0);
  const pressStart = useRef(0);

  useEffect(() => setMounted(true), []);
  useBackButton(onClose, open);

  const story = stories[position.story];
  const slides = slidesOf(story);
  const slide = slides[position.slide];

  const goTo = useCallback((storyIndex: number, slideIndex: number) => {
    progressRef.current = 0;
    setProgress(0);
    setLoaded(false);
    setPosition({ story: storyIndex, slide: slideIndex });
  }, []);

  // Ochilganda boshlang'ich holat
  useEffect(() => {
    if (!open) return;
    goTo(startIndex, 0);
    setPaused(false);
  }, [open, startIndex, goTo]);

  // Ko'rilgan deb belgilash
  useEffect(() => {
    if (open && story) onSeen(story.id);
  }, [open, story, onSeen]);

  // Orqa fon scroll'ini bloklash
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const goNext = useCallback(() => {
    if (position.slide < slides.length - 1) goTo(position.story, position.slide + 1);
    else if (position.story < stories.length - 1) goTo(position.story + 1, 0);
    else onClose();
  }, [position, slides.length, stories.length, goTo, onClose]);

  const goPrev = useCallback(() => {
    if (position.slide > 0) goTo(position.story, position.slide - 1);
    else if (position.story > 0) goTo(position.story - 1, Math.max(slidesOf(stories[position.story - 1]).length - 1, 0));
    else goTo(position.story, 0);
  }, [position, stories, goTo]);

  const goNextRef = useRef(goNext);
  goNextRef.current = goNext;

  // Taymer (rasm yuklangach boshlanadi)
  useEffect(() => {
    if (!open || paused || !loaded) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      progressRef.current = Math.min(progressRef.current + (now - last) / SLIDE_DURATION, 1);
      last = now;
      setProgress(progressRef.current);
      if (progressRef.current >= 1) {
        goNextRef.current();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [open, paused, loaded, position]);

  // Rasm juda sekin yuklansa ham taymer boshlansin
  useEffect(() => {
    if (!open || loaded) return;
    const timeout = window.setTimeout(() => setLoaded(true), 4000);
    return () => window.clearTimeout(timeout);
  }, [open, loaded, position]);

  // Keyingi rasmni oldindan yuklash
  useEffect(() => {
    if (!open) return;
    const nextSlide = slides[position.slide + 1] ?? slidesOf(stories[position.story + 1])[0];
    if (nextSlide?.image) {
      const img = new Image();
      img.src = nextSlide.image;
    }
  }, [open, position, slides, stories]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    pressStart.current = event.timeStamp;
    setPaused(true);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    setPaused(false);
    if (event.timeStamp - pressStart.current > TAP_THRESHOLD_MS) return;
    const rect = event.currentTarget.getBoundingClientRect();
    haptic.selection();
    if (event.clientX - rect.left < rect.width * 0.33) goPrev();
    else goNext();
  };

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 700) onClose();
  };

  const handleCta = () => {
    if (!story?.buttonLink) return;
    haptic.impact('medium');
    onClose();
    if (story.buttonLink.startsWith('/')) router.push(story.buttonLink);
    else openExternalLink(story.buttonLink);
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && story && slide && (
        <motion.div
          className="fixed inset-0 z-[70] mx-auto max-w-md overflow-hidden bg-black"
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.92 }}
          transition={{ duration: 0.22 }}
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.5 }}
          onDragEnd={handleDragEnd}
          role="dialog"
          aria-modal="true"
          aria-label={story.title}
        >
          {/* Rasm */}
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              key={`${position.story}-${position.slide}`}
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <SafeImage
                src={slide.image}
                fallback={FALLBACK_IMAGES.story}
                alt={slide.title || story.title}
                loading="eager"
                onLoad={() => setLoaded(true)}
                className="h-full w-full object-cover"
              />
            </motion.div>
          </AnimatePresence>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/85" />

          {/* Tap zonalari */}
          <div
            className="absolute inset-0"
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => setPaused(false)}
            onPointerLeave={() => setPaused(false)}
          />

          {/* Progress + sarlavha */}
          <div className="pointer-events-none absolute inset-x-0 top-0 px-3 pt-[calc(env(safe-area-inset-top)+10px)]">
            <div className="flex gap-1">
              {slides.map((_, i) => (
                <div key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                  <div
                    className="h-full rounded-full bg-white"
                    style={{
                      width: `${i < position.slide ? 100 : i === position.slide ? progress * 100 : 0}%`,
                    }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2.5">
              <span className="rounded-full bg-story-ring p-[2px]">
                <SafeImage
                  src={story.cover}
                  fallback={FALLBACK_IMAGES.logo}
                  alt=""
                  className="h-9 w-9 rounded-full object-cover ring-2 ring-black"
                />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">{story.title}</p>
                <p className="text-[11px] text-white/70">Yaqub Pizza</p>
              </div>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
                onClick={onClose}
                aria-label={t('common.close')}
                className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full bg-black/30 text-white backdrop-blur"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
          </div>

          {/* Matn + CTA */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 px-5 pb-[calc(env(safe-area-inset-bottom)+24px)]">
            <motion.div key={`${position.story}-${position.slide}-text`} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
              {slide.title && <h3 className="text-balance text-[26px] font-extrabold leading-tight text-white text-shadow">{slide.title}</h3>}
              {slide.text && <p className="mt-2 text-[15px] leading-relaxed text-white/90 text-shadow">{slide.text}</p>}
            </motion.div>
            {story.buttonText && story.buttonLink && (
              <div className="pointer-events-auto mt-5" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
                <Button size="lg" fullWidth onClick={handleCta} rightIcon={<ArrowRight className="h-5 w-5" />}>
                  {story.buttonText}
                </Button>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
