// ---------------------------------------------------------------------------
// Procedural texture atlas + particle sprite sheet (no image assets)
// 4x4 tiles of 256px, rebuilt in JS at boot.
// ---------------------------------------------------------------------------
const TILE = {
  GRASS: 0, DIRT: 1, PATH: 2, STONE: 3, ROCK: 4, SNOW: 5, BARK: 6, PINE: 7,
  LEAF: 8, WOOD: 9, SHINGLE: 10, FUR: 11, FLINT: 12, ORE: 13, QUARTZ: 14, MOSS: 15
};

function col3(r, g, b) { return [r, g, b]; }
function tint(c, s) { return [c[0] * s, c[1] * s, c[2] * s]; }
function mixCol(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
function frac(x) { return x - Math.floor(x); }
function clampByte(v) { return v < 0 ? 0 : (v > 255 ? 255 : v); }

// periodic anisotropic value noise: u,v in 0..1
function pfab(u, v, fx, fy, seed, oct) {
  let s = 0, a = 0.5, tot = 0, px = fx, py = fy;
  for (let i = 0; i < oct; i++) {
    const ix = Math.floor(u * px), iy = Math.floor(v * py);
    const rx = u * px - ix, ry = v * py - iy;
    const ux = rx * rx * (3 - 2 * rx), uy = ry * ry * (3 - 2 * ry);
    const w = (val, per) => ((val % per) + per) % per;
    const h = (ax, ay) => hashN(w(ax, px), w(ay, py), 0, seed + i * 29);
    const val = lerp(lerp(h(ix, iy), h(ix + 1, iy), ux), lerp(h(ix, iy + 1), h(ix + 1, iy + 1), ux), uy);
    s += a * val; tot += a; a *= 0.5; px = Math.max(1, px << 1); py = Math.max(1, py << 1);
  }
  return s / tot;
}
function pn1(u, v, fx, fy, seed) {
  const ix = Math.floor(u * fx), iy = Math.floor(v * fy);
  const rx = u * fx - ix, ry = v * fy - iy;
  const ux = rx * rx * (3 - 2 * rx), uy = ry * ry * (3 - 2 * ry);
  const w = (val, per) => ((val % per) + per) % per;
  const h = (ax, ay) => hashN(w(ax, fx), w(ay, fy), 0, seed);
  return lerp(lerp(h(ix, iy), h(ix + 1, iy), ux), lerp(h(ix, iy + 1), h(ix + 1, iy + 1), ux), uy);
}

const TILE_PAINTERS = [
  // 0 grass — rich meadow green
  (u, v) => {
    const n = pfab(u, v, 4, 4, 11, 4), n2 = pfab(u, v, 14, 14, 12, 2);
    const bl = pfab(u, v, 64, 32, 13, 2), sp = pn1(u, v, 90, 90, 14);
    const blade = Math.pow(bl, 2.4) * 42;
    return [54 + n * 26 + n2 * 18 + blade * 0.55 + (sp - 0.5) * 16, 104 + n * 42 + n2 * 16 + blade + (sp - 0.5) * 26, 38 + n * 18 + n2 * 12 + blade * 0.35];
  },
  // 1 dirt
  (u, v) => {
    const n = pfab(u, v, 5, 5, 21, 4), s = pn1(u, v, 56, 56, 22), s2 = pfab(u, v, 20, 20, 23, 2);
    const peb = s2 > 0.78 ? 18 : 0;
    return [108 + n * 40 + (s - 0.5) * 24 + peb, 82 + n * 30 + (s - 0.5) * 18 + peb * 0.8, 56 + n * 20 + (s - 0.5) * 12 + peb * 0.6];
  },
  // 2 path — packed earth + gravel
  (u, v) => {
    const n = pfab(u, v, 6, 6, 211, 4), sp = pn1(u, v, 64, 64, 212), sp2 = pfab(u, v, 26, 26, 213, 2);
    const stone = smoothstep(0.68, 0.8, sp2);
    const g = 112 + n * 34 + (sp - 0.5) * 24;
    return [lerp(g * 1.12, 152, stone), lerp(g * 0.93, 144, stone), lerp(g * 0.72, 132, stone)];
  },
  // 3 field stone / cobble
  (u, v) => {
    const P = 5; const px = u * P, py = v * P;
    let d1 = 99, d2 = 99, cid = 0;
    const cx0 = Math.floor(px), cy0 = Math.floor(py);
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const cx = cx0 + ox, cy = cy0 + oy;
      const wx = ((cx % P) + P) % P, wy = ((cy % P) + P) % P;
      const jx = 0.2 + 0.6 * hashN(wx, wy, 0, 31), jy = 0.2 + 0.6 * hashN(wx, wy, 1, 31);
      const dd = Math.hypot(px - (cx + jx), py - (cy + jy));
      if (dd < d1) { d2 = d1; d1 = dd; cid = wx * 13 + wy * 7; } else if (dd < d2) d2 = dd;
    }
    const edge = smoothstep(0.0, 0.12, d2 - d1);
    const rnd = hashN(cid, 3, 0, 38), n = pfab(u, v, 8, 8, 39, 3), sp = pn1(u, v, 80, 80, 40);
    const base = 130 + rnd * 32 + n * 26 + (sp - 0.5) * 18;
    const m = 62 + n * 20;
    return [lerp(m, base * 1.02, edge), lerp(m, base * 0.99, edge), lerp(m * 0.95, base * 0.91, edge)];
  },
  // 4 cliff rock — strata + cracks
  (u, v) => {
    const n = pfab(u, v, 4, 4, 61, 4), n2 = pfab(u, v, 12, 12, 62, 3);
    const band = 0.5 + 0.5 * Math.sin(v * TAU * 5 + n * 4.6 + Math.sin(u * TAU * 2) * 1.1);
    const crack = Math.pow(Math.abs(pn1(u, v, 5, 5, 63) * 2 - 1), 7);
    const g = 108 + n * 46 + n2 * 28 + (band - 0.5) * 24 - crack * 58;
    return [g * 1.05 + 4, g * 0.99, g * 0.9];
  },
  // 5 snow
  (u, v) => {
    const n = pfab(u, v, 4, 4, 611, 4), sp = pn1(u, v, 72, 72, 612), drift = pfab(u, v, 9, 3, 613, 3);
    const b = 214 + n * 26 + drift * 14 + (sp - 0.5) * 12;
    return [Math.min(253, b + 6), Math.min(253, b + 9), Math.min(255, b + 17)];
  },
  // 6 bark
  (u, v) => {
    const ridge = 0.5 + 0.5 * Math.sin(u * TAU * 6 + pfab(u, v, 6, 2, 121, 3) * 5.5);
    const n = pfab(u, v, 12, 4, 122, 3), fine = pfab(u, v, 32, 8, 123, 2);
    const b = (0.5 + 0.55 * ridge) * (0.8 + 0.4 * n) + (fine - 0.5) * 0.16;
    const dk = smoothstep(0.3, 0.05, ridge);
    return [lerp(110 * b, 36, dk), lerp(86 * b, 28, dk), lerp(62 * b, 22, dk)];
  },
  // 7 pine needles
  (u, v) => {
    const a = pfab(u, v, 10, 10, 131, 3), b = pn1(u, v, 30, 30, 132), c = pfab(u, v, 5, 5, 133, 2);
    const t = smoothstep(0.28, 0.72, a * 0.6 + b * 0.45);
    const gap = smoothstep(0.2, 0.36, b);
    let r = lerp(16, 44, t), g = lerp(50, 108, t), bl = lerp(34, 64, t);
    const spec = smoothstep(0.66, 0.82, c) * 18;
    r = (r + spec) * lerp(0.5, 1, gap); g = (g + spec * 1.3) * lerp(0.5, 1, gap); bl = (bl + spec * 0.7) * lerp(0.5, 1, gap);
    return [r, g, bl];
  },
  // 8 broadleaf
  (u, v) => {
    const a = pfab(u, v, 9, 9, 831, 3), b = pn1(u, v, 26, 26, 832), c = pfab(u, v, 5, 5, 833, 2);
    const t = smoothstep(0.3, 0.74, a * 0.62 + b * 0.42);
    const gap = smoothstep(0.2, 0.35, b);
    let r = lerp(34, 112, t), g = lerp(74, 150, t), bl = lerp(28, 48, t);
    const spec = smoothstep(0.68, 0.82, c) * 26;
    r = (r + spec) * lerp(0.5, 1, gap); g = (g + spec * 1.15) * lerp(0.5, 1, gap); bl = (bl + spec * 0.4) * lerp(0.5, 1, gap);
    return [r, g, bl];
  },
  // 9 wood planks
  (u, v) => {
    const rows = 4; const ry = v * rows; const row = Math.floor(ry); const fy = ry - row;
    const seam = smoothstep(0.06, 0.015, Math.min(fy, 1 - fy));
    const rnd = hashN(row, 0, 0, 81);
    const grain = pfab(u, v, 3, 28, 82, 3), fine = pfab(u, v, 6, 64, 83, 2);
    const knot = Math.pow(pfab(u, v, 4, 8, 84, 2), 3) * 16;
    const base = (0.82 + 0.3 * rnd) * (136 + grain * 50 + fine * 22 - knot);
    const dk = seam * 0.68;
    return [lerp(base * 1.08, base * 0.42, dk), lerp(base * 0.82, base * 0.31, dk), lerp(base * 0.52, base * 0.2, dk)];
  },
  // 10 roof shingles
  (u, v) => {
    const rows = 8; const ry = v * rows; const row = Math.floor(ry); const fy = ry - row;
    const rx = u * 4 + (row % 2 ? 0.5 : 0); const col = Math.floor(rx) % 4; const fx = rx - Math.floor(rx);
    const dpx = Math.min(fx, 1 - fx) * 64, dpy = Math.min(fy, 1 - fy) * 32;
    const seam = Math.max(smoothstep(2.2, 0.5, dpx), smoothstep(2.8, 0.7, dpy));
    const rnd = hashN(col, row, 0, 111), n = pfab(u, v, 8, 8, 112, 3), grain = pfab(u, v, 3, 30, 113, 2);
    const b = 0.8 + 0.3 * rnd + (fy < 0.28 ? -0.20 : 0) + grain * 0.2;
    return [lerp(126 * b, 36, seam * 0.82), lerp(96 * b, 29, seam * 0.82), lerp(64 * b, 22, seam * 0.82)];
  },
  // 11 fur / wool / cloth base (tintable near-white)
  (u, v) => {
    const n = pfab(u, v, 6, 6, 1111, 4), f = pn1(u, v, 44, 20, 1112), f2 = pn1(u, v, 22, 44, 1113), tuft = pfab(u, v, 20, 20, 1114, 2);
    const b = 0.72 + 0.22 * n + 0.15 * (f - 0.5) + 0.13 * (f2 - 0.5) + 0.06 * (tuft - 0.5);
    return [236 * b, 228 * b, 212 * b];
  },
  // 12 flint / slate (dark glossy stone)
  (u, v) => {
    const n = pfab(u, v, 5, 5, 1211, 4), band = 0.5 + 0.5 * Math.sin((u + v * 0.6) * TAU * 2.0 + n * 4.0);
    const crack = Math.pow(Math.abs(pn1(u, v, 4, 4, 1212) * 2 - 1), 8);
    const g = 76 + n * 34 + band * 20 - crack * 34;
    return [g * 0.9, g * 0.95, g * 1.12];
  },
  // 13 ironstone
  (u, v) => {
    const n = pfab(u, v, 5, 5, 1311, 4), n2 = pfab(u, v, 14, 14, 1312, 3);
    const vein = smoothstep(0.62, 0.78, pfab(u, v, 6, 6, 1313, 3));
    const g = 88 + n * 40 + n2 * 20;
    return [lerp(g * 1.02, 160, vein * 0.75), lerp(g * 0.9, 92, vein * 0.75), lerp(g * 0.78, 50, vein * 0.75)];
  },
  // 14 quartz / ice crystal
  (u, v) => {
    const n = pfab(u, v, 4, 4, 1411, 3), facet = Math.abs(Math.sin((u * 1.3 - v * 0.8) * PI * 3 + n * 2));
    const b = 0.8 + 0.3 * facet + n * 0.12;
    return [190 * b, 224 * b, 248 * b];
  },
  // 15 moss
  (u, v) => {
    const n = pfab(u, v, 8, 8, 151, 4), sp = pn1(u, v, 64, 64, 152), n2 = pfab(u, v, 4, 4, 153, 2);
    return [42 + n * 34 + (sp - 0.5) * 20 + n2 * 10, 82 + n * 56 + (sp - 0.5) * 26 + n2 * 16, 32 + n * 20 + (sp - 0.5) * 10];
  }
];

function buildAtlasCanvas() {
  const S = 256, N = 4, size = S * N;
  const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(size, size), d = img.data;
  for (let tile = 0; tile < 16; tile++) {
    const tx = (tile % N) * S, ty = Math.floor(tile / N) * S;
    const fn = TILE_PAINTERS[tile];
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const c = fn((x + 0.5) / S, (y + 0.5) / S, x, y, S);
        const idx = ((ty + y) * size + (tx + x)) * 4;
        d[idx] = clampByte(c[0]); d[idx + 1] = clampByte(c[1]); d[idx + 2] = clampByte(c[2]); d[idx + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

// Tileable grayscale detail map for the terrain (soft multi-scale mottling + flecks)
function buildDetailCanvas() {
  const S = 256;
  const cv = document.createElement('canvas'); cv.width = S; cv.height = S;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(S, S), d = img.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x + 0.5) / S, v = (y + 0.5) / S;
    const a = pfab(u, v, 4, 4, 701, 4), b = pfab(u, v, 12, 12, 702, 3), c = pn1(u, v, 64, 64, 703), sp = pn1(u, v, 128, 128, 704);
    const val = clamp(0.5 + (a - 0.5) * 0.8 + (b - 0.5) * 0.5 + (c - 0.5) * 0.34 + (sp > 0.86 ? 0.14 : 0), 0, 1);
    const o = (y * S + x) * 4;
    d[o] = d[o + 1] = d[o + 2] = Math.round(val * 255); d[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

// 2x2 sprites: 0 soft glow, 1 cloud/wisp, 2 star sparkle, 3 smoke puff
function buildSpriteCanvas() {
  const S = 128, size = S * 2;
  const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(size, size), d = img.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const cell = Math.floor(y / S) * 2 + Math.floor(x / S);
    const u = (x % S) / S * 2 - 1, v = (y % S) / S * 2 - 1;
    const r = Math.hypot(u, v);
    let a = 0;
    if (cell === 0) {
      a = Math.pow(clamp(1 - r, 0, 1), 2.2);
    } else if (cell === 1) {
      const n = pfab((x % S) / S, (y % S) / S, 6, 6, 201, 4);
      const rr = r + (n - 0.5) * 0.55;
      a = Math.pow(clamp(1 - rr * 1.02, 0, 1), 1.4) * 0.95;
    } else if (cell === 2) {
      const ang = Math.atan2(v, u);
      const star = Math.pow(Math.abs(Math.cos(ang * 2)), 14);
      a = Math.min(1, Math.pow(clamp(1 - r, 0, 1), 3) * (1.2 + star * 2.0) + star * Math.pow(clamp(1 - r, 0, 1), 0.7) * 0.9);
    } else {
      const n = pfab((x % S) / S, (y % S) / S, 4, 4, 202, 3);
      const puff = clamp(1 - r, 0, 1);
      a = Math.pow(puff, 1.1) * (0.55 + 0.45 * Math.pow(clamp(1 - Math.abs(r - 0.5) * 3, 0, 1), 2));
      a = clamp(a * (0.6 + 0.6 * n), 0, 1);
    }
    const idx = (y * size + x) * 4;
    d[idx] = d[idx + 1] = d[idx + 2] = 255; d[idx + 3] = Math.round(clamp(a, 0, 1) * 255);
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}
