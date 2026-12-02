'use client';

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { SafeImage } from '@/components/ui/SafeImage';
import { Switch } from '@/components/ui/Switch';
import { toast } from '@/components/ui/Toast';
import { useT } from '@/hooks/useT';
import { api, invalidateCache, type StoryPayload } from '@/lib/api';
import { STORY_TYPE_LABELS } from '@/lib/constants';
import { localizeStory } from '@/lib/i18n';
import { FALLBACK_IMAGES } from '@/lib/images';
import { confirmDialog, haptic } from '@/lib/telegram';
import type { Story, StorySlide, StoryType } from '@/lib/types';
import { cn } from '@/lib/utils';
import { ImagePicker } from './ImagePicker';

const TYPES = Object.keys(STORY_TYPE_LABELS) as StoryType[];

/** Forma ichida slayd + uning ruscha matni birga saqlanadi (slayd o'chirilsa tarjimasi ham o'chadi) */
interface FormSlide extends StorySlide {
  ruTitle: string;
  ruText: string;
}

interface FormState {
  title: string;
  type: StoryType;
  cover: string;
  slides: FormSlide[];
  buttonText: string;
  buttonLink: string;
  isActive: boolean;
  sortOrder: string;
  ruTitle: string;
  ruButtonText: string;
}

const emptySlide = (): FormSlide => ({ image: '', title: '', text: '', ruTitle: '', ruText: '' });

function toForm(story?: Story | null): FormState {
  if (!story) {
    return {
      title: '',
      type: 'promo',
      cover: '',
      slides: [emptySlide()],
      buttonText: "Menyuni ko'rish",
      buttonLink: '/catalog',
      isActive: true,
      sortOrder: '0',
      ruTitle: '',
      ruButtonText: 'Смотреть меню',
    };
  }
  const ru = story.translations?.ru ?? {};
  return {
    title: story.title,
    type: story.type,
    cover: story.cover,
    slides: story.slides.length
      ? story.slides.map((s, i) => ({
          image: s.image,
          title: s.title ?? '',
          text: s.text ?? '',
          ruTitle: ru.slides?.[i]?.title ?? '',
          ruText: ru.slides?.[i]?.text ?? '',
        }))
      : [emptySlide()],
    buttonText: story.buttonText ?? '',
    buttonLink: story.buttonLink ?? '',
    isActive: story.isActive,
    sortOrder: String(story.sortOrder ?? 0),
    ruTitle: ru.title ?? '',
    ruButtonText: ru.buttonText ?? '',
  };
}

function StoryForm({ story, open, onClose, onSaved }: { story: Story | null; open: boolean; onClose: () => void; onSaved: (s: Story) => void }) {
  const { t } = useT();
  const [form, setForm] = useState<FormState>(() => toForm(story));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setForm(toForm(story));
  }, [open, story]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [key]: value }));
  const setSlide = (index: number, patch: Partial<FormSlide>) =>
    setForm((prev) => ({ ...prev, slides: prev.slides.map((s, i) => (i === index ? { ...s, ...patch } : s)) }));

  const submit = async () => {
    const kept = form.slides.filter((s) => s.image.trim());
    const slides = kept.map((s) => ({ image: s.image.trim(), title: s.title?.trim(), text: s.text?.trim() }));
    if (!form.title.trim()) return toast.error(t('adm.s.errTitle'));
    if (!form.cover.trim() && !slides[0]) return toast.error(t('adm.s.errCover'));
    if (slides.length === 0) return toast.error(t('adm.s.errSlides'));

    const payload: StoryPayload = {
      title: form.title.trim(),
      type: form.type,
      cover: form.cover.trim() || slides[0].image,
      slides,
      buttonText: form.buttonText.trim() || null,
      buttonLink: form.buttonLink.trim() || null,
      isActive: form.isActive,
      sortOrder: Number(form.sortOrder) || 0,
      translations: {
        ru: {
          title: form.ruTitle.trim(),
          buttonText: form.ruButtonText.trim() || null,
          slides: kept.map((s) => ({ title: s.ruTitle.trim(), text: s.ruText.trim() })),
        },
      },
    };

    setSaving(true);
    try {
      const { story: saved } = story ? await api.admin.updateStory(story.id, payload) : await api.admin.createStory(payload);
      invalidateCache('stories');
      haptic.notification('success');
      toast.success(story ? t('adm.s.updated') : t('adm.s.created'));
      onSaved(saved);
      onClose();
    } catch (err) {
      haptic.notification('error');
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={story ? t('adm.s.editTitle') : t('adm.s.newTitle')}
      footer={
        <Button size="lg" fullWidth onClick={submit} loading={saving}>
          {story ? t('common.save') : t('common.add')}
        </Button>
      }
    >
      <div className="space-y-4">
        <Input label={t('adm.s.title')} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Aksiyalar" maxLength={80} />
        <Input label={t('adm.s.titleRu')} value={form.ruTitle} onChange={(e) => set('ruTitle', e.target.value)} placeholder="Акции" maxLength={80} />

        <div>
          <p className="mb-2 pl-1 text-[13px] font-semibold text-muted">{t('adm.s.type')}</p>
          <div className="flex flex-wrap gap-2">
            {TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => set('type', type)}
                className={cn('chip h-9', form.type === type ? 'bg-gold text-brand-900' : 'bg-white/[0.06] text-cream ring-1 ring-white/10')}
              >
                {t(`adm.s.type.${type}`)}
              </button>
            ))}
          </div>
        </div>

        <ImagePicker value={form.cover} onChange={(url) => set('cover', url)} label={t('adm.s.cover')} preferGroup="story" round />

        <div className="space-y-3">
          <p className="pl-1 text-[13px] font-semibold text-muted">{t('adm.s.slides', { n: form.slides.length })}</p>
          {form.slides.map((slide, index) => (
            <div key={index} className="space-y-3 rounded-2xl bg-white/[0.03] p-3 ring-1 ring-white/10">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold">{t('adm.s.slideN', { n: index + 1 })}</span>
                {form.slides.length > 1 && (
                  <button
                    type="button"
                    onClick={() => set('slides', form.slides.filter((_, i) => i !== index))}
                    aria-label={t('adm.s.removeSlide')}
                    className="grid h-8 w-8 place-items-center rounded-full bg-hot/10 text-hot-soft"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <ImagePicker
                value={slide.image}
                onChange={(url) => setSlide(index, { image: url })}
                label={t('adm.s.slideImage')}
                preferGroup={form.type === 'review' ? 'review' : 'story'}
              />
              <Input label={t('adm.s.slideTitle')} value={slide.title ?? ''} onChange={(e) => setSlide(index, { title: e.target.value })} maxLength={120} />
              <Textarea label={t('adm.s.slideText')} value={slide.text ?? ''} onChange={(e) => setSlide(index, { text: e.target.value })} rows={2} maxLength={400} />
              <Input label={t('adm.s.slideTitleRu')} value={slide.ruTitle} onChange={(e) => setSlide(index, { ruTitle: e.target.value })} maxLength={120} />
              <Textarea label={t('adm.s.slideTextRu')} value={slide.ruText} onChange={(e) => setSlide(index, { ruText: e.target.value })} rows={2} maxLength={400} />
            </div>
          ))}
          {form.slides.length < 10 && (
            <Button
              variant="secondary"
              fullWidth
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => set('slides', [...form.slides, emptySlide()])}
            >
              {t('adm.s.addSlide')}
            </Button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input label={t('adm.s.btnText')} value={form.buttonText} onChange={(e) => set('buttonText', e.target.value)} placeholder="Menyuni ko'rish" />
          <Input
            label={t('adm.s.btnLink')}
            value={form.buttonLink}
            onChange={(e) => set('buttonLink', e.target.value)}
            placeholder="/catalog?filter=combo"
            autoCapitalize="off"
          />
        </div>
        <Input label={t('adm.s.btnTextRu')} value={form.ruButtonText} onChange={(e) => set('ruButtonText', e.target.value)} placeholder="Смотреть меню" />
        <Input label={t('adm.sortOrder')} value={form.sortOrder} inputMode="numeric" onChange={(e) => set('sortOrder', e.target.value)} />

        <div className="flex items-center justify-between rounded-2xl bg-white/[0.03] p-3 ring-1 ring-white/10">
          <div>
            <p className="text-sm font-bold">{t('adm.active')}</p>
            <p className="text-xs text-muted">{t('adm.s.activeHint')}</p>
          </div>
          <Switch checked={form.isActive} onChange={(v) => set('isActive', v)} label={t('adm.active')} />
        </div>
      </div>
    </BottomSheet>
  );
}

export function AdminStories() {
  const { t, lang } = useT();
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Story | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { stories: list } = await api.admin.getStories();
      setStories(list);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openForm = (story: Story | null) => {
    setEditing(story);
    setFormOpen(true);
  };

  const handleSaved = (saved: Story) =>
    setStories((prev) => (prev.some((s) => s.id === saved.id) ? prev.map((s) => (s.id === saved.id ? saved : s)) : [...prev, saved]));

  const toggleActive = async (story: Story, isActive: boolean) => {
    setStories((prev) => prev.map((s) => (s.id === story.id ? { ...s, isActive } : s)));
    try {
      await api.admin.updateStory(story.id, { isActive });
      invalidateCache('stories');
    } catch (err) {
      setStories((prev) => prev.map((s) => (s.id === story.id ? { ...s, isActive: !isActive } : s)));
      toast.error((err as Error).message);
    }
  };

  const remove = async (story: Story) => {
    const ok = await confirmDialog(t('adm.s.deleteConfirm', { title: localizeStory(story, lang).title }));
    if (!ok) return;
    try {
      await api.admin.deleteStory(story.id);
      setStories((prev) => prev.filter((s) => s.id !== story.id));
      invalidateCache('stories');
      toast.success(t('adm.s.deleted'));
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="space-y-3">
      <Button fullWidth size="lg" leftIcon={<Plus className="h-5 w-5" />} onClick={() => openForm(null)}>
        {t('adm.s.add')}
      </Button>

      {loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton h-20 rounded-3xl" />
          ))}
        </div>
      ) : (
        <ul className="space-y-2.5">
          <AnimatePresence initial={false}>
            {stories.map((story) => (
              <motion.li
                key={story.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -40 }}
                className={cn('flex items-center gap-3 rounded-3xl bg-brand-800/80 p-3 ring-1 ring-white/[0.06]', !story.isActive && 'opacity-60')}
              >
                <span className="shrink-0 rounded-full bg-story-ring p-[2px]">
                  <SafeImage
                    src={story.cover}
                    fallback={FALLBACK_IMAGES.story}
                    alt={localizeStory(story, lang).title}
                    className="h-14 w-14 rounded-full object-cover ring-2 ring-brand-900"
                  />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{localizeStory(story, lang).title}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline">{t(`adm.s.type.${story.type}`)}</Badge>
                    <span className="text-xs text-muted">{t('adm.s.slidesCount', { n: story.slides.length })}</span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <Switch checked={story.isActive} onChange={(v) => void toggleActive(story, v)} label={t('adm.active')} />
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openForm(story)}
                      aria-label={t('adm.edit')}
                      className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.06] ring-1 ring-white/10"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void remove(story)}
                      aria-label={t('adm.delete')}
                      className="grid h-9 w-9 place-items-center rounded-xl bg-hot/10 text-hot-soft ring-1 ring-hot/30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
          {stories.length === 0 && <li className="py-8 text-center text-sm text-muted">{t('adm.s.empty')}</li>}
        </ul>
      )}

      <StoryForm story={editing} open={formOpen} onClose={() => setFormOpen(false)} onSaved={handleSaved} />
    </div>
  );
}
