// ---------------------------------------------------------------------------
// Procedural nature, camp, warrens, harvestable trees, pickups, bushes
// ---------------------------------------------------------------------------
const World = {
  colliders: [], trees: [], items: [], bushes: [], warrens: [], boulders: [],
  snowNodes: [], campDogPos: { x: CAMP.x + 1.8, z: CAMP.z + 1.0 },
  meshes: {}, pickupsMesh: null, chopMesh: null,
};

const WARRENS = [
  { x: -14, z: 33, r: 7.0 },
  { x: 14, z: 32, r: 7.0 },
  { x: -38, z: 30, r: 6.5 }
];
const OUTCROP = { x: 34, z: 25 };
const SNOW_NODE_DEFS = [
  { type: 'iron', x: -8, z: -72 }, { type: 'iron', x: 9, z: -76 }, { type: 'iron', x: -5, z: -81.5 }, { type: 'iron', x: 16, z: -69.5 },
  { type: 'quartz', x: 6, z: -70 }, { type: 'quartz', x: -12, z: -76 }, { type: 'quartz', x: 12, z: -81 }, { type: 'quartz', x: -2, z: -83.5 }, { type: 'quartz', x: -17, z: -70.5 }
];
const BERRY_BUSH_DEFS = [
  { x: -7.5, z: 28.5 }, { x: 9.5, z: 21.0 }, { x: -27.5, z: 32.5 }, { x: 27.0, z: 37.0 },
  { x: 40.0, z: 18.0 }, { x: -45.0, z: 12.0 }, { x: -8.0, z: -11.0 }, { x: 30.5, z: 11.5 }
];

// ------------------------------- tree builders ------------------------------
function addSpruceTier(mb, cx, cy, cz, tr, th, segs, seed, col, tileType) {
  const row = [];
  for (let s = 0; s < segs; s++) {
    const a = s / segs * TAU + seed * 0.71;
    const rr = tr * (0.82 + 0.34 * hashN(seed, s, 1, 3));
    const yy = cy - th * 0.06 + (hashN(seed, s, 2, 5) - 0.5) * th * 0.14;
    row.push([cx + Math.cos(a) * rr, yy, cz + Math.sin(a) * rr]);
  }
  const apex = [cx + (hashN(seed, 7, 1, 2) - 0.5) * tr * 0.12, cy + th, cz + (hashN(seed, 8, 1, 2) - 0.5) * tr * 0.12];
  for (let s = 0; s < segs; s++) {
    const p0 = row[s], p1 = row[(s + 1) % segs];
    const shade = 0.88 + 0.24 * hashN(seed, s, 4, 7);
    mb.tri(p0, apex, p1, tint(col, shade), tileType === undefined ? TILE.PINE : tileType, { uvScale: 1.4 });
  }
}

function addPine(mb, x, y, z, h, R, seed, opts) {
  opts = opts || {};
  const snow = !!opts.snow;
  const rng = makeRng(seed * 131 + 7);
  const barkC = snow ? [0.78, 0.72, 0.68] : [0.86, 0.76, 0.64];
  mb.lathe(x, y - 0.15, z, [[R * 0.17, 0], [R * 0.13, h * 0.12], [R * 0.09, h * 0.45], [R * 0.045, h * 0.9]], 7, TILE.BARK, barkC, { uvScale: 1.5 });
  const tiers = opts.tiers || 5;
  const leafCol = snow ? [0.80, 0.94, 0.98] : [1.0, 1.06, 0.92];
  const snowCol = [0.96, 0.98, 1.0];
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const cy = y + h * (0.17 + 0.60 * t);
    const tr = R * (1.0 - 0.74 * t) * rng.range(0.92, 1.12);
    const th = h * (0.33 - 0.09 * t);
    addSpruceTier(mb, x + rng.range(-0.1, 0.1), cy, z + rng.range(-0.1, 0.1), tr, th, 7, seed + i * 13.7, leafCol);
    if (snow) addSpruceTier(mb, x, cy + th * 0.14, z, tr * 0.67, th * 0.63, 7, seed + i * 17.3 + 4, snowCol, TILE.SNOW);
  }
  // tip
  if (!snow) addSpruceTier(mb, x, y + h * 0.76, z, R * 0.14, h * 0.26, 5, seed + 99, leafCol);
}

function addBroadleaf(mb, x, y, z, h, R, seed, opts) {
  opts = opts || {};
  const palette = opts.palette || 'green';
  const rng = makeRng(seed * 977 + 3);
  const gold = palette === 'gold';
  const snow = palette === 'snow';
  const barkCol = gold ? [0.9, 0.87, 0.8] : (snow ? [0.74, 0.7, 0.68] : [0.84, 0.74, 0.62]);
  const barkTile = gold ? TILE.FUR : TILE.BARK;
  mb.lathe(x, y - 0.15, z, [[R * 0.24, 0], [R * 0.2, h * 0.06], [R * 0.145, h * 0.2], [R * 0.1, h * 0.42], [R * 0.055, h * 0.62]], 7, barkTile, barkCol, { uvScale: 1.7 });
  if (gold) {
    // birch / aspen dark bands
    for (let i = 0; i < 5; i++) {
      const a = rng.range(0, TAU), yy = y + h * rng.range(0.06, 0.5);
      mb.box(x + Math.cos(a) * R * 0.13, yy, z + Math.sin(a) * R * 0.13, R * 0.1, 0.1, R * 0.1, TILE.BARK, [0.35, 0.32, 0.3], { rotY: a, shade: false });
    }
  }
  const leafTile = gold ? TILE.GRASS : TILE.LEAF;
  const baseCol = gold ? [1.34, 0.93, 0.30] : (snow ? [0.78, 0.9, 0.94] : [1.0, 1.04, 0.94]);
  const nBlobs = opts.blobs || 6;
  const blobs = [];
  const core = [x, y + h * 0.78, z];
  blobs.push([core[0], core[1], core[2], R * 1.04, R * 0.66, R * 1.0]);
  for (let i = 1; i < nBlobs; i++) {
    const a = (i - 1) / (nBlobs - 1) * TAU + rng.range(-0.3, 0.3);
    const rr = R * rng.range(0.58, 0.86);
    blobs.push([core[0] + Math.cos(a) * rr, core[1] + rng.range(-0.28, 0.42) * R * 0.72, core[2] + Math.sin(a) * rr, R * rng.range(0.58, 0.82), R * rng.range(0.42, 0.6), R * rng.range(0.56, 0.8)]);
  }
  // a few visible limbs reaching into the crown
  for (let i = 1; i < Math.min(blobs.length, 4); i++) {
    const b = blobs[i];
    beam3(mb, [x + rng.range(-0.15, 0.15), y + h * 0.4, z + rng.range(-0.15, 0.15)], [lerp(x, b[0], 0.7), b[1] - b[4] * 0.25, lerp(z, b[2], 0.7)], R * 0.085, R * 0.085, barkTile, tint(barkCol, 0.86), { uvScale: 1.3 });
  }
  for (let i = 0; i < blobs.length; i++) {
    const b = blobs[i];
    const c = tint(baseCol, rng.range(0.9, 1.1));
    mb.blob(b[0], b[1], b[2], b[3], b[4], b[5], seed * 3 + i * 7.1, leafTile, c, { jitter: 0.26, uvScale: 1.7, snow: snow ? [0.93, 0.96, 1.0] : null });
  }
}

function addSapling(mb, x, y, z, h, R, seed) {
  const rng = makeRng(seed * 577 + 1);
  mb.lathe(x, y - 0.1, z, [[R * 0.14, 0], [R * 0.1, h * 0.3], [R * 0.055, h * 0.9]], 6, TILE.FUR, [0.86, 0.75, 0.6], { uvScale: 1.5 });
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU + rng.range(-0.4, 0.4);
    const cy = y + h * rng.range(0.62, 0.92);
    mb.blob(x + Math.cos(a) * R * 0.32, cy, z + Math.sin(a) * R * 0.32, R * rng.range(0.52, 0.68), R * rng.range(0.48, 0.62), R * rng.range(0.52, 0.68), seed + i * 9.7, TILE.LEAF, tint([1.16, 1.16, 0.84], rng.range(0.9, 1.08)), { jitter: 0.24, uvScale: 1.3 });
  }
}

function addTreeToBuilder(mb, tree, lx, ly, lz) {
  if (tree.kind === 'pine') addPine(mb, lx, ly, lz, tree.h, tree.R, tree.seed, { snow: tree.snow });
  else if (tree.kind === 'sapling') addSapling(mb, lx, ly, lz, tree.h, tree.R, tree.seed);
  else addBroadleaf(mb, lx, ly, lz, tree.h, tree.R, tree.seed, { palette: tree.palette || 'green' });
}

// Log used both for lying pickups and cabin walls
function addRoundLog(mb, a, b, r, tile, col, capCol, segs) {
  const dir = V3.sub(b, a), len = V3.len(dir);
  if (len < 1e-5) return;
  const yA = V3.scale(dir, 1 / len);
  const ref = Math.abs(yA[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  const xA = V3.norm(V3.cross(ref, yA));
  const zA = V3.cross(xA, yA);
  const M = m4basis(a, xA, yA, zA);
  mb.push(M);
  mb.lathe(0, 0, 0, [[r * 0.94, 0], [r, Math.min(0.05, len * 0.2)], [r * 0.99, len * 0.5], [r, len - Math.min(0.05, len * 0.2)], [r * 0.94, len]], segs || 8, tile || TILE.BARK, col || [0.8, 0.7, 0.56], { caps: true, capCol: capCol || [1.05, 0.88, 0.62], uvScale: 1.5 });
  mb.pop();
}

// ------------------------------- landscape props ----------------------------
function addGrassTuft(mb, x, y, z, rng, scale, baseCol) {
  const blades = 4 + (rng() < 0.5 ? 1 : 0);
  for (let i = 0; i < blades; i++) {
    const a = rng.range(0, TAU), len = scale * rng.range(0.32, 0.62);
    const w = 0.045 * scale * rng.range(0.7, 1.2);
    const ox = Math.cos(a), oz = Math.sin(a);
    const px = -oz, pz = ox;
    const tipOff = rng.range(0.08, 0.24) * scale;
    const bx = x + ox * rng.range(0.0, 0.15) * scale, bz = z + oz * rng.range(0.0, 0.15) * scale;
    const tip = [bx + ox * tipOff, y + len, bz + oz * tipOff];
    const pL = [bx - px * w, y - 0.03, bz - pz * w], pR = [bx + px * w, y - 0.03, bz + pz * w];
    const c = tint(baseCol, rng.range(0.78, 1.15));
    mb.tri(pL, tip, pR, c, TILE.FUR, { uvScale: 2.2 });
    mb.tri(pL, pR, tip, tint(c, 0.88), TILE.FUR, { uvScale: 2.2 });
  }
}

function addFlower(mb, x, y, z, rng) {
  const cols = [[1.15, 1.08, 0.95], [1.15, 0.9, 0.25], [0.85, 0.62, 1.1], [1.05, 0.55, 0.62], [0.72, 0.86, 1.15]];
  const c = cols[Math.floor(rng() * cols.length)];
  const h = rng.range(0.22, 0.4);
  const lean = rng.range(-0.08, 0.08), leanZ = rng.range(-0.08, 0.08);
  beam3(mb, [x, y, z], [x + lean, y + h, z + leanZ], 0.025, 0.025, TILE.FUR, [0.42, 0.62, 0.28], { uvScale: 1, shade: false });
  const cx = x + lean, cy = y + h + 0.03, cz = z + leanZ;
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU + rng() * 0.4;
    const px = cx + Math.cos(a) * 0.075, pz = cz + Math.sin(a) * 0.075;
    mb.tri([cx, cy, cz], [px, cy + 0.035, pz], [cx + Math.cos(a + 0.7) * 0.075, cy, cz + Math.sin(a + 0.7) * 0.075], c, TILE.FUR, { doubleSided: true, uvScale: 1, emit: 0.06 });
  }
  mb.sphere(cx, cy + 0.015, cz, 0.035, 0.035, 0.035, 5, 3, TILE.FUR, tint(c, 0.7), { emit: 0.06 });
}

function addReeds(mb, x, y, z, rng) {
  const n = 5 + Math.floor(rng() * 4);
  for (let i = 0; i < n; i++) {
    const a = rng.range(0, TAU), off = rng.range(0, 0.3);
    const bx = x + Math.cos(a) * off, bz = z + Math.sin(a) * off;
    const h = rng.range(0.9, 1.7);
    const lean = rng.range(-0.16, 0.16), lz = rng.range(-0.16, 0.16);
    const col = tint([0.62, 0.72, 0.36], rng.range(0.8, 1.1));
    beam3(mb, [bx, y - 0.1, bz], [bx + lean, y + h, bz + lz], 0.035, 0.035, TILE.FUR, col, { uvScale: 1, shade: false });
    if (i < 2) {
      // cattail head
      const tx = bx + lean * 0.9, ty = y + h * 0.86, tz = bz + lz * 0.9;
      mb.cyl(tx, ty, tz, 0.055, 0.05, 0.26, 6, TILE.BARK, [0.62, 0.4, 0.24], { uvScale: 0.7 });
    }
  }
}

function addBoulder(mb, x, z, rx, ry, rz, seed, opts) {
  opts = opts || {};
  const y = terrainH(x, z);
  const col = opts.col || mixCol([0.72, 0.7, 0.67], [0.86, 0.83, 0.78], hashN(seed, 1, 2, 3));
  mb.rock(x, y + ry * 0.45, z, rx, ry, rz, seed, TILE.ROCK, col, { jitter: 0.3, uvScale: 2.2, moss: opts.moss === false ? null : [0.62, 0.78, 0.5] });
  World.boulders.push({ x, z, r: Math.max(rx, rz) * 0.82, seed });
  if (Math.hypot(x, z) < 90 && opts.collide !== false && rx > 0.65) World.colliders.push({ x, z, r: Math.max(rx, rz) * 0.78, kind: 'rock' });
}

function buildCamp(mb) {
  const cx = CAMP.x, cz = CAMP.z, y = terrainH(cx, cz);
  const rot = CAMP.rot;
  const wood = [0.74, 0.62, 0.5], dark = [0.52, 0.42, 0.34], canvas = [0.76, 0.66, 0.5];
  mb.push(m4mul(m4translate(cx, y, cz), m4rotY(rot)));
  // posts (front taller than back so the tarp reads from every angle)
  const posts = [[-1.25, 1.15, 2.48], [1.25, 1.15, 2.48], [-1.25, -1.05, 1.12], [1.25, -1.05, 1.12]];
  for (const p of posts) mb.box(p[0], p[2] / 2 - 0.1, p[1], 0.15, p[2] + 0.2, 0.15, TILE.WOOD, [1.08, 0.9, 0.69], { uvScale: 1.2 });
  // ridge + side beams
  mb.box(0, 2.47, 1.15, 2.95, 0.15, 0.15, TILE.WOOD, [1.08, 0.9, 0.69], { uvScale: 1.2 });
  mb.box(0, 1.11, -1.05, 2.95, 0.14, 0.14, TILE.WOOD, [1.08, 0.9, 0.69], { uvScale: 1.2 });
  for (const sx of [-1.25, 1.25]) beam3(mb, [sx, 2.47, 1.15], [sx, 1.11, -1.05], 0.12, 0.12, TILE.WOOD, [0.82, 0.66, 0.5], { uvScale: 1.2 });
  // patched canvas tarp roof (double sided, sagging gently between the poles)
  const tCol = [1.06, 0.9, 0.66], tCol2 = [0.88, 0.7, 0.48];
  const n = 5;
  for (let i = 0; i < n; i++) {
    const u0 = -1.55 + 3.1 * i / n, u1 = -1.55 + 3.1 * (i + 1) / n;
    const zf0 = 1.72, zb0 = -1.42;
    const sag = 0.07 * Math.sin((i + 0.5) / n * PI);
    mb.quad([u0, 1.09, zb0], [u0, 2.55 - sag, zf0], [u1, 2.55 - sag, zf0], [u1, 1.09, zb0], i % 2 ? tCol : tCol2, TILE.FUR, { doubleSided: true, uvScale: 1.5, shade: false });
  }
  // root mat + blanket
  mb.box(0, 0.04, 0, 2.2, 0.06, 2.0, TILE.FUR, [0.55, 0.48, 0.38], { uvScale: 1.5 });
  mb.box(-0.25, 0.12, 0.1, 1.15, 0.08, 1.7, TILE.FUR, [0.68, 0.42, 0.32], { uvScale: 1.2 });
  mb.sphere(-0.25, 0.2, -0.55, 0.32, 0.12, 0.2, 6, 4, TILE.FUR, [0.9, 0.84, 0.72], { uvScale: 1 });
  // crate
  mb.box(0.82, 0.3, 0.75, 0.62, 0.6, 0.62, TILE.WOOD, [0.72, 0.62, 0.48], { uvScale: 1.1, rotY: 0.2 });
  mb.box(0.82, 0.62, 0.75, 0.68, 0.07, 0.68, TILE.WOOD, dark, { uvScale: 1.1, rotY: 0.2 });
  // small pot
  mb.lathe(-0.72, 0.08, 0.85, [[0.12, 0], [0.17, 0.08], [0.16, 0.2], [0.18, 0.24]], 8, TILE.FLINT, [0.62, 0.64, 0.7], { uvScale: 0.7 });
  // fire ring
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU;
    mb.rock(Math.cos(a) * 0.42, 0.11, 1.95 + Math.sin(a) * 0.42, 0.16, 0.12, 0.16, 40 + i, TILE.STONE, [0.7, 0.67, 0.63], { jitter: 0.2, uvScale: 1 });
  }
  mb.box(0.02, 0.1, 1.95, 0.42, 0.1, 0.1, TILE.BARK, [0.45, 0.36, 0.3], { rotY: 0.5 });
  mb.box(-0.04, 0.12, 2.0, 0.4, 0.1, 0.1, TILE.BARK, [0.38, 0.3, 0.25], { rotY: -0.6 });
  mb.pop();
  // colliders for the lean-to posts/crate
  const col = (lx, lz, r) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    World.colliders.push({ x: cx + lx * c + lz * s, z: cz - lx * s + lz * c, r, kind: 'camp' });
  };
  col(-1.25, 1.15, 0.28); col(1.25, 1.15, 0.28); col(0.82, 0.75, 0.45);
  // where the dog waits (in front of the lean-to, beside the fire ring)
  // beside the fire ring, not in it: local (-0.85, 2.35) sits clear of the stones and crate
  World.campDogPos = { x: cx + (-0.85) * Math.cos(rot) + 2.35 * Math.sin(rot), z: cz - (-0.85) * Math.sin(rot) + 2.35 * Math.cos(rot) };
  World.colliders.push({ x: cx, z: cz, r: 1.9, kind: 'camp' }); // keep player out of the tarp interior
}

function addWarrenBody(mb, w, idx) {
  const y = terrainH(w.x, w.z);
  const dirtA = [0.82, 0.68, 0.5], dirtB = [0.7, 0.57, 0.41], dirtC = [0.6, 0.48, 0.35];
  const S = 300 + idx * 17.3;
  // main mound with smaller shoulder lobes and grassy turf on the crown
  mb.blob(w.x, y + 0.12, w.z - 0.05, 1.72, 0.56, 1.25, S, TILE.DIRT, dirtA, { jitter: 0.22, uvScale: 1.8 });
  mb.blob(w.x - 0.95, y + 0.1, w.z + 0.12, 0.95, 0.42, 0.86, S + 3.1, TILE.DIRT, dirtB, { jitter: 0.26, uvScale: 1.6 });
  mb.blob(w.x + 0.92, y + 0.08, w.z - 0.14, 1.0, 0.4, 0.8, S + 6.7, TILE.DIRT, dirtC, { jitter: 0.26, uvScale: 1.6 });
  // turf patches so it sits in the meadow rather than reading as a mud shell
  mb.blob(w.x - 0.5, y + 0.5, w.z - 0.45, 0.85, 0.24, 0.62, S + 9.2, TILE.LEAF, [1.0, 1.05, 0.82], { jitter: 0.3, uvScale: 1.5 });
  mb.blob(w.x + 0.62, y + 0.45, w.z - 0.5, 0.72, 0.2, 0.52, S + 12.8, TILE.LEAF, [0.9, 1.0, 0.8], { jitter: 0.3, uvScale: 1.5 });
  mb.blob(w.x + 0.15, y + 0.46, w.z + 0.15, 0.55, 0.16, 0.42, S + 15.4, TILE.GRASS, [1.02, 1.0, 0.78], { jitter: 0.3, uvScale: 1.3 });
  // burrow entrances: raised earth rims with dark mouths tucked inside
  const holes = [[-0.68, 0.72, 1.0], [0.58, 0.56, 0.86], [0.0, 0.96, 1.08]];
  for (let i = 0; i < holes.length; i++) {
    const hx = holes[i][0], hz = holes[i][1], sc = holes[i][2];
    mb.blob(w.x + hx, y + 0.16, w.z + hz - 0.1, 0.44 * sc, 0.31 * sc, 0.32 * sc, S + 20 + i * 4.3, TILE.DIRT, tint(dirtA, 0.9), { jitter: 0.24, uvScale: 1.2 });
    mb.sphere(w.x + hx, y + 0.16, w.z + hz + 0.09, 0.27 * sc, 0.215 * sc, 0.17 * sc, 8, 5, TILE.FLINT, [0.075, 0.055, 0.045], { uvScale: 0.7 });
  }
  // roots, pebbles and a scatter of tufts and flowers around the base
  const rng = makeRng(600 + idx * 17);
  beam3(mb, [w.x - 1.15, y + 0.34, w.z - 0.25], [w.x - 1.72, y + 0.08, w.z - 0.65], 0.09, 0.09, TILE.BARK, [0.66, 0.52, 0.38], { uvScale: 1 });
  beam3(mb, [w.x + 1.1, y + 0.3, w.z + 0.3], [w.x + 1.6, y + 0.05, w.z + 0.62], 0.075, 0.075, TILE.BARK, [0.6, 0.47, 0.34], { uvScale: 1 });
  for (let i = 0; i < 6; i++) {
    const a = rng.range(0, TAU), rr = rng.range(1.2, 1.9);
    const px = w.x + Math.cos(a) * rr, pz = w.z + Math.sin(a) * rr * 0.8;
    const pr = rng.range(0.11, 0.2);
    mb.blob(px, terrainH(px, pz) + pr * 0.4, pz, pr, pr * 0.6, pr, 40 + i + idx * 7, TILE.STONE, tint([0.82, 0.8, 0.76], rng.range(0.85, 1.05)), { jitter: 0.22, uvScale: 0.8 });
  }
  for (let i = 0; i < 11; i++) {
    const a = rng.range(0, TAU), rr = rng.range(0.85, 1.75);
    const gx = w.x + Math.cos(a) * rr, gz = w.z + Math.sin(a) * rr * 0.82;
    addGrassTuft(mb, gx, terrainH(gx, gz), gz, rng, rng.range(0.85, 1.3), mixCol([0.7, 0.88, 0.42], [0.86, 0.9, 0.46], rng()));
  }
  for (let i = 0; i < 3; i++) {
    const a = rng.range(0, TAU), rr = rng.range(1.5, 2.1);
    const fx = w.x + Math.cos(a) * rr, fz = w.z + Math.sin(a) * rr;
    addFlower(mb, fx, terrainH(fx, fz), fz, rng);
  }
}

function buildStaticScene() {
  const mb = new MeshBuilder();
  const rng = makeRng(4242);
  // boulders (curated + scattered)
  const fixedBoulders = [
    [31.0, 27.6, 1.7, 1.1, 1.4], [37.8, 22.4, 1.35, 0.9, 1.2], [38.4, 27.2, 1.9, 1.2, 1.5], [30.2, 22.0, 1.05, 0.7, 0.95],
    [41.0, 24.6, 1.25, 0.85, 1.1], [-24.0, 18.8, 0.85, 0.6, 0.8], [-39.5, 17.5, 1.15, 0.8, 1.0], [-23.5, 9.5, 0.8, 0.55, 0.75],
    [43.2, 8.0, 1.3, 0.9, 1.15], [24.5, -16.5, 1.35, 0.95, 1.1], [-52.0, 4.0, 1.4, 1.0, 1.2], [55.0, 24.0, 1.5, 1.05, 1.3],
    [-10.0, -28.0, 1.25, 0.9, 1.1], [11.5, -33.0, 1.2, 0.85, 1.05], [-22.0, -40.0, 1.5, 1.05, 1.3], [24.0, -46.0, 1.35, 1.0, 1.2]
  ];
  fixedBoulders.forEach((b, i) => addBoulder(mb, b[0], b[1], b[2], b[3], b[4], 500 + i * 3.1, { moss: i < 8 }));
  // scattered small rocks for texture (no colliders)
  for (let i = 0; i < 46; i++) {
    const a = rng.range(0, TAU), rr = Math.sqrt(rng()) * 78;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    if (distToSite(x, z) < 6.5 || distToPond(x, z) < 9 || distToCamp(x, z) < 4.5 || pathDistance(x, z) < 2.0) continue;
    if (terrainH(x, z) < POND.waterY + 0.4 && distToPond(x, z) < 12) continue;
    const rx = rng.range(0.22, 0.5), ry = rx * rng.range(0.5, 0.8);
    mb.blob(x, terrainH(x, z) + ry * 0.5, z, rx, ry, rx * rng.range(0.75, 1.1), 70 + i * 4.3, TILE.ROCK, tint([0.74, 0.72, 0.68], rng.range(0.82, 1.08)), { jitter: 0.24, uvScale: 1.5 });
  }
  // snow-zone boulders
  for (let i = 0; i < 14; i++) {
    const a = rng.range(0, TAU), rr = rng.range(8, 32);
    const x = Math.cos(a) * rr - 2, z = -74 + Math.sin(a) * rr * 0.5;
    if (Math.hypot(x, z) > 86) continue;
    if (SNOW_NODE_DEFS.some(n => Math.hypot(x - n.x, z - n.z) < 3.0)) continue;
    const rx = rng.range(0.5, 1.1), ry = rx * rng.range(0.55, 0.85);
    mb.blob(x, terrainH(x, z) + ry * 0.35, z, rx, ry, rx * rng.range(0.8, 1.1), 130 + i * 3.7, TILE.ROCK, tint([0.72, 0.74, 0.8], rng.range(0.85, 1.06)), { jitter: 0.3, uvScale: 2.0, snow: [0.92, 0.95, 1.0] });
  }
  // camp + warrens
  buildCamp(mb);
  WARRENS.forEach((w, i) => addWarrenBody(mb, w, i));
  // pond reeds
  for (let i = 0; i < 26; i++) {
    const a = rng.range(0, TAU), rr = rng.range(8.6, 11.0);
    const x = POND.x + Math.cos(a) * rr, z = POND.z + Math.sin(a) * rr;
    const h = terrainH(x, z);
    if (h < POND.waterY - 0.35 || h > POND.waterY + 0.55) continue;
    addReeds(mb, x, h, z, rng);
  }
  // grass tufts
  let placed = 0, tries = 0;
  while (placed < 1150 && tries < 6000) {
    tries++;
    const a = rng.range(0, TAU), rr = Math.sqrt(rng()) * 82;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    const h = terrainH(x, z);
    if (h > SNOWLINE - 2.2) continue;
    if (distToSite(x, z) < 5.0) continue;
    if (distToPond(x, z) < 8.5 && h < POND.waterY + 0.15) continue;
    if (distToPond(x, z) < 11.8 && h < POND.waterY + 0.05) continue;
    if (distToCamp(x, z) < 3.2) continue;
    const pd = pathDistWeighted(x, z);
    if (pd < 0.1 && rng() < 0.86) continue;
    if (terrainSlope(x, z) > 0.9) continue;
    const n = fbm2(x * 0.09 + 3, z * 0.09 - 1, 71, 2);
    const col = mixCol([0.74, 0.92, 0.44], [0.9, 0.95, 0.48], n);
    const dry = smoothstep(0.55, 0.8, fbm2(x * 0.05 + 9, z * 0.05 + 2, 72, 2));
    addGrassTuft(mb, x, h, z, rng, rng.range(0.75, 1.35) * (1 - pd * 0.2), mixCol(col, [1.02, 0.92, 0.5], dry * 0.4));
    placed++;
  }
  // wildflowers
  placed = 0; tries = 0;
  while (placed < 170 && tries < 1800) {
    tries++;
    const a = rng.range(0, TAU), rr = Math.sqrt(rng()) * 66;
    const x = Math.cos(a) * rr - 4, z = Math.sin(a) * rr + 10;
    const h = terrainH(x, z);
    if (h > 16 || distToSite(x, z) < 6.5 || distToPond(x, z) < 12.2 || distToCamp(x, z) < 4 || pathDistWeighted(x, z) < 0.4) continue;
    if (fbm2(x * 0.07 + 21, z * 0.07 + 5, 73, 2) < 0.46) continue;
    addFlower(mb, x, h, z, rng);
    placed++;
  }
  // background forest
  const staticTrees = [];
  const avoidPts = [{ x: SPAWN.x, z: SPAWN.z, r: 6.5 }];
  World.trees.forEach(t => avoidPts.push({ x: t.x, z: t.z, r: 4.2 }));
  SNOW_NODE_DEFS.forEach(n => avoidPts.push({ x: n.x, z: n.z, r: 3.4 }));
  World.boulders.forEach(b => avoidPts.push({ x: b.x, z: b.z, r: b.r + 1.0 }));
  const canPlaceBgTree = (x, z, margin) => {
    const r = Math.hypot(x, z);
    if (r > 108) return false;
    if (distToSite(x, z) < 16.5 + margin) return false;
    if (distToPond(x, z) < 12.8 + margin * 0.5) return false;
    if (distToCamp(x, z) < 7 + margin * 0.4) return false;
    if (pathDistance(x, z) < 3.6 + margin) return false;
    for (const w of WARRENS) if (Math.hypot(x - w.x, z - w.z) < 5.4 + margin) return false;
    if (Math.hypot(x - OUTCROP.x, z - OUTCROP.z) < 8.5 + margin) return false;
    for (const p of avoidPts) if (Math.hypot(x - p.x, z - p.z) < p.r + margin) return false;
    if (Math.hypot(x - World.campDogPos.x, z - World.campDogPos.z) < 5) return false;
    // keep the first steps from spawn open toward the cabin
    if (Math.abs(x) < 6 && z > 5 && z < 44) return false;
    if (World.bushes.some(b => Math.hypot(x - b.x, z - b.z) < 2.6)) return false;
    return true;
  };
  let tcount = 0, attempts = 0;
  while (tcount < 190 && attempts < 9000) {
    attempts++;
    const a = rng.range(0, TAU), rr = 22 + Math.sqrt(rng()) * 84;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    if (!canPlaceBgTree(x, z, 0)) continue;
    const h = terrainH(x, z);
    if (terrainSlope(x, z) > 1.15) continue;
    // overlap guard against already placed static trees
    let tooClose = false;
    for (let i = 0; i < staticTrees.length; i++) {
      const t = staticTrees[i];
      const rr2 = (t.R + 2.2);
      if ((x - t.x) * (x - t.x) + (z - t.z) * (z - t.z) < rr2 * rr2 * 0.55) { tooClose = true; break; }
    }
    if (tooClose) continue;
    const snowZone = h > SNOWLINE - 4.5 || z < -46;
    const roll = rng();
    let tree;
    if (snowZone) {
      tree = { kind: 'pine', x, z, y: h, h: rng.range(8.5, 13.5), R: rng.range(2.0, 2.9), seed: 1000 + tcount * 3.7, snow: true, palette: null, bg: true };
    } else if (roll < 0.44) {
      tree = { kind: 'pine', x, z, y: h, h: rng.range(8.5, 13), R: rng.range(1.9, 2.8), seed: 1000 + tcount * 3.7, snow: false, palette: null, bg: true };
    } else if (roll < 0.8) {
      tree = { kind: 'oak', x, z, y: h, h: rng.range(8.5, 12), R: rng.range(2.2, 3.2), seed: 1000 + tcount * 3.7, palette: 'green', bg: true };
    } else if (roll < 0.93) {
      tree = { kind: 'oak', x, z, y: h, h: rng.range(9.5, 13.5), R: rng.range(1.8, 2.5), seed: 1000 + tcount * 3.7, palette: 'gold', bg: true };
    } else {
      tree = { kind: 'oak', x, z, y: h, h: rng.range(7.5, 10), R: rng.range(2.2, 3.0), seed: 1000 + tcount * 3.7, palette: 'snow', bg: true };
    }
    // slight sinking so trunks meet slopes
    addTreeToBuilder(mb, tree, x, h, z);
    staticTrees.push(tree);
    if (rr < 89) World.colliders.push({ x, z, r: tree.kind === 'pine' ? 0.5 : 0.52, kind: 'tree' });
    tcount++;
  }
  // hand-placed snow-laden pines around the high plateau and its approach
  const snowPines = [
    [-20, -61, 11.5, 2.5], [19, -62, 12.2, 2.7], [-27, -68, 12.8, 2.9], [25, -71, 13.2, 3.0],
    [-25, -79, 11.0, 2.5], [27, -82, 12.6, 2.8], [-34, -72, 13.0, 3.0], [32, -66, 11.6, 2.6],
    [-21, -55, 10.2, 2.3], [23, -54, 10.8, 2.4], [37, -79, 12.0, 2.7], [-38, -81, 13.4, 3.0],
    [-15, -91, 12.5, 2.9], [15, -91, 12.0, 2.8], [-29, -90, 13.5, 3.1], [29, -91, 13.0, 3.0],
    [-11.5, -63.5, 10.0, 2.3], [12.5, -63.0, 10.6, 2.4], [-24, -76, 11.4, 2.6], [20.5, -73.5, 11.8, 2.7],
    [-9.5, -86.5, 12.0, 2.7], [20, -86, 11.0, 2.5], [7.5, -87.5, 10.5, 2.4]
  ];
  snowPines.forEach((p, i) => {
    const x = p[0], z = p[1], h = terrainH(x, z);
    if (SNOW_NODE_DEFS.some(n => Math.hypot(x - n.x, z - n.z) < 3.6)) return;
    const tree = { kind: 'pine', x, z, y: h, h: p[2], R: p[3], seed: 3100 + i * 4.3, snow: true, palette: null, bg: true };
    addTreeToBuilder(mb, tree, x, h, z);
    tcount++;
    if (Math.hypot(x, z) < 89) World.colliders.push({ x, z, r: 0.5, kind: 'tree' });
  });
  World.staticTreeCount = tcount;
  World.meshes.staticMesh = uploadMesh(mb);
}

// ------------------------------- harvestable trees --------------------------
function defineTrees() {
  const defs = [
    ['oak', -11, 14, 1.05, 'green'], ['oak', -18, 5, 1.0, 'green'], ['pine', 14.5, 14.2, 1.04, null], ['oak', 19, 6, 1.1, 'gold'],
    ['pine', -13, -5, 1.08, null], ['oak', 12, -9, 1.0, 'green'], ['oak', -22, -9, 1.05, 'gold'], ['pine', 23, -4, 1.05, null],
    ['oak', -33, 33, 0.98, 'green'], ['oak', 35, 9, 1.05, 'green'], ['pine', 9, 24, 1.0, null], ['oak', -9, 39, 0.95, 'gold'],
    ['oak', -23, 1, 1.05, 'green'], ['pine', 44, 26, 1.05, null], ['oak', 30, 35, 1.02, 'green'],
    ['sapling', -7, 10, 1.0], ['sapling', 10, 11, 1.0], ['sapling', -10, 21, 1.0], ['sapling', 7, 20, 1.0],
    ['sapling', -16, 19, 1.05], ['sapling', 18, 13, 1.0], ['sapling', 12, 7, 1.0], ['sapling', -5, 31, 1.0],
    ['sapling', 6, 34, 1.0], ['sapling', 23, 29, 1.0], ['sapling', -23, 36, 1.02], ['sapling', 29, 17, 1.0],
    ['sapling', -43, 22, 1.0], ['sapling', -34, 24.5, 1.0], ['sapling', 0, -10, 1.0], ['sapling', -2, -15, 1.0]
  ];
  defs.forEach((d, i) => {
    const kind = d[0], x = d[1], z = d[2], scale = d[3];
    const small = kind === 'sapling';
    const tree = {
      id: i, kind, x, z, y: terrainH(x, z), scale, seed: 200 + i * 5.3,
      h: small ? 4.1 * scale : (kind === 'pine' ? 11.2 : 9.8) * scale,
      R: small ? 1.05 * scale : (kind === 'pine' ? 2.35 : 2.6) * scale,
      palette: d[4] || (kind === 'pine' ? null : 'green'), snow: false,
      hits: 0, maxHits: small ? 2 : 4, state: 'standing', shake: 0, fallT: 0, fallDur: 1.05, fallTh: 0, fallDx: 0, fallDz: 1,
      carry: small ? 'pole' : 'log', itemType: small ? 'pole' : 'log', itemId: -1,
      collider: { x, z, r: small ? 0.2 : 0.52 * scale, kind: 'choppable' }
    };
    World.colliders.push(tree.collider);
    World.trees.push(tree);
  });
}

function rebuildChopMesh() {
  const mb = new MeshBuilder();
  for (const t of World.trees) {
    if (t.state === 'standing') {
      addTreeToBuilder(mb, t, t.x, t.y, t.z);
    } else {
      // stump
      const sy = t.state === 'stump' ? 0.42 : 0.5;
      const r = t.kind === 'sapling' ? 0.11 : 0.3 * t.scale;
      mb.lathe(t.x, t.y - 0.1, t.z, [[r, 0], [r * 0.92, sy]], 8, TILE.BARK, [0.72, 0.62, 0.5], { caps: true, capCol: [1.05, 0.88, 0.62], uvScale: 1.4 });
    }
  }
  uploadDynamicMesh(mb, World.chopMesh);
  World.staticShadowDirty = true;
}

function rebuildPickupsMesh() {
  const mb = new MeshBuilder();
  // loose resources
  for (const it of World.items) {
    if (!it.active) continue;
    const { x, y, z, rot, type } = it;
    const seed = it.seed || 1;
    if (type === 'stick') {
      const len = 0.82, dx = Math.cos(rot) * len, dz = Math.sin(rot) * len;
      beam3(mb, [x - dx * 0.5, y + 0.06, z - dz * 0.5], [x + dx * 0.5, y + 0.09, z + dz * 0.5], 0.07, 0.07, TILE.BARK, [1.0, 0.86, 0.64], { uvScale: 0.9 });
      beam3(mb, [x + dx * 0.1, y + 0.085, z + dz * 0.1], [x + dx * 0.34, y + 0.22, z + dz * 0.34 + 0.16], 0.042, 0.042, TILE.BARK, [0.95, 0.8, 0.6], { uvScale: 0.9 });
    } else if (type === 'stone') {
      mb.blob(x, y + 0.12, z, 0.26, 0.17, 0.21, seed, TILE.STONE, [0.9, 0.9, 0.9], { jitter: 0.2, uvScale: 1.0 });
      mb.blob(x + 0.12, y + 0.07, z + 0.16, 0.13, 0.09, 0.12, seed + 3, TILE.STONE, [0.78, 0.78, 0.8], { jitter: 0.2, uvScale: 0.8 });
    } else if (type === 'sharp') {
      mb.push(m4mul(m4translate(x, y + 0.02, z), m4rotY(rot)));
      mb.blob(0, 0.13, 0, 0.14, 0.27, 0.19, seed, TILE.FLINT, [0.72, 0.78, 0.9], { jitter: 0.16, uvScale: 0.8, emit: 0.07 });
      mb.push(m4mul(m4translate(0.16, 0.02, 0.12), m4mul(m4rotZ(-0.55), m4rotX(0.3))));
      mb.blob(0, 0.1, 0, 0.09, 0.2, 0.11, seed + 2, TILE.FLINT, [0.64, 0.7, 0.84], { jitter: 0.14, uvScale: 0.8, emit: 0.07 });
      mb.pop(); mb.pop();
    } else if (type === 'iron') {
      mb.blob(x, y + 0.26, z, 0.42, 0.36, 0.38, seed, TILE.ORE, [0.95, 0.92, 0.88], { jitter: 0.25, uvScale: 1.2, snow: [0.9, 0.94, 0.98] });
      for (let i = 0; i < 4; i++) {
        const a = i / 4 * TAU + seed;
        mb.blob(x + Math.cos(a) * 0.28, y + 0.2 + (i % 2) * 0.16, z + Math.sin(a) * 0.28, 0.13, 0.11, 0.13, seed + i * 3, TILE.ORE, [1.25, 0.78, 0.48], { jitter: 0.2, uvScale: 0.8, emit: 0.05 });
      }
    } else if (type === 'quartz') {
      mb.blob(x, y + 0.12, z, 0.42, 0.24, 0.4, seed, TILE.ROCK, [0.52, 0.56, 0.64], { jitter: 0.22, uvScale: 1.2 });
      const offs = [[0, 0, 0, 0.62, 0.13], [0.24, 0.1, 0.12, 0.42, 0.1], [-0.2, 0.15, 0.16, 0.48, 0.09], [-0.08, 0.16, -0.24, 0.55, 0.11], [0.17, 0.05, -0.2, 0.34, 0.075]];
      for (let i = 0; i < offs.length; i++) {
        const o = offs[i];
        mb.push(m4mul(m4translate(x + o[0], y + o[1], z + o[2]), m4mul(m4rotY(i * 1.7 + seed), m4mul(m4rotZ((i % 2 ? 1 : -1) * 0.2), m4rotX((i - 2) * 0.07)))));
        const r = o[4];
        mb.lathe(0, 0, 0, [[r, 0], [r * 1.05, 0.06], [r * 0.92, o[3] * 0.72], [0.002, o[3]]], 5, TILE.QUARTZ, [0.76, 0.92, 1.0], { caps: true, emit: 0.36, uvScale: 0.8 });
        mb.pop();
      }
    } else if (type === 'log') {
      const dx = Math.sin(rot) * 1.5, dz = Math.cos(rot) * 1.5;
      addRoundLog(mb, [x - dx, y + 0.3, z - dz], [x + dx, y + 0.3, z + dz], 0.29, TILE.BARK, [0.86, 0.72, 0.56], [1.08, 0.88, 0.62], 9);
      beam3(mb, [x + dx * 0.3, y + 0.35, z + dz * 0.3], [x + dx * 0.55, y + 0.8, z + dz * 0.55], 0.08, 0.08, TILE.BARK, [0.82, 0.68, 0.52], { uvScale: 0.9 });
    } else if (type === 'pole') {
      const dx = Math.sin(rot) * 2.0, dz = Math.cos(rot) * 2.0;
      addRoundLog(mb, [x - dx, y + 0.15, z - dz], [x + dx, y + 0.15, z + dz], 0.11, TILE.FUR, [0.92, 0.8, 0.64], [1.02, 0.86, 0.64], 7);
      const lx = x + dx * 0.55, lz = z + dz * 0.55;
      mb.blob(lx, y + 0.36, lz, 0.24, 0.17, 0.2, seed, TILE.LEAF, [1.1, 1.12, 0.84], { jitter: 0.22, uvScale: 1.0 });
      mb.blob(lx - 0.3, y + 0.28, lz - 0.1, 0.2, 0.14, 0.18, seed + 4, TILE.LEAF, [1.0, 1.05, 0.8], { jitter: 0.22, uvScale: 1.0 });
    }
  }
  // berry bushes
  for (const b of World.bushes) {
    const seed = b.seed;
    mb.blob(b.x, b.y + 0.42, b.z, 0.72, 0.56, 0.68, seed, TILE.LEAF, [0.92, 1.0, 0.82], { jitter: 0.28, uvScale: 1.5 });
    mb.blob(b.x - 0.48, b.y + 0.36, b.z + 0.22, 0.52, 0.42, 0.5, seed + 3.1, TILE.LEAF, [0.82, 0.96, 0.8], { jitter: 0.28, uvScale: 1.4 });
    mb.blob(b.x + 0.46, b.y + 0.38, b.z - 0.16, 0.56, 0.44, 0.52, seed + 7.7, TILE.LEAF, [1.0, 1.04, 0.82], { jitter: 0.28, uvScale: 1.4 });
    mb.blob(b.x + 0.06, b.y + 0.78, b.z + 0.06, 0.46, 0.36, 0.44, seed + 9.3, TILE.LEAF, [0.95, 1.02, 0.8], { jitter: 0.26, uvScale: 1.4 });
    for (let i = 0; i < b.berries; i++) {
      const a = i / b.max * TAU * 2.0 + seed, rr = 0.42 + 0.22 * ((i * 7) % 3) / 2;
      const by = b.y + 0.5 + 0.22 * ((i * 5) % 4) / 3;
      mb.sphere(b.x + Math.cos(a) * rr, by, b.z + Math.sin(a) * rr, 0.085, 0.085, 0.085, 6, 4, TILE.FUR, [1.15, 0.14, 0.2], { emit: 0.14, uvScale: 0.5 });
    }
  }
  uploadDynamicMesh(mb, World.pickupsMesh);
}

// ------------------------------- data init ----------------------------------
function initWorldData() {
  World.colliders.length = 0; World.trees.length = 0; World.items.length = 0; World.bushes.length = 0; World.boulders.length = 0; World.warrens.length = 0;
  // warren data
  WARRENS.forEach((w, i) => { World.warrens.push({ idx: i, x: w.x, z: w.z, r: w.r, y: terrainH(w.x, w.z) }); });
  // bushes
  BERRY_BUSH_DEFS.forEach((b, i) => {
    World.bushes.push({ idx: i, x: b.x, z: b.z, y: terrainH(b.x, b.z), berries: 4, max: 4, seed: 880 + i * 4.7, regen: 0 });
  });
  // choppable trees registered before background scatter so scatter avoids them
  defineTrees();
  // snow nodes (harvestable in the high country)
  SNOW_NODE_DEFS.forEach((n, i) => {
    const it = addItem(n.type, n.x, n.z, 0.01);
    it.snowNode = true; it.hits = 0; it.maxHits = 2; it.rot = i * 1.3; it.seed = 3000 + i;
    World.snowNodes.push(it);
  });
  // loose sticks (respawn) — scattered over the valley floor and forest edges
  const rng = makeRng(1357);
  let placedSticks = 0, tries = 0;
  while (placedSticks < 52 && tries < 3000) {
    tries++;
    const a = rng.range(0, TAU), rr = 9 + Math.sqrt(rng()) * 52;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr + 8;
    if (Math.hypot(x, z) > 76) continue;
    if (terrainH(x, z) > SNOWLINE - 4) continue;
    if (distToSite(x, z) < 8.5) continue;
    if (distToPond(x, z) < 10.5) continue;
    if (distToCamp(x, z) < 4.5) continue;
    if (pathDistWeighted(x, z) < 0.55) continue;
    for (const w of WARRENS) if (Math.hypot(x - w.x, z - w.z) < 3.2) continue;
    if (Math.hypot(x - OUTCROP.x, z - OUTCROP.z) < 5) continue;
    let close = false;
    for (const it of World.items) if (it.type === 'stick' && Math.hypot(x - it.x, z - it.z) < 2.4) { close = true; break; }
    if (close) continue;
    const it = addItem('stick', x, z, rng.range(0, TAU));
    it.respawn = 26; it.seed = 4000 + placedSticks;
    placedSticks++;
  }
  // loose stones — meadow, pond shore, and rocky outcrop
  const stonePts = [[27.5, 23.5], [30.4, 24.6], [33.2, 21.6], [36.1, 24.0], [38.5, 20.6], [40.6, 26.0], [34.5, 29.2], [29.2, 28.8],
    [-21.6, 15.6], [-25.1, 16.8], [-36.2, 19.6], [-41.6, 16.2], [-40.5, 22.8], [-24.5, 7.2], [-8.0, 6.5], [7.2, 7.6], [10.2, 26.8], [-9.4, 23.4],
    [17.5, 37.5], [-3.5, 37.0], [-20.0, 38.5], [22.5, 18.5], [-11.5, -2.5], [7.5, -4.5], [40.5, 30.5], [-30.0, 38.0], [-47.0, 27.0], [13.0, 8.0], [-15.0, 27.0]];
  stonePts.forEach((p, i) => {
    const it = addItem('stone', p[0], p[1], i * 1.7);
    it.respawn = -1; it.seed = 4500 + i;
  });
  // sharp stones — around the rocky outcrop
  [[28.2, 26.0], [33.4, 31.4], [40.3, 22.0], [26.4, 30.2]].forEach((p, i) => {
    const it = addItem('sharp', p[0], p[1], 0.6 + i * 1.9);
    it.seed = 4700 + i;
  });
  // a couple of starter sticks close to the spawn trail so the first minutes aren't a scavenger hunt
  [[-3.4, 36.2], [4.6, 32.8]].forEach((p, i) => { const it = addItem('stick', p[0], p[1], 0.7 + i * 2.2); it.respawn = 26; it.seed = 4800 + i; });
}

function addItem(type, x, z, rot) {
  const it = {
    id: World.items.length, type, x, z, y: terrainH(x, z), rot: rot || 0, active: true,
    timer: 0, respawn: -1, seed: 5000 + World.items.length, carry: type === 'log' ? 'log' : (type === 'pole' ? 'pole' : null),
    hits: 0, maxHits: 1, snowNode: false
  };
  World.items.push(it);
  return it;
}

// ------------------------------- one-time init ------------------------------
function initWorld(opts) {
  opts = opts || {};
  // dynamic mesh containers exist before data rebuilds
  World.pickupsMesh = makeDynamicMesh(9000, 16000);
  World.chopMesh = makeDynamicMesh(30000, 60000);
  initWorldData();
  buildStaticScene();
  World.meshes.terrain = buildTerrainMesh();
  World.meshes.far = buildFarMountains();
  World.meshes.water = buildWaterMesh();
  World.doorMesh = null; // built by initCabinMeshes (34-cabin.js)
  initCabin(opts);
  rebuildChopMesh();
  rebuildPickupsMesh();
}
