// ---------------------------------------------------------------------------
// World layout, terrain, paths, water, distant peaks
// ---------------------------------------------------------------------------
const TAU_ = Math.PI * 2;
const WORLD_SIZE = 220;          // terrain covers [-110, 110]
const PLAY_RADIUS = 87;
const SNOWLINE = 22.0;
const POND = { x: -31, z: 12, waterY: 1.7, r: 11.4 };
const CAMP = { x: -25.5, z: 24.0, rot: 1.15 };
const SPAWN = { x: 0, z: 40 };
const SITE = {
  x: 0, z: 0, y: 3.6, floorY: 3.94,
  hw: 2.6, hd: 2.1,         // wall centre-lines (half width / half depth)
  rows: 8, rowH: 0.30, logR: 0.155, doorHalf: 0.70,
  wallTop: 8 * 0.30, ridgeH: 1.68, roofOver: 0.55
};
const CABIN = SITE;

// Dirt trails (also keep trees/props clear of them)
const PATHS = [
  { w: 2.0, pts: [[0, 44], [1.6, 38], [-1.4, 32], [1.0, 26], [-0.9, 20], [0.4, 13], [0, 6.2]] },
  { w: 1.5, pts: [[0.6, 25], [-6, 25.4], [-13, 25.2], [-19.5, 25.0], [-24.2, 24.6]] },
  { w: 1.5, pts: [[0, 14], [6.5, 16], [13, 18.5], [20, 21], [27, 22.6], [33, 24.5]] },
  { w: 1.25, pts: [[0, -5], [-1.2, -13], [1.2, -21], [-1.4, -30], [1.2, -39], [-1.4, -47], [1.0, -55], [-1.2, -62], [1.5, -69], [0.5, -76], [0, -82]] }
];

function segDist2(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz || 1;
  let t = ((px - ax) * dx + (pz - az) * dz) / l2;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}
function pathDistance(x, z) {
  let best = 1e9;
  for (let p = 0; p < PATHS.length; p++) {
    const pts = PATHS[p].pts;
    for (let i = 0; i < pts.length - 1; i++) {
      const d = segDist2(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (d < best) best = d;
    }
  }
  return best;
}
function pathDistWeighted(x, z) {
  let best = 1e9;
  for (let p = 0; p < PATHS.length; p++) {
    const pts = PATHS[p].pts;
    for (let i = 0; i < pts.length - 1; i++) {
      const d = segDist2(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) - PATHS[p].w;
      if (d < best) best = d;
    }
  }
  return best;
}

function terrainH(x, z) {
  const r = Math.hypot(x, z);
  let h = 3.6 + 2.3 * (fbm2(x * 0.022 + 3.1, z * 0.022 - 1.7, 3, 4) - 0.5) * 2 + 0.75 * (fbm2(x * 0.06 + 7.3, z * 0.06 + 2.1, 7, 3) - 0.5) * 2;
  const m = smoothstep(-10, -98, z);
  const rugged = 1 + 0.17 * (fbm2(x * 0.05 + 1.3, z * 0.05 + 4.2, 13, 3) - 0.5) * 2;
  h += 42 * Math.pow(m, 1.2) * rugged;
  h += 6 * m * smoothstep(10, 34, Math.abs(x));
  const e = smoothstep(76, 104, r);
  h += 24 * Math.pow(e, 1.45) * (0.85 + 0.3 * fbm2(x * 0.04, z * 0.04, 21, 3));
  const dp = Math.hypot(x - POND.x, z - POND.z);
  h -= 2.6 * (1 - smoothstep(6.5, 12.5, dp));
  const dc = Math.hypot(x - SITE.x, z - SITE.z);
  const cf = 1 - smoothstep(7, 15, dc);
  h = lerp(h, SITE.y, cf);
  return h;
}
function terrainNormal(x, z) {
  const e = 0.35;
  const hl = terrainH(x - e, z), hr = terrainH(x + e, z), hd = terrainH(x, z - e), hu = terrainH(x, z + e);
  return V3.norm([hl - hr, 2 * e, hd - hu]);
}
function terrainSlope(x, z) {
  const e = 0.6;
  return Math.hypot(terrainH(x + e, z) - terrainH(x - e, z), terrainH(x, z + e) - terrainH(x, z - e)) / (2 * e);
}
function snowAmountAt(x, z) {
  const h = terrainH(x, z);
  const n = (fbm2(x * 0.09 + 5, z * 0.09 - 3, 41, 3) - 0.5) * 2.0;
  return smoothstep(SNOWLINE - 1.2, SNOWLINE + 3.2, h + n);
}
function inSnowAt(x, z) { return terrainH(x, z) > SNOWLINE + 0.3; }

// distance to named points of interest
function distToSite(x, z) { return Math.hypot(x - SITE.x, z - SITE.z); }
function distToPond(x, z) { return Math.hypot(x - POND.x, z - POND.z); }
function distToCamp(x, z) { return Math.hypot(x - CAMP.x, z - CAMP.z); }

// ------------------------------- terrain mesh -------------------------------
function buildTerrainMesh() {
  const gl = R.gl;
  const N = 144, size = WORLD_SIZE, half = size / 2, step = size / N;
  const mb = new MeshBuilder();
  const cols = new Float32Array((N + 1) * (N + 1) * 3);
  const snowC = [0.6, 0.66, 0.77], snowBlue = [0.44, 0.52, 0.66];
  const grassA = [0.235, 0.39, 0.15], grassB = [0.33, 0.45, 0.175], grassDry = [0.45, 0.42, 0.21], forestFloor = [0.19, 0.27, 0.135];
  const rockA = [0.37, 0.35, 0.33], rockB = [0.5, 0.47, 0.43];
  const dirtC = [0.5, 0.4, 0.27], mudC = [0.3, 0.25, 0.18], wetC = [0.16, 0.23, 0.21];
  for (let iz = 0; iz <= N; iz++) {
    for (let ix = 0; ix <= N; ix++) {
      const x = -half + ix * step, z = -half + iz * step;
      const h = terrainH(x, z);
      const sl = terrainSlope(x, z);
      const n1 = fbm2(x * 0.075 + 11, z * 0.075 - 4, 51, 3);
      const n2 = fbm2(x * 0.19 - 3, z * 0.19 + 8, 52, 2);
      const n3 = fbm2(x * 0.04 + 1, z * 0.04 + 9, 53, 3);
      const r = Math.hypot(x, z);
      // lowland grass
      let c = mixCol(grassA, grassB, smoothstep(0.3, 0.72, n1));
      c = mixCol(c, grassDry, smoothstep(0.58, 0.85, n2) * 0.42);
      // forest floor darkening outside clearing
      const far = smoothstep(16, 46, Math.hypot(x - SITE.x, (z - 12) * 0.75));
      c = mixCol(c, forestFloor, far * (0.35 + 0.35 * n3));
      // alpine mossy grass higher up
      c = mixCol(c, [0.25, 0.31, 0.18], smoothstep(11, 20, h) * 0.65);
      // rock on steep ground
      const rockAmt = smoothstep(0.58, 1.02, sl + (n3 - 0.5) * 0.25) * smoothstep(5, 13, h);
      const rockCol = mixCol(rockA, rockB, n2);
      c = mixCol(c, rockCol, rockAmt);
      // snowline
      const snowN = (fbm2(x * 0.09 + 5, z * 0.09 - 3, 41, 3) - 0.5) * 2.4;
      let snowAmt = smoothstep(SNOWLINE - 1.4, SNOWLINE + 3.4, h + snowN);
      snowAmt *= 1 - 0.62 * smoothstep(0.72, 1.22, sl + (n3 - 0.5) * 0.3);
      const sCol = mixCol(snowC, snowBlue, smoothstep(0.3, 0.85, n3) * 0.5 * smoothstep(SNOWLINE, SNOWLINE + 12, h));
      c = mixCol(c, sCol, snowAmt);
      // pond shore + bed
      const dp = distToPond(x, z);
      if (dp < 13.2) {
        const basin = 1 - smoothstep(7.5, 12.8, dp);
        c = mixCol(c, mudC, basin * 0.72);
        if (h < POND.waterY + 0.28) c = mixCol(c, wetC, smoothstep(POND.waterY + 0.28, POND.waterY - 0.5, h));
      }
      // cabin clearing: warm packed ground around the site
      const dc = distToSite(x, z);
      const clearing = 1 - smoothstep(4.2, 9.5, dc);
      const clearCol = mixCol([0.33, 0.36, 0.19], dirtC, smoothstep(0.35, 0.7, n2) * 0.55);
      c = mixCol(c, clearCol, clearing * 0.8);
      // trails
      const pdw = pathDistWeighted(x, z);
      const pathAmt = (1 - smoothstep(-0.2, 1.05, pdw + (n2 - 0.5) * 0.9)) * 0.88;
      if (pathAmt > 0.01) {
        const pCol = mixCol(dirtC, [0.42, 0.35, 0.24], n2 * 0.6);
        c = mixCol(c, pCol, pathAmt * (1 - snowAmt * 0.72));
      }
      // distance haze tint at far edges
      const edge = smoothstep(88, 115, r);
      c = mixCol(c, [0.5, 0.58, 0.66], edge * 0.25);
      cols[(iz * (N + 1) + ix) * 3] = c[0]; cols[(iz * (N + 1) + ix) * 3 + 1] = c[1]; cols[(iz * (N + 1) + ix) * 3 + 2] = c[2];
      mb.vert([x, h, z], [0, 1, 0], x, z, c, -1, snowAmt);
    }
  }
  // positions + normals from heightfield
  for (let iz = 0; iz <= N; iz++) {
    for (let ix = 0; ix <= N; ix++) {
      const i = iz * (N + 1) + ix;
      const x = -half + ix * step, z = -half + iz * step;
      const hl = terrainH(x - step, z), hr = terrainH(x + step, z), hd = terrainH(x, z - step), hu = terrainH(x, z + step);
      const n = V3.norm([hl - hr, 2 * step, hd - hu]);
      mb.N[i * 3] = n[0]; mb.N[i * 3 + 1] = n[1]; mb.N[i * 3 + 2] = n[2];
    }
  }
  for (let iz = 0; iz < N; iz++) {
    for (let ix = 0; ix < N; ix++) {
      const a = iz * (N + 1) + ix, b = a + 1, c = a + (N + 1), d = c + 1;
      // wind so normals +y / CCW from above: a, c, b and b, c, d
      mb.I.push(a, c, b, b, c, d);
    }
  }
  return uploadMesh(mb);
}

function buildWaterMesh() {
  const mb = new MeshBuilder();
  const segs = 30, rings = 5, Rr = POND.r + 0.4;
  const idx = [];
  for (let j = 0; j <= rings; j++) {
    for (let i = 0; i <= segs; i++) {
      const a = i / segs * TAU, rr = j / rings * Rr;
      const x = POND.x + Math.cos(a) * rr, z = POND.z + Math.sin(a) * rr;
      const u = 0.5 + 0.5 * (j / rings) * Math.cos(a), v = 0.5 + 0.5 * (j / rings) * Math.sin(a);
      mb.vert([x, POND.waterY, z], [0, 1, 0], u, v, [1, 1, 1], -1, 0);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < segs; i++) {
    const a = j * (segs + 1) + i, b = a + 1, c = a + segs + 1, d = c + 1;
    mb.I.push(a, c, b, b, c, d);
  }
  return uploadMesh(mb);
}

// Distant non-playable mountain ring for a rich horizon
function buildFarMountains() {
  const mb = new MeshBuilder();
  const rng = makeRng(771);
  const peaks = [];
  for (let i = 0; i < 26; i++) {
    const ang = (i / 26) * TAU + rng.range(-0.08, 0.08);
    const dist = rng.range(165, 255);
    const x = Math.cos(ang) * dist, z = Math.sin(ang) * dist;
    const northness = clamp((-z / dist) * 0.5 + 0.5, 0, 1);
    const h = rng.range(55, 92) + northness * 46 + (i % 3 === 0 ? 20 : 0);
    peaks.push({ x, z, h, r: h * rng.range(0.75, 1.1), seed: 900 + i * 7, north: northness });
  }
  for (const pk of peaks) {
    const segs = 11;
    const baseY = -4;
    const rings = [[1.0, 0.0], [0.72, 0.24], [0.44, 0.55], [0.2, 0.82]];
    const pts = [];
    for (let ri = 0; ri < rings.length; ri++) {
      const row = [];
      for (let s = 0; s < segs; s++) {
        const a = s / segs * TAU + ri * 0.19;
        const wob = 0.82 + 0.36 * hashN(pk.seed + ri * 3.1, s * 1.7, 0, 5);
        const rr = pk.r * rings[ri][0] * wob;
        const yy = baseY + pk.h * rings[ri][1] * (0.9 + 0.2 * hashN(pk.seed + ri, s, 3, 9));
        row.push([pk.x + Math.cos(a) * rr, yy, pk.z + Math.sin(a) * rr]);
      }
      // offset each ring vertically relative to apex height: ring y grows with total peak height
      for (let s = 0; s < segs; s++) row[s][1] = baseY + pk.h * rings[ri][1];
      pts.push(row);
    }
    const apex = [pk.x + pk.r * 0.06, baseY + pk.h, pk.z - pk.r * 0.03];
    const rockCol = mixCol([0.34, 0.39, 0.47], [0.47, 0.49, 0.52], hashN(pk.seed, 1, 0, 3));
    const snowCol = [0.90, 0.93, 0.99];
    const colFor = (p, extra) => {
      const rel = (p[1] - baseY) / pk.h;
      const sn = smoothstep(0.42, 0.62, rel + (extra || 0));
      return mixCol(rockCol, snowCol, sn);
    };
    const pushTri = (a, b, c) => {
      let n = V3.cross(V3.sub(b, a), V3.sub(c, a));
      if (V3.len(n) < 1e-8) return;
      n = V3.norm(n);
      if (n[1] < 0) { const t = b; b = c; c = t; n = [-n[0], -n[1], -n[2]]; }
      const jit = (hashN(a[0] + c[0], a[2], b[1], 77) - 0.5) * 0.22;
      const ca = colFor(a, jit), cb = colFor(b, jit), cc = colFor(c, jit);
      const i0 = mb.vert(a, n, a[0] * 0.16, a[2] * 0.16, ca, -1, 0);
      const i1 = mb.vert(b, n, b[0] * 0.16, b[2] * 0.16, cb, -1, 0);
      const i2 = mb.vert(c, n, c[0] * 0.16, c[2] * 0.16, cc, -1, 0);
      mb.I.push(i0, i1, i2);
    };
    for (let ri = 0; ri < pts.length - 1; ri++) {
      for (let s = 0; s < segs; s++) {
        const a = pts[ri][s], b = pts[ri][(s + 1) % segs], c = pts[ri + 1][s], d = pts[ri + 1][(s + 1) % segs];
        pushTri(a, b, c); pushTri(b, d, c);
      }
    }
    for (let s = 0; s < segs; s++) {
      const a = pts[pts.length - 1][s], b = pts[pts.length - 1][(s + 1) % segs];
      // apex colour fixed
      const apexCol = mixCol(rockCol, snowCol, 0.95);
      let n = V3.cross(V3.sub(a, apex), V3.sub(b, apex));
      if (V3.len(n) < 1e-8) continue;
      n = V3.norm(n); if (n[1] < 0) n = [-n[0], -n[1], -n[2]];
      const i0 = mb.vert(a, n, a[0] * 0.16, a[2] * 0.16, colFor(a, 0.1), -1, 0);
      const i1 = mb.vert(apex, n, apex[0] * 0.16, apex[2] * 0.16, apexCol, -1, 0);
      const i2 = mb.vert(b, n, b[0] * 0.16, b[2] * 0.16, colFor(b, 0.1), -1, 0);
      mb.I.push(i0, i1, i2);
    }
  }
  return uploadMesh(mb);
}
