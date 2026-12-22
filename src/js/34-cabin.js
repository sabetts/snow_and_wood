// ---------------------------------------------------------------------------
// The cabin: footings, log walls, pole roof frame, roof, door, windows,
// hearth + chimney, fur bed, hanging lantern. Rebuilt as it is constructed.
// ---------------------------------------------------------------------------
const CABIN_ADDONS = [
  { id: 'hearth', name: 'Hearth', cost: { stones: 6, sticks: 3 }, blurb: 'Stone firebox and chimney' },
  { id: 'bed', name: 'Fur Bed', cost: { sticks: 3, pelts: 2 }, blurb: 'A warm place to rest' },
  { id: 'door', name: 'Timber Door', cost: { sticks: 3, ironstone: 1 }, blurb: 'Iron-bound plank door' },
  { id: 'windows', name: 'Glass Windows', cost: { sticks: 2, quartz: 2 }, blurb: 'Warm amber panes' },
  { id: 'lantern', name: 'Hanging Lantern', cost: { sticks: 2, ironstone: 1, quartz: 1 }, blurb: 'A light beside the door' }
];
const WALL_ORDER = [['front', 0], ['front', 1], ['left', 0], ['left', 1], ['right', 0], ['right', 1], ['back', 0], ['back', 1]];

function initCabin(opts) {
  World.cabin = { footing: false, walls: 0, poles: 0, roof: false, hearth: false, bed: false, door: false, windows: false, lantern: false, doorOpen: 0 };
  World.cabinMesh = makeDynamicMesh(24000, 50000);
  World.cabinLights = [];
  World.chimneyTop = null;
  World.doorMesh = buildDoorMesh();
  rebuildCabinMesh();
}

function cabinShellDone() { return World.cabin.footing && World.cabin.walls >= 8 && World.cabin.roof; }
function cabinAllDone() {
  const c = World.cabin;
  return cabinShellDone() && c.hearth && c.bed && c.door && c.windows && c.lantern;
}
function countAddonsBuilt() {
  const c = World.cabin;
  return (c.hearth ? 1 : 0) + (c.bed ? 1 : 0) + (c.door ? 1 : 0) + (c.windows ? 1 : 0) + (c.lantern ? 1 : 0);
}
function distToDoor(x, z) {
  // distance to the doorway on the front (+z) side
  return Math.hypot(x - SITE.x, z - (SITE.z + SITE.hd));
}

function buildDoorMesh() {
  const mb = new MeshBuilder();
  const plank = [1.06, 0.85, 0.62], plank2 = [0.92, 0.73, 0.53], dark = [0.62, 0.5, 0.39], iron = [0.42, 0.42, 0.46];
  // hinge is at local x=0, panel extends toward +x
  const w = SITE.doorHalf * 2 + 0.02;
  // overlapping planks over a solid backing board: no daylight slits through the closed door
  mb.box(w / 2, 1.06, -0.03, w, 2.04, 0.035, TILE.WOOD, tint(plank2, 0.72), { uvScale: 1.3 });
  for (let i = 0; i < 4; i++) {
    mb.box(w * (i + 0.5) / 4, 1.06, 0, w / 4 + 0.014, 2.06, 0.085, TILE.WOOD, i % 2 ? plank : plank2, { uvScale: 1.2 });
  }
  // ledges + diagonal brace
  mb.box(w / 2, 0.42, 0.055, w - 0.08, 0.14, 0.05, TILE.WOOD, dark, { uvScale: 1 });
  mb.box(w / 2, 1.68, 0.055, w - 0.08, 0.14, 0.05, TILE.WOOD, dark, { uvScale: 1 });
  beam3(mb, [0.14, 0.5, 0.06], [w - 0.14, 1.6, 0.06], 0.1, 0.045, TILE.WOOD, dark, { uvScale: 1 });
  // iron straps and ring handle
  mb.box(w * 0.28, 0.45, 0.075, 0.34, 0.07, 0.035, TILE.ORE, iron, { emit: 0.04, shade: false });
  mb.box(w * 0.2, 1.65, 0.075, 0.34, 0.07, 0.035, TILE.ORE, iron, { emit: 0.04, shade: false });
  mb.lathe(w - 0.17, 0.98, 0.07, [[0.085, 0], [0.09, 0.03], [0.085, 0.06]], 8, TILE.ORE, iron, { emit: 0.05 });
  mb.lathe(w - 0.17, 1.1, 0.07, [[0.035, 0], [0.1, 0.03], [0.1, 0.07]], 8, TILE.ORE, iron, { emit: 0.05 });
  return uploadMesh(mb);
}

function addCabinWindow(mb, lx, ly, lz, ry) {
  const trim = [0.58, 0.46, 0.35], warm = [1.12, 0.84, 0.46];
  mb.push(m4mul(m4translate(lx, ly, lz), m4rotY(ry)));
  mb.box(0, 0, 0, 0.94, 0.9, 0.16, TILE.WOOD, trim, { uvScale: 1.1 });
  mb.box(0, 0, 0.055, 0.72, 0.68, 0.14, TILE.FUR, warm, { emit: 0.62, uvScale: 1.1 });
  mb.box(0, 0, 0.12, 0.075, 0.7, 0.06, TILE.WOOD, trim, { shade: false, uvScale: 1 });
  mb.box(0, 0, 0.12, 0.72, 0.075, 0.06, TILE.WOOD, trim, { shade: false, uvScale: 1 });
  mb.box(0, -0.5, 0.06, 1.14, 0.11, 0.28, TILE.WOOD, trim, { uvScale: 1.1 });
  mb.box(0, 0.5, 0.05, 1.08, 0.11, 0.22, TILE.WOOD, trim, { uvScale: 1.1 });
  mb.pop();
}

function rebuildCabinMesh() {
  const mb = new MeshBuilder();
  const c = World.cabin, S = SITE;
  const hw = S.hw, hd = S.hd, floor = S.floorY;
  const woodA = [1.58, 1.32, 0.99], woodB = [1.42, 1.17, 0.86], woodDark = [0.8, 0.66, 0.52];
  const capCol = [1.72, 1.38, 0.9];
  mb.push(m4translate(S.x, 0, S.z));

  // ---- survey stakes (before footing) ----
  if (!c.footing) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const px = sx * (hw + 0.55), pz = sz * (hd + 0.5), py = terrainH(S.x + px, S.z + pz);
      mb.box(px, py + 0.45, pz, 0.1, 1.0, 0.1, TILE.WOOD, woodDark, { uvScale: 1 });
      mb.tri([px, py + 0.72, pz], [px + sx * 0.38, py + 0.86, pz], [px, py + 0.98, pz], [1.1, 0.42, 0.26], TILE.FUR, { doubleSided: true, uvScale: 0.6 });
    }
  } else {
    // ---- stone footing: broad plinth + 5 proud foundation stones ----
    mb.box(0, floor - 0.17, 0, hw * 2 + 0.72, 0.34, hd * 2 + 0.72, TILE.STONE, [0.86, 0.83, 0.78], { uvScale: 2.3, topCol: [0.92, 0.88, 0.82] });
    // five visible flat capstones
    const caps = [[-hw - 0.18, -hd - 0.16, 0.62, 0.52], [hw + 0.18, -hd - 0.16, 0.62, 0.52], [-hw - 0.18, hd + 0.16, 0.62, 0.52], [hw + 0.18, hd + 0.16, 0.62, 0.52], [0, hd + 0.62, 1.25, 0.5]];
    caps.forEach((k, i) => {
      const base = terrainH(S.x + k[0], S.z + k[1]);
      mb.rock(k[0], Math.max(base + 0.1, floor - 0.2), k[1], k[2], 0.17, k[3], 30 + i, TILE.STONE, [0.94, 0.91, 0.86], { jitter: 0.14, uvScale: 1.6 });
    });
  }

  // ---- walls (log by log as trees are carried in) ----
  const rowH = S.rowH, logR = S.logR;
  const rowY = (r) => floor + rowH * (r + 0.5);
  const builtWalls = Math.min(8, c.walls);
  // clay chinking tucked into the V-grooves between log courses (seals the walls against grazing light/gaps)
  const chinkCol = [0.72, 0.61, 0.46];
  const chinkY = (r) => rowY(r) + rowH * 0.5;
  const chinkX = (pz, r, x0, x1) => mb.box((x0 + x1) / 2, chinkY(r), pz, x1 - x0, 0.16, 0.13, TILE.DIRT, chinkCol, { uvScale: 1.3 });
  const chinkZ = (px, r) => mb.box(px, chinkY(r), 0, 0.13, 0.16, hd * 2 + 0.48, TILE.DIRT, chinkCol, { uvScale: 1.3 });
  for (let n = 0; n < builtWalls; n++) {
    const [side, tier] = WALL_ORDER[n];
    const rows = tier === 0 ? [0, 1, 2, 3] : [4, 5, 6, 7];
    const colFor = (k) => tint((k % 2) ? woodA : woodB, 0.94 + 0.12 * hashN(n, k, 2, 5));
    if (side === 'front' || side === 'back') {
      const pz = side === 'front' ? hd : -hd;
      // close the seam between the lower and upper tiers once the upper tier arrives
      if (tier === 1) {
        if (side === 'front') { chinkX(pz, 3, -hw - 0.24, -S.doorHalf); chinkX(pz, 3, S.doorHalf, hw + 0.24); }
        else chinkX(pz, 3, -hw - 0.24, hw + 0.24);
      }
      for (const r of rows) {
        const y = rowY(r);
        const isLintel = tier === 1 && r === 7;
        if (side === 'front' && !isLintel) {
          const xL0 = -hw - 0.26, xL1 = -S.doorHalf;
          const xR0 = S.doorHalf, xR1 = hw + 0.26;
          addRoundLog(mb, [xL0, y, pz], [xL1, y, pz], logR, TILE.BARK, colFor(r), capCol);
          addRoundLog(mb, [xR0, y, pz], [xR1, y, pz], logR, TILE.BARK, colFor(r + 3), capCol);
          chinkX(pz, r, xL0 + 0.02, xL1); chinkX(pz, r, xR0, xR1 - 0.02);
        } else {
          addRoundLog(mb, [-hw - 0.26, y, pz], [hw + 0.26, y, pz], logR, TILE.BARK, colFor(r), capCol);
          chinkX(pz, r, -hw - 0.24, hw + 0.24);
        }
      }
    } else if (side === 'left' || side === 'right') {
      const px = side === 'left' ? -hw : hw;
      if (tier === 1) chinkZ(px, 3);
      for (const r of rows) {
        const y = rowY(r) + (n % 2 ? 0.015 : 0);
        addRoundLog(mb, [px, y, -hd - 0.26], [px, y, hd + 0.26], logR, TILE.BARK, colFor(r + 1), capCol);
        chinkZ(px, r);
      }
    }
  }
  const wallTopY = floor + S.wallTop;

  // ---- roof pole frame (5 saplings) ----
  const eaveZ = hd + S.roofOver;
  const yRidge = floor + S.wallTop + S.ridgeH;
  // eaves drop below the top log so the roof underside meets the wall plate at z = +/-hd
  const eaveY = wallTopY - 0.56;
  const poles = Math.max(0, Math.min(5, c.poles));
  const poleCol = [1.16, 1.0, 0.78];
  if (poles >= 1) addRoundLog(mb, [-hw - 0.46, yRidge, 0], [hw + 0.46, yRidge, 0], 0.14, TILE.FUR, poleCol, [1.02, 0.86, 0.64], 7);
  const rafterDefs = [[-1.72, 1], [-1.72, -1], [1.72, 1], [1.72, -1]];
  for (let i = 0; i < Math.max(0, poles - 1); i++) {
    const rd = rafterDefs[i];
    addRoundLog(mb, [rd[0], yRidge - 0.02, 0], [rd[0], eaveY, rd[1] * eaveZ], 0.12, TILE.FUR, tint(poleCol, 0.96), [1.02, 0.86, 0.64], 7);
  }
  if (c.poles >= 5) {
    // roof shingles + gables + ridge cap
    const dz = eaveZ, dy = yRidge - eaveY;
    const slope = Math.hypot(dz, dy), ang = Math.atan2(dy, dz), wRoof = hw * 2 + 0.98;
    const roofCol = [0.92, 0.8, 0.65];
    const cy = (yRidge + eaveY) / 2 + 0.13;
    mb.push(m4mul(m4translate(0, cy, dz / 2), m4rotX(ang)));
    mb.box(0, 0, 0, wRoof, 0.17, slope + 0.14, TILE.SHINGLE, roofCol, { uvScale: 2.2 });
    mb.pop();
    mb.push(m4mul(m4translate(0, cy, -dz / 2), m4rotX(-ang)));
    mb.box(0, 0, 0, wRoof, 0.17, slope + 0.14, TILE.SHINGLE, tint(roofCol, 0.93), { uvScale: 2.2 });
    mb.pop();
    // ridge cap: sits inside the shingle width with wood-toned ends so no pale nub pokes out
    addRoundLog(mb, [-hw - 0.43, yRidge + 0.19, 0], [hw + 0.43, yRidge + 0.19, 0], 0.1, TILE.BARK, [0.72, 0.58, 0.43], [0.55, 0.44, 0.32], 7);
    // inner wall plates under both gables + gable triangles dropped into the top logs: seals the side-wall seams
    for (const sx of [-1, 1]) {
      mb.box(sx * (hw - 0.13), wallTopY - 0.01, 0, 0.2, 0.26, hd * 2 + 0.06, TILE.WOOD, [0.86, 0.7, 0.52], { uvScale: 1.7 });
      const gx = sx * (hw + 0.05);
      mb.tri([gx, wallTopY - 0.14, hd + 0.2], [gx, yRidge + 0.14, 0], [gx, wallTopY - 0.14, -(hd + 0.2)], [0.88, 0.72, 0.54], TILE.WOOD, { doubleSided: true, uvScale: 1.9 });
      // little round attic vent
      const vy = wallTopY + 0.72;
      mb.sphere(gx + sx * 0.06, vy, 0, 0.05, 0.24, 0.24, 8, 5, TILE.FLINT, [0.22, 0.19, 0.17], { uvScale: 0.7 });
      mb.box(gx + sx * 0.075, vy, 0, 0.05, 0.07, 0.42, TILE.WOOD, woodDark, { shade: false });
      mb.box(gx + sx * 0.075, vy, 0, 0.05, 0.42, 0.07, TILE.WOOD, woodDark, { shade: false });
    }
  }

  // ---- door (frame + animated panel mesh is separate) ----
  if (c.door) {
    mb.box(-S.doorHalf - 0.08, floor + 1.05, hd + 0.05, 0.16, 2.14, 0.2, TILE.WOOD, woodDark, { uvScale: 1.2 });
    mb.box(S.doorHalf + 0.08, floor + 1.05, hd + 0.05, 0.16, 2.14, 0.2, TILE.WOOD, woodDark, { uvScale: 1.2 });
    mb.box(0, floor + 2.12, hd + 0.05, S.doorHalf * 2 + 0.42, 0.18, 0.24, TILE.WOOD, woodDark, { uvScale: 1.2 });
    mb.box(0, floor + 0.035, hd + 0.35, 1.3, 0.07, 0.62, TILE.WOOD, [0.72, 0.62, 0.5], { uvScale: 1.1 });
  }

  // ---- windows ----
  if (c.windows) {
    addCabinWindow(mb, -hw - 0.19, floor + 1.42, 0.7, -PI / 2);
    addCabinWindow(mb, hw + 0.19, floor + 1.42, -0.55, PI / 2);
    addCabinWindow(mb, hw + 0.19, floor + 1.42, 1.1, PI / 2);
    addCabinWindow(mb, 1.45, floor + 1.42, -hd - 0.19, PI);
  }

  // ---- hearth & chimney ----
  const lights = [];
  if (c.hearth) {
    const hx = -1.5, hz = -1.66;
    const stoneA = [0.92, 0.87, 0.81], stoneB = [0.74, 0.7, 0.66];
    // hearth slab, firebox, mantel
    mb.box(hx, floor + 0.55, -1.58, 2.0, 1.1, 0.82, TILE.STONE, stoneA, { uvScale: 1.8 });
    mb.box(hx, floor + 0.06, -1.05, 2.24, 0.12, 1.1, TILE.STONE, stoneB, { uvScale: 1.8 });
    mb.box(hx, floor + 1.14, -1.12, 2.12, 0.14, 0.34, TILE.WOOD, woodDark, { uvScale: 1.3 });
    // firebox opening (dark) + embers + logs
    mb.box(hx, floor + 0.52, -1.155, 0.98, 0.76, 0.06, TILE.FLINT, [0.10, 0.08, 0.075], { uvScale: 1.2, shade: false });
    mb.box(hx, floor + 0.22, -1.12, 0.8, 0.16, 0.14, TILE.FUR, [1.35, 0.44, 0.12], { emit: 0.85, uvScale: 0.8, shade: false });
    mb.box(hx - 0.16, floor + 0.3, -1.08, 0.62, 0.1, 0.11, TILE.BARK, [0.44, 0.34, 0.27], { rotY: 0.25, emit: 0.12 });
    mb.box(hx + 0.15, floor + 0.32, -1.06, 0.6, 0.1, 0.11, TILE.BARK, [0.38, 0.29, 0.24], { rotY: -0.3, emit: 0.12 });
    // chimney stack, slightly proud of the gable wall, up past the roof
    const chTop = yRidge + 0.95;
    const chH = chTop - (floor + 0.8);
    mb.box(hx, floor + 0.8 + chH / 2, hz, 0.74, chH, 0.74, TILE.STONE, [0.82, 0.78, 0.74], { uvScale: 1.7 });
    mb.box(hx, chTop + 0.08, hz, 0.94, 0.2, 0.94, TILE.STONE, [0.72, 0.68, 0.64], { uvScale: 1.6 });
    mb.box(hx, chTop + 0.2, hz, 0.54, 0.08, 0.54, TILE.FLINT, [0.12, 0.1, 0.1], { shade: false });
    for (let i = 0; i < 3; i++) mb.box(hx + (i - 1) * 0.22, chTop + 0.28, hz, 0.06, 0.16, 0.6, TILE.ORE, [0.5, 0.46, 0.44], { uvScale: 0.8 });
    World.chimneyTop = [S.x + hx, chTop + 0.3, S.z + hz];
    lights.push({ x: S.x + hx, y: floor + 0.85, z: S.z - 0.45, r: 1.0, g: 0.52, b: 0.2, radius: 9.5, flicker: 1 });
  } else {
    World.chimneyTop = null;
  }

  // ---- fur bed ----
  if (c.bed) {
    const bx = 1.62, bz = -1.0;
    // frame, headboard, posts
    mb.box(bx, floor + 0.3, bz, 1.42, 0.18, 2.06, TILE.WOOD, woodB, { uvScale: 1.4 });
    mb.box(bx, floor + 0.62, bz - 1.04, 1.5, 1.1, 0.14, TILE.WOOD, woodDark, { uvScale: 1.3 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.box(bx + sx * 0.7, floor + 0.4, bz + sz * 1.0, 0.12, 0.8, 0.12, TILE.WOOD, woodDark, { uvScale: 1 });
    // mattress, pillow, thick fur blanket
    mb.box(bx, floor + 0.5, bz + 0.05, 1.3, 0.26, 1.86, TILE.FUR, [0.88, 0.82, 0.68], { uvScale: 1.4 });
    mb.sphere(bx, floor + 0.68, bz - 0.62, 0.46, 0.14, 0.25, 8, 5, TILE.FUR, [0.96, 0.92, 0.82], { uvScale: 1.2 });
    mb.box(bx, floor + 0.67, bz + 0.38, 1.36, 0.14, 1.12, TILE.FUR, [0.62, 0.45, 0.32], { uvScale: 1.5 });
    mb.box(bx - 0.2, floor + 0.74, bz + 0.22, 0.82, 0.06, 0.58, TILE.FUR, [0.82, 0.68, 0.5], { uvScale: 1.3, rotY: 0.12 });
  }

  // ---- hanging lantern ----
  if (c.lantern) {
    const lx = 1.22, ly = floor + 1.82, lz = hd + 0.62;
    // bracket from the wall
    mb.box(lx, floor + 2.42, hd + 0.3, 0.1, 0.1, 0.8, TILE.WOOD, woodDark, { uvScale: 1 });
    beam3(mb, [lx, floor + 2.02, hd + 0.02], [lx, floor + 2.44, hd + 0.42], 0.08, 0.08, TILE.WOOD, woodDark, { uvScale: 1 });
    mb.box(lx, floor + 2.38, lz, 0.045, 0.42, 0.045, TILE.FLINT, [0.35, 0.34, 0.38], { uvScale: 0.5 });
    // lantern body
    mb.box(lx, ly + 0.26, lz, 0.34, 0.07, 0.34, TILE.FLINT, [0.28, 0.27, 0.3], { uvScale: 0.6 });
    mb.cone(lx, ly + 0.28, lz, 0.27, 0.2, 4, TILE.FLINT, [0.3, 0.29, 0.32], { uvScale: 0.6 });
    mb.box(lx, ly, lz, 0.27, 0.42, 0.27, TILE.FUR, [1.28, 0.86, 0.38], { emit: 0.95, uvScale: 0.8, shade: false });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.box(lx + sx * 0.145, ly, lz + sz * 0.145, 0.045, 0.47, 0.045, TILE.FLINT, [0.24, 0.23, 0.26], { uvScale: 0.5 });
    mb.box(lx, ly - 0.25, lz, 0.38, 0.08, 0.38, TILE.FLINT, [0.28, 0.27, 0.3], { uvScale: 0.6 });
    lights.push({ x: S.x + lx, y: S.y + ly - SITE.y, z: S.z + lz, r: 1.0, g: 0.72, b: 0.36, radius: 8.0, flicker: 0.35 });
  }
  World.cabinLights = lights;
  mb.pop();
  uploadDynamicMesh(mb, World.cabinMesh);
  World.staticShadowDirty = true;
}

// Collision boxes for the cabin (world coords). Also used for camera clipping.
function getCabinBoxes() {
  const c = World.cabin, S = SITE, out = [];
  const x0 = S.x, z0 = S.z, hw = S.hw, hd = S.hd, floor = S.floorY;
  const top = floor + S.wallTop + 0.3;
  const add = (ax0, ax1, az0, az1, y0, y1, tag) => out.push({ x0: ax0, x1: ax1, z0: az0, z1: az1, y0, y1, tag });
  if (c.walls >= 1) {
    add(x0 - hw - 0.28, x0 - S.doorHalf, z0 + hd - 0.25, z0 + hd + 0.25, floor - 0.5, top, 'wall');
    add(x0 + S.doorHalf, x0 + hw + 0.28, z0 + hd - 0.25, z0 + hd + 0.25, floor - 0.5, top, 'wall');
  }
  if (c.walls >= 3) add(x0 - hw - 0.25, x0 - hw + 0.25, z0 - hd - 0.28, z0 + hd + 0.28, floor - 0.5, top, 'wall');
  if (c.walls >= 5) add(x0 + hw - 0.25, x0 + hw + 0.25, z0 - hd - 0.28, z0 + hd + 0.28, floor - 0.5, top, 'wall');
  if (c.walls >= 7) add(x0 - hw - 0.28, x0 + hw + 0.28, z0 - hd - 0.25, z0 - hd + 0.25, floor - 0.5, top, 'wall');
  if (c.door && c.doorOpen < 0.5) add(x0 - S.doorHalf - 0.05, x0 + S.doorHalf + 0.05, z0 + hd - 0.08, z0 + hd + 0.24, floor, floor + 2.15, 'door');
  if (c.hearth) add(x0 - 2.55, x0 - 0.45, z0 - 2.1, z0 - 1.05, floor, floor + 1.25, 'hearth');
  if (c.bed) add(x0 + 0.84, x0 + 2.42, z0 - 2.1, z0 + 0.12, floor, floor + 0.95, 'bed');
  return out;
}
