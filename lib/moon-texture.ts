/**
 * A procedural lunar surface, lit like the real Moon.
 *
 * No image file is used. A heightmap (thousands of craters with raised rims, plus fractal relief) and
 * an albedo map (highlands, the dark maria in their real places, bright young craters and rays) are
 * generated once, then every phase is rendered per pixel from the Sun direction. Relief therefore
 * shows up near the terminator and washes out at full Moon, as it does through a telescope.
 * Reflectance follows the Lommel-Seeliger law, which is what makes the real full Moon look flat.
 */

interface MoonTex {
  n: number;
  albedo: Float32Array;
  gx: Float32Array; // surface slope, x
  gy: Float32Array; // surface slope, y
}

const N = 512;
let big: MoonTex | null = null;
let small: MoonTex | null = null;

function mulberry32(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(ix: number, iy: number, seed: number) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed + 1, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function vnoise(x: number, y: number, seed: number) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed);
  const c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function fbm(x: number, y: number, oct: number, seed: number) {
  let amp = 0.5, f = 1, sum = 0, norm = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * vnoise(x * f, y * f, seed + i * 7);
    norm += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return sum / norm;
}

// Maria in normalised disc coordinates (north up, east/Crisium on the right): x, y, rx, ry, strength
const MARIA: [number, number, number, number, number][] = [
  [-0.53, -0.07, 0.30, 0.43, 0.55], // Oceanus Procellarum
  [-0.23, -0.43, 0.30, 0.22, 0.95], // Mare Imbrium
  [0.2, -0.33, 0.17, 0.17, 0.95], // Mare Serenitatis
  [0.37, -0.03, 0.22, 0.17, 0.95], // Mare Tranquillitatis
  [0.65, -0.23, 0.11, 0.085, 0.95], // Mare Crisium
  [0.57, 0.23, 0.15, 0.11, 0.8], // Mare Fecunditatis
  [0.47, 0.1, 0.07, 0.07, 0.8], // Mare Nectaris
  [-0.23, 0.4, 0.17, 0.17, 0.8], // Mare Nubium
  [-0.57, 0.37, 0.11, 0.11, 0.85], // Mare Humorum
  [0.0, -0.78, 0.27, 0.05, 0.6], // Mare Frigoris
  [0.0, -0.08, 0.12, 0.09, 0.7], // Sinus Medii / Vaporum
];

function build(): MoonTex {
  const albedo = new Float32Array(N * N);
  const h = new Float32Array(N * N);
  const px = (v: number) => Math.floor(((v + 1) / 2) * N);

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const nx = ((x + 0.5) / N) * 2 - 1, ny = ((y + 0.5) / N) * 2 - 1;
      if (nx * nx + ny * ny > 1.03) continue;
      const i = y * N + x;
      const f = fbm(nx * 2.6 + 7, ny * 2.6 + 3, 5, 1);
      let a = 0.68 + (f - 0.5) * 0.32;
      const warp = (fbm(nx * 6 + 20, ny * 6 + 9, 4, 2) - 0.5) * 0.9 + (fbm(nx * 16 + 3, ny * 16 + 40, 3, 5) - 0.5) * 0.35;
      let m = 0;
      for (const [cx, cy, rx, ry, s] of MARIA) {
        const dx = (nx - cx) / rx, dy = (ny - cy) / ry;
        const d = Math.sqrt(dx * dx + dy * dy) * (1 + warp);
        const t = 1 - d;
        if (t > 0) m = Math.max(m, Math.min(1, t * 2.4) * s);
      }
      const mareA = 0.34 + (fbm(nx * 9 + 4, ny * 9 + 1, 3, 3) - 0.5) * 0.12;
      a += (mareA - a) * m;
      a += (fbm(nx * 42 + 11, ny * 42 + 6, 2, 6) - 0.5) * 0.07;
      albedo[i] = a;
      h[i] = (fbm(nx * 16 + 30, ny * 16 + 5, 4, 4) - 0.5) * 0.005 * (1 - 0.75 * m);
    }
  }

  const stamp = (cx: number, cy: number, r: number, bright: number, deep = 0.13) => {
    const depth = r * deep, rim = depth * 0.5;
    const x0 = Math.max(0, px(cx - 2.3 * r)), x1 = Math.min(N - 1, px(cx + 2.3 * r));
    const y0 = Math.max(0, px(cy - 2.3 * r)), y1 = Math.min(N - 1, px(cy + 2.3 * r));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const nx = ((x + 0.5) / N) * 2 - 1, ny = ((y + 0.5) / N) * 2 - 1;
        const t = Math.hypot(nx - cx, ny - cy) / r;
        const i = y * N + x;
        if (t < 1) h[i] += -depth * (1 - t * t);
        else if (t < 1.45) {
          const tt = (t - 1) / 0.45;
          h[i] += rim * (1 - tt) * (1 - tt);
        }
        if (bright > 0 && t < 2.3) albedo[i] = Math.min(1, albedo[i] + bright * Math.exp(-t * 1.5));
      }
    }
  };

  const rand = mulberry32(20261203);
  for (let c = 0; c < 1700; c++) {
    const u = Math.max(rand(), 1e-4);
    const r = Math.min(0.07, 0.0038 / Math.pow(u, 0.6));
    const ang = rand() * Math.PI * 2, rr = Math.sqrt(rand()) * 0.97;
    stamp(Math.cos(ang) * rr, Math.sin(ang) * rr, r, r > 0.011 && rand() < 0.22 ? 0.12 : 0);
  }

  // Named craters (positions as seen from the northern hemisphere)
  const rays = (cx: number, cy: number, count: number, reach: number, strength: number, seed: number) => {
    const rr = mulberry32(seed);
    const list = Array.from({ length: count }, () => ({ a: rr() * Math.PI * 2, w: 0.02 + rr() * 0.05, len: reach * (0.45 + rr() * 0.55) }));
    const x0 = Math.max(0, px(cx - reach)), x1 = Math.min(N - 1, px(cx + reach));
    const y0 = Math.max(0, px(cy - reach)), y1 = Math.min(N - 1, px(cy + reach));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const nx = ((x + 0.5) / N) * 2 - 1, ny = ((y + 0.5) / N) * 2 - 1;
        const dx = nx - cx, dy = ny - cy, dist = Math.hypot(dx, dy);
        if (dist < 0.03 || nx * nx + ny * ny > 1) continue;
        const ang = Math.atan2(dy, dx);
        for (const ry of list) {
          const da = Math.abs(((((ang - ry.a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI);
          if (da < ry.w && dist < ry.len) {
            albedo[y * N + x] = Math.min(1, albedo[y * N + x] + strength * (1 - da / ry.w) * Math.exp((-dist / ry.len) * 1.4));
          }
        }
      }
    }
  };
  stamp(-0.2, 0.7, 0.036, 0.3, 0.2); // Tycho
  rays(-0.2, 0.7, 13, 0.7, 0.085, 11);
  stamp(-0.41, -0.12, 0.03, 0.24, 0.2); // Copernicus
  rays(-0.41, -0.12, 9, 0.3, 0.07, 12);
  stamp(-0.55, -0.12, 0.016, 0.2); // Kepler
  stamp(-0.5, -0.25, 0.013, 0.34); // Aristarchus
  stamp(-0.1, -0.62, 0.042, -0.05, 0.12); // Plato
  stamp(0.3, 0.5, 0.03, 0.1); // Theophilus region
  stamp(0.15, 0.62, 0.03, 0.08);

  // Slopes, in height per unit of normalised radius
  const gx = new Float32Array(N * N);
  const gy = new Float32Array(N * N);
  const step = 2 / N;
  for (let y = 1; y < N - 1; y++) {
    for (let x = 1; x < N - 1; x++) {
      const i = y * N + x;
      gx[i] = (h[i + 1] - h[i - 1]) / (2 * step);
      gy[i] = (h[i + N] - h[i - N]) / (2 * step);
    }
  }
  return { n: N, albedo, gx, gy };
}

function downsample(t: MoonTex, factor: number): MoonTex {
  const n = t.n / factor;
  const albedo = new Float32Array(n * n), gx = new Float32Array(n * n), gy = new Float32Array(n * n);
  const k = factor * factor;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let a = 0, sx = 0, sy = 0;
      for (let j = 0; j < factor; j++) {
        for (let i = 0; i < factor; i++) {
          const idx = (y * factor + j) * t.n + (x * factor + i);
          a += t.albedo[idx]; sx += t.gx[idx]; sy += t.gy[idx];
        }
      }
      const o = y * n + x;
      albedo[o] = a / k; gx[o] = sx / k; gy[o] = sy / k;
    }
  }
  return { n, albedo, gx, gy };
}

function textureFor(px: number): MoonTex {
  if (!big) big = build();
  if (px > 160) return big;
  if (!small) small = downsample(big, 4);
  return small;
}

/** Draw the Moon at the given Moon-Sun elongation (0 = new, 90 = first quarter, 180 = full). */
export function renderMoon(canvas: HTMLCanvasElement, px: number, elongationDeg: number): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const tex = textureFor(px);
  if (canvas.width !== px) {
    canvas.width = px;
    canvas.height = px;
  }
  const img = ctx.createImageData(px, px);
  const data = img.data;
  const e = (elongationDeg * Math.PI) / 180;
  const Lx = Math.sin(e), Lz = -Math.cos(e); // direction towards the Sun; lit on the right when waxing
  const frac = (1 - Math.cos(e)) / 2;
  const earthshine = 0.075 * (1 - frac);
  const n = tex.n;
  const K = 0.75;

  for (let y = 0; y < px; y++) {
    for (let x = 0; x < px; x++) {
      const u = ((x + 0.5) / px) * 2 - 1, v = ((y + 0.5) / px) * 2 - 1;
      const rr = u * u + v * v;
      const rad = Math.sqrt(rr);
      const cover = Math.min(1, Math.max(0, (1 - rad) * (px / 2) + 0.5));
      const o = (y * px + x) * 4;
      if (cover <= 0) { data[o + 3] = 0; continue; }

      const z = Math.sqrt(Math.max(0, 1 - rr));
      const ti = Math.min(n - 1, Math.floor(((v + 1) / 2) * n)) * n + Math.min(n - 1, Math.floor(((u + 1) / 2) * n));
      const alb = tex.albedo[ti];
      const zf = Math.max(z, 0.25);
      let nx = u - tex.gx[ti] * K * zf, ny = v - tex.gy[ti] * K * zf, nz = z;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;

      const mu0 = nx * Lx + nz * Lz;
      const mu = Math.max(nz, 0.02);
      let r: number, g: number, b: number;
      if (mu0 > 0) {
        const s = Math.pow(Math.min(1, (alb * 2.3 * mu0) / (mu0 + mu)), 0.92);
        r = s; g = s * 0.985; b = s * 0.94;
      } else {
        const s = earthshine * (0.4 + alb);
        r = s * 0.8; g = s * 0.92; b = s * 1.15;
      }
      data[o] = Math.min(255, r * 255);
      data[o + 1] = Math.min(255, g * 255);
      data[o + 2] = Math.min(255, b * 255);
      data[o + 3] = cover * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}
