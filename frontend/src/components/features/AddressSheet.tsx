'use client';

import { useEffect, useState } from 'react';
import { Briefcase, Check, Home, MapPin } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Input';
import { Switch } from '@/components/ui/Switch';
import { toast } from '@/components/ui/Toast';
import { useTelegram } from '@/hooks/useTelegram';
import { useT } from '@/hooks/useT';
import { api } from '@/lib/api';
import type { TKey } from '@/lib/i18n';
import { haptic } from '@/lib/telegram';
import type { LatLng, SavedAddress } from '@/lib/types';
import { cn, uid } from '@/lib/utils';
import { useCartStore } from '@/store/cartStore';
import { MapPicker } from './MapPicker';

// Bazada o'zbekcha qiymat saqlanadi (belgi tanlash uchun), ekranda — tarjima
const LABELS = ['Uy', 'Ish', 'Boshqa'] as const;

/** Saqlangan manzil yorlig'ini tarjima qilish (foydalanuvchi o'zi yozgan yorliq — o'zgarmaydi) */
export function addressLabelText(label: string, t: (key: TKey) => string): string {
  return (LABELS as readonly string[]).includes(label) ? t(`address.label.${label as (typeof LABELS)[number]}`) : label;
}

function LabelIcon({ label }: { label: string }) {
  if (label === 'Uy') return <Home className="h-[18px] w-[18px] text-gold" />;
  if (label === 'Ish') return <Briefcase className="h-[18px] w-[18px] text-gold" />;
  return <MapPin className="h-[18px] w-[18px] text-gold" />;
}

interface AddressSheetProps {
  open: boolean;
  onClose: () => void;
}

/** Yetkazish manzilini tanlash / qo'shish (Header va Profil sahifasidan ochiladi) */
export function AddressSheet({ open, onClose }: AddressSheetProps) {
  const { t } = useT();
  const { user, setUser } = useTelegram();
  const address = useCartStore((s) => s.address);
  const location = useCartStore((s) => s.location);
  const setDelivery = useCartStore((s) => s.setDelivery);

  const [text, setText] = useState(address);
  const [point, setPoint] = useState<LatLng | null>(location);
  const [label, setLabel] = useState<string>('Uy');
  const [saveToProfile, setSaveToProfile] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setText(address);
      setPoint(location);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const saved = user?.addresses ?? [];

  const pickSaved = (item: SavedAddress) => {
    haptic.selection();
    setDelivery({ address: item.address, location: item.location });
    toast.success(t('address.picked', { label: addressLabelText(item.label, t) }));
    onClose();
    api
      .updateMe({ address: item.address, location: item.location })
      .then(({ user: updated }) => setUser(updated))
      .catch(() => undefined);
  };

  const save = async () => {
    const trimmed = text.trim();
    if (trimmed.length < 3) {
      haptic.notification('error');
      toast.error(t('address.tooShort'));
      return;
    }

    setDelivery({ address: trimmed, location: point });

    if (user) {
      setSaving(true);
      try {
        const exists = saved.some((a) => a.address.toLowerCase() === trimmed.toLowerCase());
        const addresses =
          saveToProfile && !exists ? [{ id: uid(), label, address: trimmed, location: point }, ...saved].slice(0, 10) : saved;
        const { user: updated } = await api.updateMe({ address: trimmed, location: point, addresses });
        setUser(updated);
      } catch (err) {
        toast.error((err as Error).message);
      } finally {
        setSaving(false);
      }
    }

    haptic.notification('success');
    toast.success(t('address.savedToast'));
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('address.title')}
      footer={
        <Button size="lg" fullWidth onClick={save} loading={saving}>
          {t('address.save')}
        </Button>
      }
    >
      {saved.length > 0 && (
        <div className="mb-5">
          <p className="mb-2 pl-1 text-[13px] font-semibold text-muted">{t('address.saved')}</p>
          <div className="space-y-2">
            {saved.map((item) => {
              const active = item.address === address;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => pickSaved(item)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-2xl p-3 text-left ring-1 transition',
                    active ? 'bg-gold/10 ring-gold/50' : 'bg-white/[0.04] ring-white/10 hover:bg-white/[0.07]'
                  )}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.06]">
                    <LabelIcon label={item.label} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">{addressLabelText(item.label, t)}</span>
                    <span className="block truncate text-xs text-muted">{item.address}</span>
                  </span>
                  {active && <Check className="h-5 w-5 shrink-0 text-gold" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-4">
        <Textarea
          label={t('address.label')}
          placeholder={t('address.placeholder')}
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={3}
        />

        <div>
          <p className="mb-2 pl-1 text-[13px] font-semibold text-muted">{t('address.location')}</p>
          <MapPicker value={point} onChange={setPoint} botLocation={user?.location ?? null} />
        </div>

        {user && (
          <div className="space-y-3 rounded-2xl bg-white/[0.04] p-3 ring-1 ring-white/10">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold">{t('address.toProfile')}</p>
                <p className="text-xs text-muted">{t('address.toProfileHint')}</p>
              </div>
              <Switch checked={saveToProfile} onChange={setSaveToProfile} label={t('address.toProfile')} />
            </div>
            {saveToProfile && (
              <div className="flex gap-2">
                {LABELS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setLabel(item)}
                    className={cn('chip h-9', label === item ? 'bg-gold text-brand-900' : 'bg-white/[0.06] text-cream ring-1 ring-white/10')}
                  >
                    <LabelIcon label={item} />
                    {addressLabelText(item, t)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
