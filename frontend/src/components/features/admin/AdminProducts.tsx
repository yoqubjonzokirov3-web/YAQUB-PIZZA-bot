'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { SafeImage } from '@/components/ui/SafeImage';
import { Switch } from '@/components/ui/Switch';
import { Rich } from '@/components/ui/Rich';
import { toast } from '@/components/ui/Toast';
import { useT } from '@/hooks/useT';
import { api, invalidateCache, type ProductPayload } from '@/lib/api';
import { CATEGORY_LABELS, DEFAULT_PIZZA_SIZES, TAG_LABELS } from '@/lib/constants';
import { localizeProduct } from '@/lib/i18n';
import { fallbackFor } from '@/lib/images';
import { confirmDialog, haptic } from '@/lib/telegram';
import type { Category, Product, ProductTag } from '@/lib/types';
import { cn, formatPrice } from '@/lib/utils';
import { ImagePicker } from './ImagePicker';

const CATEGORIES = Object.keys(CATEGORY_LABELS) as Category[];
const TAGS = Object.keys(TAG_LABELS) as ProductTag[];

interface FormState {
  name: string;
  description: string;
  category: Category;
  tags: ProductTag[];
  image: string;
  price: string;
  oldPrice: string;
  useSizes: boolean;
  sizes: { size: string; price: string }[];
  weight: string;
  rating: string;
  sortOrder: string;
  ingredients: string;
  benefits: string;
  isActive: boolean;
  isPopular: boolean;
  isOrderBump: boolean;
  ruName: string;
  ruDescription: string;
  ruIngredients: string;
  ruBenefits: string;
  ruWeight: string;
}

const digits = (value: string) => value.replace(/[^\d]/g, '');
const toNumber = (value: string) => Number(digits(value)) || 0;
const roundTo = (value: number, step = 1000) => Math.round(value / step) * step;

function defaultSizes(price: number) {
  return DEFAULT_PIZZA_SIZES.map((size, index) => ({
    size: String(size),
    price: String(price > 0 ? roundTo(price * [0.8, 1, 1.25][index]) : ''),
  }));
}

function toForm(product?: Product | null): FormState {
  if (!product) {
    return {
      name: '',
      description: '',
      category: 'pizza',
      tags: [],
      image: '',
      price: '',
      oldPrice: '',
      useSizes: true,
      sizes: defaultSizes(0),
      weight: '',
      rating: '4.8',
      sortOrder: '0',
      ingredients: '',
      benefits: '',
      isActive: true,
      isPopular: false,
      isOrderBump: false,
      ruName: '',
      ruDescription: '',
      ruIngredients: '',
      ruBenefits: '',
      ruWeight: '',
    };
  }
  const ru = product.translations?.ru ?? {};
  return {
    name: product.name,
    description: product.description,
    category: product.category,
    tags: product.tags,
    image: product.image,
    price: String(product.price),
    oldPrice: product.oldPrice ? String(product.oldPrice) : '',
    useSizes: product.sizes.length > 0,
    sizes: product.sizes.length > 0 ? product.sizes.map((s) => ({ size: String(s.size), price: String(s.price) })) : defaultSizes(product.price),
    weight: product.weight ?? '',
    rating: String(product.rating ?? 4.8),
    sortOrder: String(product.sortOrder ?? 0),
    ingredients: product.ingredients.join('\n'),
    benefits: product.benefits.join('\n'),
    isActive: product.isActive,
    isPopular: product.isPopular,
    isOrderBump: product.isOrderBump,
    ruName: ru.name ?? '',
    ruDescription: ru.description ?? '',
    ruIngredients: (ru.ingredients ?? []).join('\n'),
    ruBenefits: (ru.benefits ?? []).join('\n'),
    ruWeight: ru.weight ?? '',
  };
}

function toPayload(form: FormState): ProductPayload {
  const sizes = form.useSizes
    ? form.sizes.map((s) => ({ size: toNumber(s.size), price: toNumber(s.price) })).filter((s) => s.size > 0 && s.price > 0)
    : [];
  const middle = sizes[Math.floor((sizes.length - 1) / 2)];
  const price = sizes.length > 0 && middle ? middle.price : toNumber(form.price);
  const lines = (value: string) =>
    value
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);

  return {
    name: form.name.trim(),
    description: form.description.trim(),
    category: form.category,
    tags: form.tags,
    image: form.image.trim(),
    price,
    oldPrice: form.oldPrice ? toNumber(form.oldPrice) : null,
    sizes,
    weight: form.weight.trim() || null,
    rating: Number(form.rating) || 4.8,
    sortOrder: Number(form.sortOrder) || 0,
    ingredients: lines(form.ingredients),
    benefits: lines(form.benefits),
    isActive: form.isActive,
    isPopular: form.isPopular,
    isOrderBump: form.isOrderBump,
    translations: {
      ru: {
        name: form.ruName.trim(),
        description: form.ruDescription.trim(),
        ingredients: lines(form.ruIngredients),
        benefits: lines(form.ruBenefits),
        weight: form.ruWeight.trim() || null,
      },
    },
  };
}

function ToggleRow({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div>
        <p className="text-sm font-bold">{label}</p>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

function ProductForm({ product, open, onClose, onSaved }: { product: Product | null; open: boolean; onClose: () => void; onSaved: (p: Product) => void }) {
  const { t } = useT();
  const [form, setForm] = useState<FormState>(() => toForm(product));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setForm(toForm(product));
  }, [open, product]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async () => {
    const payload = toPayload(form);
    if (!payload.name) return toast.error(t('adm.p.errName'));
    if (!payload.image) return toast.error(t('adm.p.errImage'));
    if (!payload.price || payload.price <= 0) return toast.error(t('adm.p.errPrice'));

    setSaving(true);
    try {
      const { product: saved } = product ? await api.admin.updateProduct(product.id, payload) : await api.admin.createProduct(payload);
      invalidateCache('products');
      invalidateCache('popular');
      invalidateCache('order-bump');
      haptic.notification('success');
      toast.success(product ? t('adm.p.updated') : t('adm.p.created'));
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
      title={product ? t('adm.p.editTitle') : t('adm.p.newTitle')}
      footer={
        <Button size="lg" fullWidth onClick={submit} loading={saving}>
          {product ? t('common.save') : t('common.add')}
        </Button>
      }
    >
      <div className="space-y-4">
        <ImagePicker
          value={form.image}
          onChange={(url) => set('image', url)}
          label={t('adm.p.image')}
          preferGroup={form.category === 'pizza' ? 'pizza' : form.category}
        />

        <Input label={t('adm.p.name')} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder={t('adm.p.namePh')} />
        <Textarea label={t('adm.p.desc')} value={form.description} onChange={(e) => set('description', e.target.value)} rows={3} />

        <div>
          <p className="mb-2 pl-1 text-[13px] font-semibold text-muted">{t('adm.p.category')}</p>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  set('category', c);
                  if (c !== 'pizza') set('useSizes', false);
                }}
                className={cn('chip h-9', form.category === c ? 'bg-gold text-brand-900' : 'bg-white/[0.06] text-cream ring-1 ring-white/10')}
              >
                {t(`category.${c}`)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 pl-1 text-[13px] font-semibold text-muted">{t('adm.p.tags')}</p>
          <div className="flex flex-wrap gap-2">
            {TAGS.map((tag) => {
              const active = form.tags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => set('tags', active ? form.tags.filter((x) => x !== tag) : [...form.tags, tag])}
                  className={cn('chip h-9', active ? 'bg-gold text-brand-900' : 'bg-white/[0.06] text-cream ring-1 ring-white/10')}
                >
                  {t(`tag.${tag}`)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-white/[0.03] p-3 ring-1 ring-white/10">
          <ToggleRow
            label={t('adm.p.sizes')}
            hint={t('adm.p.sizesHint')}
            checked={form.useSizes}
            onChange={(v) => {
              set('useSizes', v);
              if (v && form.sizes.every((s) => !toNumber(s.price))) set('sizes', defaultSizes(toNumber(form.price)));
            }}
          />
          {form.useSizes ? (
            <div className="mt-2 space-y-2">
              {form.sizes.map((s, index) => (
                <div key={index} className="flex items-end gap-2">
                  <Input
                    label={index === 0 ? t('adm.p.cm') : undefined}
                    value={s.size}
                    inputMode="numeric"
                    onChange={(e) => set('sizes', form.sizes.map((x, i) => (i === index ? { ...x, size: digits(e.target.value) } : x)))}
                    wrapperClassName="w-20"
                  />
                  <Input
                    label={index === 0 ? t('adm.p.price') : undefined}
                    value={s.price}
                    inputMode="numeric"
                    onChange={(e) => set('sizes', form.sizes.map((x, i) => (i === index ? { ...x, price: digits(e.target.value) } : x)))}
                    wrapperClassName="flex-1"
                  />
                </div>
              ))}
              <p className="pl-1 text-xs text-muted">{t('adm.p.middleHint')}</p>
            </div>
          ) : (
            <Input
              label={t('adm.p.price')}
              value={form.price}
              inputMode="numeric"
              onChange={(e) => set('price', digits(e.target.value))}
              placeholder="85000"
              wrapperClassName="mt-2"
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label={t('adm.p.oldPrice')}
            value={form.oldPrice}
            inputMode="numeric"
            onChange={(e) => set('oldPrice', digits(e.target.value))}
            placeholder="99000"
            hint={form.useSizes ? t('adm.p.oldPriceHint') : undefined}
          />
          <Input label={t('adm.p.weight')} value={form.weight} onChange={(e) => set('weight', e.target.value)} placeholder={t('adm.p.weightPh')} />
          <Input label={t('adm.p.rating')} value={form.rating} inputMode="decimal" onChange={(e) => set('rating', e.target.value)} />
          <Input label={t('adm.sortOrder')} value={form.sortOrder} inputMode="numeric" onChange={(e) => set('sortOrder', e.target.value)} />
        </div>
        <p className="-mt-1 rounded-xl bg-gold/10 px-3 py-2 text-xs leading-relaxed text-gold/90 ring-1 ring-gold/20">
          <Rich text={t('adm.p.promoNote')} />
        </p>

        <Textarea
          label={t('adm.p.ingredients')}
          value={form.ingredients}
          onChange={(e) => set('ingredients', e.target.value)}
          rows={4}
          placeholder={'Pepperoni\nMotsarella\nPomidor sousi'}
        />
        <Textarea
          label={t('adm.p.benefits')}
          value={form.benefits}
          onChange={(e) => set('benefits', e.target.value)}
          rows={3}
          placeholder={"Tosh pechda pishiriladi\nEng ko'p buyurtma qilinadigan"}
        />

        {/* Ruscha tarjima — Mini App'da RU tanlangan mijozlarga ko'rinadi */}
        <div className="space-y-3 rounded-2xl bg-white/[0.03] p-3 ring-1 ring-white/10">
          <div>
            <p className="text-sm font-bold">{t('adm.p.ruTitle')}</p>
            <p className="text-xs text-muted">{t('adm.p.ruHint')}</p>
          </div>
          <Input label={t('adm.p.ruName')} value={form.ruName} onChange={(e) => set('ruName', e.target.value)} placeholder="Пепперони Классик" />
          <Textarea label={t('adm.p.ruDesc')} value={form.ruDescription} onChange={(e) => set('ruDescription', e.target.value)} rows={3} />
          <Textarea
            label={t('adm.p.ruIngredients')}
            value={form.ruIngredients}
            onChange={(e) => set('ruIngredients', e.target.value)}
            rows={3}
            placeholder={'Пепперони\nМоцарелла'}
          />
          <Textarea label={t('adm.p.ruBenefits')} value={form.ruBenefits} onChange={(e) => set('ruBenefits', e.target.value)} rows={2} />
          <Input label={t('adm.p.ruWeight')} value={form.ruWeight} onChange={(e) => set('ruWeight', e.target.value)} placeholder="1.5 л, 8 шт." />
        </div>

        <div className="divide-y divide-white/[0.06] rounded-2xl bg-white/[0.03] px-3 ring-1 ring-white/10">
          <ToggleRow label={t('adm.p.active')} checked={form.isActive} onChange={(v) => set('isActive', v)} />
          <ToggleRow label={t('adm.p.popular')} hint={t('adm.p.popularHint')} checked={form.isPopular} onChange={(v) => set('isPopular', v)} />
          <ToggleRow
            label={t('adm.p.bump')}
            hint={t('adm.p.bumpHint')}
            checked={form.isOrderBump}
            onChange={(v) => set('isOrderBump', v)}
          />
        </div>
      </div>
    </BottomSheet>
  );
}

export function AdminProducts() {
  const { t, lang } = useT();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [editing, setEditing] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { products: list } = await api.admin.getProducts();
      setProducts(list);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = (p: Product) => !q || [p.name, p.translations?.ru?.name].some((n) => n && n.toLowerCase().includes(q));
    return products.filter((p) => (category === 'all' || p.category === category) && matches(p));
  }, [products, query, category]);

  const openForm = (product: Product | null) => {
    setEditing(product);
    setFormOpen(true);
  };

  const handleSaved = (saved: Product) => {
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      const next = exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [...prev, saved];
      return saved.isOrderBump ? next.map((p) => (p.id === saved.id ? p : { ...p, isOrderBump: false })) : next;
    });
  };

  const toggleActive = async (product: Product, isActive: boolean) => {
    setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, isActive } : p)));
    try {
      await api.admin.updateProduct(product.id, { isActive });
      invalidateCache('products');
      invalidateCache('popular');
    } catch (err) {
      setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, isActive: !isActive } : p)));
      toast.error((err as Error).message);
    }
  };

  const remove = async (product: Product) => {
    const ok = await confirmDialog(t('adm.p.deleteConfirm', { name: localizeProduct(product, lang).name }));
    if (!ok) return;
    try {
      await api.admin.deleteProduct(product.id);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      invalidateCache('products');
      invalidateCache('popular');
      haptic.notification('success');
      toast.success(t('adm.p.deleted'));
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('adm.p.search')}
          icon={<Search className="h-[18px] w-[18px]" />}
          wrapperClassName="flex-1"
        />
        <Button className="h-12 w-12 shrink-0 px-0" onClick={() => openForm(null)} aria-label={t('adm.p.newTitle')}>
          <Plus className="h-6 w-6" strokeWidth={2.6} />
        </Button>
      </div>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {(['all', ...CATEGORIES] as const).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={cn('chip h-9', category === c ? 'bg-gold text-brand-900' : 'bg-white/[0.06] text-cream ring-1 ring-white/10')}
          >
            {c === 'all' ? t('adm.p.all', { n: products.length }) : `${t(`category.${c}`)} (${products.filter((p) => p.category === c).length})`}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-[88px] rounded-3xl" />
          ))}
        </div>
      ) : (
        <ul className="space-y-2.5">
          <AnimatePresence initial={false}>
            {filtered.map((product) => (
              <motion.li
                key={product.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -40 }}
                className={cn('flex items-center gap-3 rounded-3xl bg-brand-800/80 p-2.5 ring-1 ring-white/[0.06]', !product.isActive && 'opacity-60')}
              >
                <SafeImage
                  src={product.image}
                  fallback={fallbackFor(product.category)}
                  alt={localizeProduct(product, lang).name}
                  className="h-16 w-16 shrink-0 rounded-2xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{localizeProduct(product, lang).name}</p>
                  <p className="text-xs text-muted">
                    {t(`category.${product.category}`)}
                    {product.sizes.length > 0 && ` · ${product.sizes.map((s) => s.size).join('/')} ${t('common.cm')}`}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5">
                    <span className="whitespace-nowrap text-sm font-extrabold text-hot">{formatPrice(product.price)}</span>
                    {product.oldPrice && <span className="whitespace-nowrap text-[11px] text-muted line-through">{formatPrice(product.oldPrice)}</span>}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {product.isPopular && <Badge variant="gold">TOP</Badge>}
                    {product.isOrderBump && <Badge variant="hot">Order bump</Badge>}
                    {!product.isActive && <Badge variant="muted">{t('adm.inactive')}</Badge>}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <Switch checked={product.isActive} onChange={(v) => void toggleActive(product, v)} label={t('adm.active')} />
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openForm(product)}
                      aria-label={t('adm.edit')}
                      className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.06] text-cream ring-1 ring-white/10"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void remove(product)}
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
          {filtered.length === 0 && <li className="py-8 text-center text-sm text-muted">{t('adm.p.notFound')}</li>}
        </ul>
      )}

      <ProductForm product={editing} open={formOpen} onClose={() => setFormOpen(false)} onSaved={handleSaved} />
    </div>
  );
}
