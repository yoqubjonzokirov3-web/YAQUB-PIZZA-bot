'use client';

import { useT } from '@/hooks/useT';

/**
 * Mini App yuklanish ekrani: pitsa 8 bo'lakdan soat yo'nalishida yig'iladi,
 * so'ng teskari tartibda bittadan "olinadi" (3.2 s sikl).
 * Sof CSS — JavaScript yuklanishini kutmasdan, sahifa ochilishi bilan animatsiya boshlanadi.
 */

const SLICES = 8;
const CYCLE_S = 3.2;
const STEP = 100 / (SLICES * 2); // 6.25% = 200 ms
const PIZZA_IMAGE = '/images/loader-pizza.jpg';

const point = (deg: number, r = 72) => {
  const rad = (deg * Math.PI) / 180;
  return `${(50 + r * Math.sin(rad)).toFixed(2)}% ${(50 - r * Math.cos(rad)).toFixed(2)}%`;
};

const slices = Array.from({ length: SLICES }, (_, k) => {
  const start = -45 + k * 45; // 10:30 dan soat yo'nalishida
  const mid = ((start + 22.5) * Math.PI) / 180;
  return {
    k,
    clip: `polygon(50% 50%, ${point(start + 0.8)}, ${point(start + 22.5)}, ${point(start + 44.2)})`,
    dx: Math.sin(mid),
    dy: -Math.cos(mid),
  };
});

const keyframes = slices
  .filter((s) => s.k > 0)
  .map(({ k, dx, dy }) => {
    const s = k * STEP;
    const e = (SLICES * 2 - k) * STEP;
    const inT = `translate(${(dx * 18).toFixed(1)}px, ${(dy * 18).toFixed(1)}px) scale(.9)`;
    const outT = `translate(${(dx * 24).toFixed(1)}px, ${(dy * 24).toFixed(1)}px) scale(.92)`;
    return `@keyframes ypSlice${k}{0%,${s}%{opacity:0;transform:${inT}}${(s + 3.5).toFixed(2)}%,${e}%{opacity:1;transform:none}${(e + 3.5).toFixed(2)}%,100%{opacity:0;transform:${outT}}}`;
  })
  .join('');

const css = `${keyframes}
@keyframes ypDots{0%,20%{opacity:.2}50%{opacity:1}100%{opacity:.2}}
@keyframes ypGlow{0%,100%{opacity:.45;transform:scale(.92)}50%{opacity:.8;transform:scale(1.04)}}
.yp-dot{animation:ypDots 1.2s infinite}
.yp-dot:nth-child(2){animation-delay:.2s}
.yp-dot:nth-child(3){animation-delay:.4s}
@media (prefers-reduced-motion: reduce){.yp-slice,.yp-glow,.yp-dot{animation:none!important;opacity:1!important;transform:none!important}}`;

export function Splash() {
  const { t } = useT();
  return (
    <div
      className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col items-center justify-center bg-brand-950 bg-brand-radial"
      role="status"
      aria-label={t('common.loading')}
    >
      <style dangerouslySetInnerHTML={{ __html: css }} />

      <div className="relative h-[220px] w-[220px]">
        {/* Iliq nur va soya */}
        <div
          className="yp-glow absolute -inset-6 rounded-full bg-gold/25 blur-3xl"
          style={{ animation: `ypGlow ${CYCLE_S}s ease-in-out infinite` }}
        />
        <div className="absolute inset-x-6 -bottom-5 h-6 rounded-[50%] bg-black/50 blur-md" />

        {slices.map(({ k, clip }) => (
          <div
            key={k}
            className="yp-slice absolute inset-0"
            style={{
              clipPath: clip,
              WebkitClipPath: clip,
              animation: k > 0 ? `ypSlice${k} ${CYCLE_S}s cubic-bezier(.2,.8,.2,1) infinite` : undefined,
            }}
          >
            <div
              className="absolute inset-0 rounded-full shadow-[0_10px_30px_-8px_rgba(0,0,0,.7)]"
              style={{
                backgroundImage: `url(${PIZZA_IMAGE})`,
                backgroundSize: '106%',
                backgroundPosition: 'center',
              }}
            />
          </div>
        ))}
      </div>

      <p className="mt-10 text-2xl font-extrabold tracking-tight">
        Yaqub <span className="text-gold">Pizza</span>
      </p>
      <p className="mt-1.5 text-sm font-medium text-muted">
        {t('splash.text')}
        <span className="yp-dot">.</span>
        <span className="yp-dot">.</span>
        <span className="yp-dot">.</span>
      </p>
    </div>
  );
}
