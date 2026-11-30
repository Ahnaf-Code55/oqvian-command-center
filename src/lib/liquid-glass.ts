/**
 * Physically based Liquid Glass refraction, after the method in
 * "Liquid Glass in the Browser: Refraction with CSS and SVG" (kube.io):
 *  - the glass edge is a convex squircle height profile,
 *  - each edge pixel refracts a vertical ray through Snell's law (n = ior),
 *  - the lateral shift is baked into a displacement map (R = dx, G = dy),
 *  - a rim-lit specular map is rendered from the surface normal.
 * Both maps feed an SVG filter used as `backdrop-filter: url(#id)` (Chromium).
 */
export type GlassMaps = { disp: string; spec: string; shade: string; scale: number };
export type GlassOpts = { w: number; h: number; radius: number; bezel: number; ior: number; thickness: number; magnify: number };

const cache = new Map<string, GlassMaps>();
let scratchDisp: HTMLCanvasElement | null = null;
let scratchSpec: HTMLCanvasElement | null = null;
let scratchShade: HTMLCanvasElement | null = null;

/** Convex squircle: height (0..1) at normalised distance x (0..1) into the bezel. */
const surface = (x: number) => Math.pow(1 - Math.pow(1 - x, 4), 0.25);

function normalizeOpts(o: GlassOpts): GlassOpts {
  // Quantize width/height slightly so similarly sized pills & tab thumbs reuse cached PNG maps.
  const qw = Math.max(4, Math.round(o.w / 4) * 4);
  const qh = Math.max(4, Math.round(o.h / 2) * 2);
  const qr = Math.round(o.radius * 2) / 2;
  const qb = Math.round(o.bezel * 2) / 2;
  const qt = Math.round(o.thickness * 2) / 2;
  return { w: qw, h: qh, radius: qr, bezel: qb, ior: o.ior, thickness: qt, magnify: o.magnify };
}

function cacheKey(o: GlassOpts) {
  return `${o.w}x${o.h}r${o.radius}b${o.bezel}i${o.ior}t${o.thickness}m${o.magnify}`;
}

export function peekGlassMaps(o: GlassOpts): GlassMaps | null {
  if (typeof document === "undefined" || o.w < 4 || o.h < 4) return null;
  return cache.get(cacheKey(normalizeOpts(o))) ?? null;
}

export function scheduleGlassMaps(
  o: GlassOpts,
  onReady: (maps: GlassMaps | null) => void,
): () => void {
  const hit = peekGlassMaps(o);
  if (hit) {
    onReady(hit);
    return () => {};
  }
  let cancelled = false;
  const run = () => {
    if (cancelled) return;
    const computed = glassMaps(o);
    if (!cancelled) onReady(computed);
  };
  if (typeof window !== "undefined" && "requestIdleCallback" in window) {
    const id = (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(run, { timeout: 180 });
    return () => {
      cancelled = true;
      (window as Window & { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(id);
    };
  }
  const timer = setTimeout(run, 48);
  return () => {
    cancelled = true;
    clearTimeout(timer);
  };
}

function profile({ bezel, ior, thickness }: GlassOpts, samples = 128) {
  const out = new Float32Array(samples);
  const eps = 1 / samples;
  for (let i = 0; i < samples; i++) {
    const t = i / (samples - 1);
    const y = surface(t);
    const slope = ((surface(Math.min(1, t + eps)) - y) / eps) * (thickness / bezel);
    const th1 = Math.atan(slope); // incident angle against the surface normal
    const th2 = Math.asin(Math.sin(th1) / ior); // Snell: sin(th1) = n * sin(th2)
    out[i] = y * thickness * Math.tan(th1 - th2); // lateral shift at the backdrop plane
  }
  return out;
}

export function glassMaps(raw: GlassOpts): GlassMaps | null {
  if (typeof document === "undefined" || raw.w < 4 || raw.h < 4) return null;
  const o = normalizeOpts(raw);
  const key = cacheKey(o);
  const hit = cache.get(key);
  if (hit) return hit;

  const prof = profile(o);
  let maxD = 0;
  for (let i = 0; i < prof.length; i++) {
    if (prof[i] > maxD) maxD = prof[i];
  }
  if (maxD < 0.5) maxD = 0.5;
  // the lens body also magnifies: sample slightly towards the centre
  const k = maxD * o.magnify;
  const maxTotal = maxD + k;
  const invMaxTotal127 = 127 / maxTotal;

  // For wide pills (> 4800px²), rasterize maps at 0.75x and let SVG scale bilinearly via preserveAspectRatio="none".
  const pixelScale = o.w * o.h > 4800 ? 0.75 : 1;
  const cw = Math.max(4, Math.round(o.w * pixelScale));
  const ch = Math.max(4, Math.round(o.h * pixelScale));
  const stepX = o.w / cw;
  const stepY = o.h / ch;

  const dc = (scratchDisp ??= document.createElement("canvas"));
  const sc = (scratchSpec ??= document.createElement("canvas"));
  const hc = (scratchShade ??= document.createElement("canvas"));
  dc.width = cw;
  dc.height = ch;
  sc.width = cw;
  sc.height = ch;
  hc.width = cw;
  hc.height = ch;

  const dctx = dc.getContext("2d")!;
  const sctx = sc.getContext("2d")!;
  const hctx = hc.getContext("2d")!;
  const dimg = dctx.createImageData(cw, ch);
  const simg = sctx.createImageData(cw, ch);
  const himg = hctx.createImageData(cw, ch);
  const ddata = dimg.data;
  const sdata = simg.data;
  const hdata = himg.data;

  const hw = o.w / 2;
  const hh = o.h / 2;
  const invHw = 1 / hw;
  const invHh = 1 / hh;
  const r = Math.min(o.radius, hw, hh);
  const hwMinusR = hw - r;
  const hhMinusR = hh - r;
  const invBezel = 1 / o.bezel;
  const invBezel06 = 1 / (o.bezel * 0.6);
  const invBezel045 = 1 / (o.bezel * 0.45);
  const profMaxIdx = prof.length - 1;
  const lx = -0.62;
  const ly = -0.78; // light from the top left

  for (let py = 0; py < ch; py++) {
    const cy = (py + 0.5) * stepY - hh;
    const absCy = cy < 0 ? -cy : cy;
    const qy = absCy - hhMinusR;
    const oy = qy > 0 ? qy : 0;
    const signCy = cy < 0 ? -1 : cy > 0 ? 1 : 0;
    const rowOffset = py * cw;

    for (let px = 0; px < cw; px++) {
      const i = (rowOffset + px) * 4;
      const cx = (px + 0.5) * stepX - hw;
      const absCx = cx < 0 ? -cx : cx;
      const qx = absCx - hwMinusR;
      const ox = qx > 0 ? qx : 0;
      const dist = Math.sqrt(ox * ox + oy * oy) + Math.min(qx > qy ? qx : qy, 0) - r; // < 0 inside
      const d = -dist; // distance in from the edge
      let R = 128;
      let G = 128;
      let a = 0;
      let shade = 0;
      if (d >= 0) {
        let dx = -cx * invHw * k;
        let dy = -cy * invHh * k;
        if (d < o.bezel) {
          let nx: number;
          let ny: number;
          const signCx = cx < 0 ? -1 : cx > 0 ? 1 : 0;
          if (qx > 0 && qy > 0) {
            const l = Math.sqrt(qx * qx + qy * qy) || 1;
            nx = (qx / l) * signCx;
            ny = (qy / l) * signCy;
          } else if (qx > qy) {
            nx = signCx;
            ny = 0;
          } else {
            nx = 0;
            ny = signCy;
          }
          const t = d * invBezel;
          const idx = Math.floor(t * profMaxIdx);
          const mag = prof[idx < profMaxIdx ? idx : profMaxIdx];
          // the edge pulls the backdrop in from towards the centre: sample inward
          dx += -nx * mag;
          dy += -ny * mag;
          const facing = nx * lx + ny * ly; // rim light, brightest facing the light
          const posFacing = facing > 0 ? facing : 0;
          const negFacing = facing < 0 ? -facing : 0;
          const lit = posFacing ** 1.5 + negFacing * negFacing * 0.45;
          const rim = Math.exp(-d / 1.7) * 0.95 + Math.exp(-d * invBezel06) * 0.14;
          const rawA = lit * rim;
          a = rawA < 1 ? rawA : 1;
          // smoky refraction shadow pooling on the edge turned away from the light
          const rawShade = negFacing ** 1.4 * Math.exp(-d * invBezel045) * 0.38 + Math.exp(-d / 1.2) * 0.08;
          shade = rawShade < 1 ? rawShade : 1;
        }
        R = 128 + dx * invMaxTotal127;
        G = 128 + dy * invMaxTotal127;
      }
      ddata[i] = R;
      ddata[i + 1] = G;
      ddata[i + 2] = 128;
      ddata[i + 3] = 255;
      sdata[i] = 255;
      sdata[i + 1] = 255;
      sdata[i + 2] = 255;
      sdata[i + 3] = (a * 255 + 0.5) | 0;
      hdata[i + 3] = (shade * 255 + 0.5) | 0;
    }
  }
  dctx.putImageData(dimg, 0, 0);
  sctx.putImageData(simg, 0, 0);
  hctx.putImageData(himg, 0, 0);
  const maps = { disp: dc.toDataURL(), spec: sc.toDataURL(), shade: hc.toDataURL(), scale: maxTotal * 2 };
  cache.set(key, maps);
  return maps;
}
