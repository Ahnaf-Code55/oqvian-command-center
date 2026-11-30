"use client";

import { memo, startTransition, useEffect, useId, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { peekGlassMaps, scheduleGlassMaps, type GlassMaps } from "@/lib/liquid-glass";
import { cn } from "@/lib/utils";

let chromiumCached: boolean | null = null;
function isChromium() {
  if (chromiumCached !== null) return chromiumCached;
  if (typeof navigator === "undefined") return false;
  chromiumCached = /Chrome\/|Chromium\/|Edg\//.test(navigator.userAgent);
  return chromiumCached;
}

/**
 * A lens of real Liquid Glass: refraction through a Snell's-law displacement map,
 * a rim specular and a frosted tint. Give it the size it will have (`w`, `h`);
 * browsers without SVG backdrop filters fall back to blur and saturation.
 */
export const LiquidGlass = memo(function LiquidGlass({
  w,
  h,
  radius,
  bezel,
  ior = 1.5,
  thickness,
  blur = 0.6,
  magnify = 0.3,
  motionKey,
  className,
  style,
  children,
}: {
  w: number;
  h: number;
  radius?: number;
  bezel?: number;
  ior?: number;
  thickness?: number;
  blur?: number;
  magnify?: number;
  /** Change this value when the lens moves: it bends light harder and squashes/stretches in flight. */
  motionKey?: string | number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  const id = "lg" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const r = radius ?? Math.min(w, h) / 2;
  const b = bezel ?? Math.max(4, Math.min(r, Math.min(w, h) / 2) * 0.85);
  const t = thickness ?? Math.max(6, b * 1.1);
  const rw = Math.round(w);
  const rh = Math.round(h);
  const opts = useMemo(
    () => ({ w: rw, h: rh, radius: r, bezel: b, ior, thickness: t, magnify }),
    [rw, rh, r, b, ior, t, magnify],
  );
  const cachedMaps = useMemo(() => peekGlassMaps(opts), [opts]);
  const [asyncMaps, setAsyncMaps] = useState<GlassMaps | null>(null);
  const maps = cachedMaps ?? asyncMaps;

  // Defer cold canvas + PNG map generation past route transition & into idle time so paint is never blocked.
  useEffect(() => {
    if (cachedMaps || !isChromium()) return;
    let cancelIdle: (() => void) | undefined;
    const delay = setTimeout(() => {
      cancelIdle = scheduleGlassMaps(opts, (computed) => {
        if (computed) startTransition(() => setAsyncMaps(computed));
      });
    }, 240);
    return () => {
      clearTimeout(delay);
      cancelIdle?.();
    };
  }, [cachedMaps, opts]);

  const refract = Boolean(maps && isChromium());
  const elRef = useRef<HTMLDivElement>(null);
  const dispRef = useRef<SVGFEDisplacementMapElement>(null);
  const prevMotionRef = useRef(motionKey);
  const mapsRef = useRef(maps);
  mapsRef.current = maps;

  // Each move: refraction swells mid-flight and the lens squashes and stretches like a drop of glass.
  useEffect(() => {
    if (prevMotionRef.current === motionKey) return;
    prevMotionRef.current = motionKey;

    const el = elRef.current;
    const currentMaps = mapsRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const dur = 520;
    const anim = el.animate(
      [
        { scale: "1 1" },
        { scale: "1.22 0.88", offset: 0.3 },
        { scale: "0.97 1.06", offset: 0.65 },
        { scale: "1 1" },
      ],
      { duration: dur, easing: "cubic-bezier(0.3, 0.7, 0.4, 1)" },
    );

    const disp = dispRef.current;
    let raf = 0;
    if (currentMaps && disp) {
      const base = currentMaps.scale;
      const t0 = performance.now();
      let lastUpdate = t0 + 90;
      const tick = (now: number) => {
        const p = Math.min(1, Math.max(0, (now - t0) / dur));
        // Defer SVG filter attribute mutations past route commit (~150ms) and throttle to ~16fps
        if ((now - lastUpdate >= 60 && now - t0 >= 120) || p >= 1) {
          lastUpdate = now;
          disp.setAttribute("scale", String(base * (1 + 1.6 * Math.sin(Math.PI * p))));
        }
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => {
        cancelAnimationFrame(raf);
        anim.cancel();
        disp.setAttribute("scale", String(base));
      };
    }

    return () => {
      anim.cancel();
    };
  }, [motionKey]);

  return (
    <div
      ref={elRef}
      className={cn("lg-surface", className)}
      style={{
        borderRadius: r,
        ...(refract ? { backdropFilter: `url(#${id}) brightness(1.06)`, WebkitBackdropFilter: `url(#${id}) brightness(1.06)` } : null),
        ...style,
      }}
    >
      {refract && maps && (
        <svg aria-hidden width="0" height="0" style={{ position: "absolute" }}>
          <filter id={id} x="0" y="0" width={rw} height={rh} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="soft" />
            <feImage href={maps.disp} x="0" y="0" width={rw} height={rh} preserveAspectRatio="none" result="dm" />
            <feDisplacementMap ref={dispRef} in="soft" in2="dm" scale={maps.scale} xChannelSelector="R" yChannelSelector="G" result="refr" />
            <feColorMatrix in="refr" type="saturate" values="1.5" result="sat" />
            <feImage href={maps.shade} x="0" y="0" width={rw} height={rh} preserveAspectRatio="none" result="sh" />
            <feBlend in="sh" in2="sat" mode="normal" result="shaded" />
            <feImage href={maps.spec} x="0" y="0" width={rw} height={rh} preserveAspectRatio="none" result="sp" />
            <feBlend in="sp" in2="shaded" mode="normal" />
          </filter>
        </svg>
      )}
      {children}
    </div>
  );
});
