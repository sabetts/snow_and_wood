// ---------------------------------------------------------------------------
// Game state, crafting recipes, inventory, creatures AI, traps, vitals
// ---------------------------------------------------------------------------
const FX = new Particles(4200);

const WEAR_RECIPES = [
  { id: 'boots', name: 'Fur Boots', cost: { pelts: 1 } },
  { id: 'pants', name: 'Fur Pants', cost: { pelts: 1 } },
  { id: 'shirt', name: 'Fur Shirt', cost: { pelts: 1 } },
  { id: 'hat', name: 'Fur Hat', cost: { pelts: 1 } },
  { id: 'gloves', name: 'Fur Gloves', cost: { pelts: 1 } }
];
const TOOL_RECIPES = [
  { id: 'axe', name: 'Stone Axe', cost: { sharp: 1, sticks: 1 }, once: true },
  { id: 'trap', name: 'Snare Trap', cost: { sticks: 3 }, repeat: true }
];
const INV_ORDER = ['sticks', 'stones', 'sharp', 'pelts', 'meat', 'cooked', 'berries', 'ironstone', 'quartz', 'traps', 'axe'];
const RES_NAMES = {
  sticks: 'sticks', stones: 'stones', sharp: 'sharp stone', pelts: 'pelts', meat: 'raw meat', cooked: 'cooked meat',
  berries: 'berries', ironstone: 'ironstone', quartz: 'quartz', traps: 'snare traps', axe: 'stone axe'
};

const G = {
  state: 'intro', modal: null, time: 0, playTime: 0, started: false, ended: false, endingPending: -1,
  inv: { sticks: 0, stones: 0, sharp: 0, pelts: 0, meat: 0, cooked: 0, berries: 0, ironstone: 0, quartz: 0, traps: 0, axe: 0 },
  wear: { boots: false, pants: false, shirt: false, hat: false, gloves: false },
  carry: null, health: 100, warmth: 100, dead: false, deathCause: '', invuln: 0,
  inSnow: 0, coldZone: false, nearestHearth: 0, coldMsgCD: 0, frostMsgCD: 0, hurtFlash: 0, healFlash: 0, fullEatCD: 0,
  respawn: { x: SPAWN.x, z: SPAWN.z },
  fade: { a: 0, dir: 0, cb: null, speed: 2.2 },
  stats: { hares: 0, trees: 0, crafted: 0, built: 0, deaths: 0, bears: 0 },
  dog: { found: false, state: 'wait', x: CAMP.x + 1.8, z: CAMP.z + 1.0, y: terrainH(CAMP.x + 1.8, CAMP.z + 1.0), facing: CAMP.rot + PI, phase: 0, speed: 0, sitT: 1, alertT: 0, barkT: 0, hopT: 0, happy: 0, stuckT: 0, idleT: 0, barkTimer: 1.5, targetX: 0, targetZ: 0 },
  bear: { x: 30, z: 10, y: terrainH(30, 10), facing: 0, phase: 0, speed: 0, state: 'patrol', wp: 0, roarT: 0, lungeT: 0, attackCD: 0, chaseT: 0, headYaw: 0, bobT: 0, coolT: 0, stallT: 0, lastDistP: 1e9, detourT: 0, detour: null, blockedT: 0 },
  hares: [], traps: [], hareRespawn: [], trapsMesh: null, nextTrapId: 1, nextHareId: 1,
  toasts: [], debug: { noBear: false, invincible: false, timeScale: 1 }
};
const BEAR_PATH = [[30, 10], [43, 1], [40, -15], [28, -20], [22, -8], [25, 4]];

function dist2(ax, az, bx, bz) { return Math.hypot(ax - bx, az - bz); }
function countMissingWear() {
  let n = 0;
  for (const k in G.wear) if (!G.wear[k]) n++;
  return n;
}
function canAfford(cost) {
  for (const k in cost) if ((G.inv[k] || 0) < cost[k]) return false;
  return true;
}
function payCost(cost) {
  for (const k in cost) G.inv[k] -= cost[k];
}
function costText(cost) {
  const parts = [];
  for (const k in cost) parts.push(`${cost[k]} ${RES_NAMES[k] || k}`);
  return parts.join(' + ');
}

// ------------------------------- toasts / fx --------------------------------
function pushToast(entry) {
  while (G.toasts.length >= 5) {
    const old = G.toasts.shift();
    if (old.el && old.el.parentNode) old.el.parentNode.removeChild(old.el);
  }
  G.toasts.push(entry);
}
function toast(text, iconKey) {
  pushToast({ text, icon: iconKey || null, t: 2.8, life: 2.8 });
}
function toastPickup(key, n) {
  pushToast({ text: `+${n} ${RES_NAMES[key] || key}`, icon: key, t: 2.0, life: 2.0, small: true });
}
function fxPuff(x, y, z, n, col, spread, size, add) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, sp = (0.4 + Math.random() * 0.9) * (spread || 1);
    FX.spawn({ x, y, z, vx: Math.cos(a) * sp, vy: 0.3 + Math.random() * 0.7, vz: Math.sin(a) * sp, life: 0.45 + Math.random() * 0.35, size: (size || 0.22) * (0.7 + Math.random() * 0.6), r: col[0], g: col[1], b: col[2], a: add ? 0.8 : 0.5, sprite: 1, add: !!add, drag: 2.5, grow: 0.8 });
  }
}
function fxSpark(x, y, z, n, col, speed, life, size) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, b = Math.random() * PI - PI / 2, sp = (0.4 + Math.random()) * (speed || 2.2);
    FX.spawn({ x, y, z, vx: Math.cos(a) * Math.cos(b) * sp, vy: Math.abs(Math.sin(b)) * sp + 0.6, vz: Math.sin(a) * Math.cos(b) * sp, life: (life || 0.6) * (0.6 + Math.random() * 0.7), size: (size || 0.18) * (0.7 + Math.random() * 0.7), r: col[0], g: col[1], b: col[2], a: 0.95, sprite: 2, add: true, grav: 3.5, drag: 0.8, fadePow: 1.2 });
  }
}
function fxHearts(x, y, z) {
  for (let i = 0; i < 4; i++) {
    FX.spawn({ x: x + (Math.random() - 0.5) * 0.4, y: y + 0.9 + Math.random() * 0.4, z: z + (Math.random() - 0.5) * 0.4, vx: (Math.random() - 0.5) * 0.4, vy: 0.8 + Math.random() * 0.5, vz: (Math.random() - 0.5) * 0.4, life: 1.0 + Math.random() * 0.4, size: 0.3, r: 1.0, g: 0.4, b: 0.45, a: 0.8, sprite: 2, add: true, drag: 0.8, fadePow: 1.4 });
  }
}

// ------------------------------- crafting -----------------------------------
function giveItem(key, n) {
  G.inv[key] = (G.inv[key] || 0) + n;
}
function craftRecipe(id) {
  if (id === 'trap') {
    if (!canAfford({ sticks: 3 })) return false;
    payCost({ sticks: 3 }); giveItem('traps', 1); G.stats.crafted++;
    AudioSys.craft(); toast('Snare trap crafted', 'trap'); refreshUI(); return true;
  }
  if (id === 'axe') {
    if (G.inv.axe > 0 || !canAfford({ sharp: 1, sticks: 1 })) return false;
    payCost({ sharp: 1, sticks: 1 }); G.inv.axe = 1; G.stats.crafted++;
    buildPlayerRig(); AudioSys.craft(); toast('Stone axe crafted', 'axe'); refreshUI(); return true;
  }
  const w = WEAR_RECIPES.find(r => r.id === id);
  if (w) {
    if (G.wear[id] || !canAfford(w.cost)) return false;
    payCost(w.cost); G.wear[id] = true; G.stats.crafted++;
    buildPlayerRig(); AudioSys.craft(); toast(w.name + ' crafted', id);
    if (countMissingWear() === 0) { toast('Fur-clad, head to toe', 'pelts'); AudioSys.heal(); }
    refreshUI(); return true;
  }
  return false;
}
function buildAddon(id) {
  const a = CABIN_ADDONS.find(r => r.id === id);
  if (!a || World.cabin[id]) return false;
  if (!cabinShellDone()) { AudioSys.click(); return false; }
  if (distToSite(Player.pos.x, Player.pos.z) > 10.5) { toast('Build it at the cabin site', 'log'); AudioSys.click(); return false; }
  if (!canAfford(a.cost)) { AudioSys.click(); return false; }
  payCost(a.cost); World.cabin[id] = true; G.stats.built++;
  rebuildCabinMesh(); AudioSys.build(); refreshUI();
  const p = cabinFxPoint(id);
  fxPuff(p[0], p[1], p[2], 16, [0.86, 0.8, 0.7], 1.6, 0.32, false);
  fxSpark(p[0], p[1] + 0.3, p[2], 8, [1.0, 0.85, 0.55], 2.0, 0.5, 0.16);
  toast(a.name + ' built', id);
  if (cabinAllDone() && !G.ended) {
    G.endingPending = 1.45;
    if (G.modal === 'craft') setTimeout(() => { if (G.modal === 'craft') closeModal(); }, 500);
  }
  return true;
}
function cabinFxPoint(id) {
  const S = SITE, f = S.floorY;
  if (id === 'hearth') return [S.x - 1.5, f + 0.8, S.z - 1.0];
  if (id === 'bed') return [S.x + 1.62, f + 0.8, S.z - 1.0];
  if (id === 'door') return [S.x, f + 1.1, S.z + S.hd + 0.3];
  if (id === 'windows') return [S.x + S.hw + 0.4, f + 1.4, S.z + 0.3];
  return [S.x + 1.22, f + 2.0, S.z + S.hd + 0.5];
}

// ------------------------------- eating / resting ---------------------------
function canEatFood(kind) {
  if (G.dead) return false;
  if (kind === 'cooked') return G.inv.cooked > 0 && (G.health < 99.5 || G.warmth < 99.5);
  if (kind === 'berries') return G.inv.berries > 0 && G.health < 99.5;
  if (kind === 'meat') return G.inv.meat > 0 && G.health < 99.5;
  return false;
}
function eatFood(kind) {
  if (G.dead) return false;
  // cooked meat also restores warmth, so it stays usable at full health when you're cold
  if (kind === 'cooked' && G.inv.cooked > 0 && (G.health < 99.5 || G.warmth < 99.5)) {
    G.inv.cooked--; G.health = Math.min(100, G.health + 55); G.warmth = 100; G.healFlash = 0.8;
    AudioSys.eat(); AudioSys.heal(); toast('Cooked meat eaten (+55)', 'cooked'); fxHearts(Player.pos.x, Player.pos.y + 0.8, Player.pos.z); refreshUI(); return true;
  }
  if (G.health >= 99.5) { AudioSys.click(); return false; }
  if (kind === 'berries' && G.inv.berries > 0) {
    G.inv.berries--; G.health = Math.min(100, G.health + 18); G.healFlash = 0.6;
    AudioSys.eat(); toast('Ate berries (+18)', 'berries'); fxHearts(Player.pos.x, Player.pos.y + 0.8, Player.pos.z); refreshUI(); return true;
  }
  if (kind === 'meat' && G.inv.meat > 0) {
    G.inv.meat--; G.health = Math.min(100, G.health + 10);
    AudioSys.eat(); toast('Raw meat... it will do (+10)', 'meat'); refreshUI(); return true;
  }
  return false;
}
function eatBestFood() {
  if (G.dead) return;
  if (G.health >= 99.5) {
    if (G.inv.cooked > 0 && G.warmth < 99.5) { eatFood('cooked'); return; }
    if ((G.fullEatCD || 0) <= 0) { toast('Not hungry — save it for later', 'fork'); G.fullEatCD = 4; }
    AudioSys.click(); return;
  }
  const hurt = 100 - G.health;
  if (G.inv.cooked > 0 && hurt > 25) { eatFood('cooked'); return; }
  if (G.inv.berries > 0) { eatFood('berries'); return; }
  if (G.inv.cooked > 0) { eatFood('cooked'); return; }
  if (G.inv.meat > 0) { eatFood('meat'); return; }
  AudioSys.click();
}
function cookMeatAtHearth() {
  if (G.inv.meat <= 0) return false;
  const n = G.inv.meat; G.inv.meat = 0; G.inv.cooked += n;
  AudioSys.cook(); toast(`+${n} cooked meat`, 'cooked');
  const f = [SITE.x - 1.5, SITE.floorY + 0.55, SITE.z - 1.05];
  for (let i = 0; i < 10; i++) FX.spawn({ x: f[0] + (Math.random() - 0.5) * 0.4, y: f[1], z: f[2] + 0.1, vx: (Math.random() - 0.5) * 0.4, vy: 0.9 + Math.random() * 0.8, vz: (Math.random() - 0.5) * 0.3, life: 0.8 + Math.random() * 0.6, size: 0.22, r: 1.0, g: 0.85, b: 0.7, a: 0.45, sprite: 3, add: false, drag: 0.8, grow: 1.2 });
  refreshUI(); return true;
}
function restInBed() {
  if (!World.cabin.bed || G.dead) return false;
  AudioSys.sleep();
  fadeOut(() => {
    G.health = 100; G.warmth = 100; G.respawn.x = SITE.x; G.respawn.z = SITE.z + 4.6;
    toast(World.cabin.hearth ? 'Rested by the hearth' : 'Rested in your bed', 'bed');
  }, 0.9);
  return true;
}

// ------------------------------- damage / death -----------------------------
function takeDamage(n, srcX, srcZ, cause) {
  if (G.dead || G.invuln > 0 || G.debug.invincible) return;
  G.health = Math.max(0, G.health - n);
  G.hurtFlash = 1; G.invuln = 0.35;
  AudioSys.hurt();
  if (srcX !== undefined) {
    const dx = Player.pos.x - srcX, dz = Player.pos.z - srcZ, l = Math.hypot(dx, dz) || 1;
    Player.vel.x += dx / l * 8.5; Player.vel.z += dz / l * 8.5; Player.vel.y = 3.2; Player.grounded = false;
  }
  Game.shake = Math.min(1, Game.shake + 0.55);
  refreshUI();
  if (G.health <= 0) die(cause || 'hurt');
}
function die(cause) {
  if (G.dead) return;
  G.dead = true; G.deathCause = cause || 'hurt'; G.stats.deaths++;
  AudioSys.fail();
  fadeOut(() => {
    Player.pos.x = G.respawn.x; Player.pos.z = G.respawn.z; Player.pos.y = terrainH(G.respawn.x, G.respawn.z) + 0.02;
    Player.vel.x = Player.vel.y = Player.vel.z = 0; Player.grounded = true; Player.camYaw = 0; Player.camPitch = -0.22;
    G.health = 100; G.warmth = 100; G.dead = false; G.invuln = 2.0;
    resetBear(true);
    if (G.dog.found) { G.dog.x = G.respawn.x + 1.4; G.dog.z = G.respawn.z + 1.4; G.dog.stuckT = 0; }
    G.fade.dir = -1; // fade back in
    refreshUI();
    const atCabin = G.respawn.z < 20;
    toast(cause === 'cold'
      ? (atCabin ? 'You wake outside your cabin, half-frozen' : 'You wake by the valley trail, half-frozen')
      : (atCabin ? 'You wake outside your cabin, bruised but breathing' : 'You wake by the valley trail, bruised but breathing'));
  }, 1.1);
}
function fadeOut(cb, speed) {
  if (G.fade.dir === 1) return;
  G.fade.cb = cb; G.fade.dir = 1; G.fade.speed = speed || 2.0;
}
function updateFade(dt) {
  const f = G.fade;
  if (f.dir === 0) return;
  f.a += f.dir * f.speed * dt;
  if (f.dir === 1 && f.a >= 1) {
    f.a = 1;
    const cb = f.cb; f.cb = null;
    if (cb) cb();
    if (G.fade.dir === 1) G.fade.dir = -1;
  } else if (f.dir === -1 && f.a <= 0) {
    f.a = 0; f.dir = 0;
  }
}

// ------------------------------- traps & hares ------------------------------
function initAnimals() {
  G.hareRespawn.length = 0; G.nextTrapId = 1; G.nextHareId = 1; G.traps.length = 0; G.hares.length = 0;
  if (!G.trapsMesh) G.trapsMesh = makeDynamicMesh(3600, 7000);
  for (let w = 0; w < World.warrens.length; w++) for (let i = 0; i < 3; i++) spawnHare(w);
  const cp = World.campDogPos;
  G.dog.x = cp.x; G.dog.z = cp.z; G.dog.y = terrainH(cp.x, cp.z); G.dog.found = false; G.dog.state = 'wait'; G.dog.sitT = 1; G.dog.facing = CAMP.rot + PI * 0.2; G.dog.stuckT = 0; G.dog.barkTimer = 1.2;
  resetBear(false);
  rebuildTrapsMesh();
}
function resetBear(toStart) {
  const b = G.bear;
  let best = 0, bd = 1e9;
  for (let i = 0; i < BEAR_PATH.length; i++) {
    const d = dist2(b.x, b.z, BEAR_PATH[i][0], BEAR_PATH[i][1]);
    if (d < bd) { bd = d; best = i; }
  }
  if (toStart) { b.x = BEAR_PATH[best][0]; b.z = BEAR_PATH[best][1]; }
  b.y = terrainH(b.x, b.z); b.state = 'patrol'; b.chaseT = 0; b.roarT = 0; b.lungeT = 0; b.attackCD = 1.2; b.speed = 0; b.wp = (best + 1) % BEAR_PATH.length;
  b.coolT = 0; b.stallT = 0; b.lastDistP = 1e9; b.detourT = 0; b.detour = null; b.blockedT = 0;
}
function spawnHare(warrenIdx) {
  const w = World.warrens[warrenIdx];
  const a = Math.random() * TAU, rr = 1.3 + Math.random() * (w.r * 0.75);
  let x = w.x + Math.cos(a) * rr, z = w.z + Math.sin(a) * rr;
  if (terrainH(x, z) < POND.waterY + 0.4) { x = w.x - x * 0.2; z = w.z - z * 0.2; }
  const h = {
    id: G.nextHareId++, warren: warrenIdx, x, z, y: terrainH(x, z), facing: Math.random() * TAU,
    state: 'wander', phase: Math.random() * 6, hop: 0, moving: false, timer: 0.5 + Math.random() * 2.5,
    tx: x, tz: z, homeX: x, homeZ: z, trapId: -1, seed: Math.random() * 10, fleeT: 0
  };
  G.hares.push(h);
  return h;
}
function rebuildTrapsMesh() {
  if (!G.trapsMesh) return;
  const mb = new MeshBuilder();
  for (const t of G.traps) {
    const x = t.x, y = t.y, z = t.z;
    // stakes
    beam3(mb, [x - 0.4, y - 0.03, z - 0.12], [x - 0.43, y + 0.42, z - 0.12], 0.065, 0.065, TILE.BARK, [0.86, 0.72, 0.55], { uvScale: 0.8 });
    beam3(mb, [x + 0.38, y - 0.03, z + 0.18], [x + 0.38, y + 0.32, z + 0.18], 0.06, 0.06, TILE.BARK, [0.8, 0.66, 0.5], { uvScale: 0.8 });
    // bent sapling arch (prominent, so snares read from a distance)
    const pts = [[-0.42, 0.38, -0.12], [-0.46, 0.72, -0.1], [-0.3, 1.02, -0.02], [0.0, 1.14, 0.04], [0.28, 0.95, 0.1], [0.38, 0.62, 0.15], [0.38, 0.3, 0.18]];
    for (let i = 0; i < pts.length - 1; i++) {
      beam3(mb, [x + pts[i][0], y + pts[i][1], z + pts[i][2]], [x + pts[i + 1][0], y + pts[i + 1][1], z + pts[i + 1][2]], 0.055 - i * 0.004, 0.055 - i * 0.004, TILE.BARK, [0.82, 0.68, 0.5], { uvScale: 0.8 });
    }
    mb.blob(x - 0.24, y + 1.08, z - 0.0, 0.22, 0.15, 0.2, 70 + t.id, TILE.LEAF, [1.08, 1.12, 0.82], { jitter: 0.25, uvScale: 1.0 });
    // rope loop lying on the ground
    const rope = [1.02, 0.9, 0.64];
    const segs = 12, rr = t.state === 'caught' ? 0.2 : 0.33;
    for (let i = 0; i < segs; i++) {
      const a0 = i / segs * TAU, a1 = (i + 1) / segs * TAU;
      beam3(mb, [x + Math.cos(a0) * rr, y + 0.045, z + Math.sin(a0) * rr], [x + Math.cos(a1) * rr, y + 0.045, z + Math.sin(a1) * rr], 0.035, 0.035, TILE.FUR, rope, { uvScale: 0.5, shade: false });
    }
    // peg
    beam3(mb, [x, y + 0.04, z], [x - 0.15, y + 0.2, z + 0.34], 0.032, 0.032, TILE.FUR, rope, { uvScale: 0.5, shade: false });
  }
  uploadDynamicMesh(mb, G.trapsMesh);
}
function canSetTrapAt(x, z) {
  const r = Math.hypot(x, z);
  if (r > 84) return false;
  if (terrainH(x, z) > SNOWLINE - 4) return false;
  if (distToSite(x, z) < 6.5) return false;
  if (distToPond(x, z) < 10.5) return false;
  if (distToPond(x, z) < POND.r + 1.0 && terrainH(x, z) < POND.waterY + 0.4) return false;
  if (terrainSlope(x, z) > 0.72) return false;
  for (const t of G.traps) if (dist2(x, z, t.x, t.z) < 1.8) return false;
  for (const c of World.colliders) if (c.r > 0 && dist2(x, z, c.x, c.z) < c.r + 0.55) return false;
  return true;
}
const TRAP_ARM_RANGE = 6.5;
function trapTrackHint(t) {
  if (t.state === 'armed') return 'a hare is on its way';
  let gap = 1e9;
  for (const w of World.warrens) gap = Math.min(gap, dist2(t.x, t.z, w.x, w.z) - w.r);
  return gap <= TRAP_ARM_RANGE ? 'tracks in the grass' : 'no tracks here';
}
function placeTrapAt(x, z) {
  if (G.inv.traps <= 0 || !canSetTrapAt(x, z)) return false;
  const t = { id: G.nextTrapId++, x, z, y: terrainH(x, z), state: 'empty', hareId: -1, retry: 0.15, armT: 0, rot: Math.random() * TAU };
  G.traps.push(t); G.inv.traps--;
  rebuildTrapsMesh(); tryArmTrap(t);
  AudioSys.place(); fxPuff(x, t.y + 0.1, z, 6, [0.7, 0.62, 0.48], 0.8, 0.2, false);
  refreshUI();
  return true;
}
function tryArmTrap(t) {
  if (t.state !== 'empty') return;
  let bestH = null, bestD = 1e9;
  for (const h of G.hares) {
    if (h.state !== 'wander' && h.state !== 'flee') continue;
    const w = World.warrens[h.warren];
    const dW = dist2(w.x, w.z, t.x, t.z);
    if (dW > w.r + TRAP_ARM_RANGE) continue;
    const d = dist2(h.x, h.z, t.x, t.z);
    if (d < bestD) { bestD = d; bestH = h; }
  }
  if (bestH) {
    bestH.state = 'toTrap'; bestH.trapId = t.id; bestH.moving = true; bestH.hop = 1;
    t.state = 'armed'; t.hareId = bestH.id; t.armT = 0;
  }
}
function packUpTrap(t) {
  const i = G.traps.indexOf(t); if (i < 0) return;
  if (t.state === 'armed') {
    const h = G.hares.find(hh => hh.id === t.hareId);
    if (h && h.state === 'toTrap') { h.state = 'wander'; h.trapId = -1; h.moving = false; h.timer = 1 + Math.random() * 2; }
  }
  G.traps.splice(i, 1); G.inv.traps++;
  rebuildTrapsMesh(); refreshUI(); AudioSys.pickup();
}
function collectCaughtTrap(t) {
  const slot = G.traps.indexOf(t); if (slot < 0 || t.state !== 'caught') return;
  const hi = G.hares.findIndex(h => h.id === t.hareId);
  let warrenIdx = 0;
  if (hi >= 0) { warrenIdx = G.hares[hi].warren; G.hares.splice(hi, 1); }
  G.traps.splice(slot, 1);
  G.inv.traps++; G.inv.pelts++; G.inv.meat++; G.stats.hares++;
  G.hareRespawn.push({ warren: warrenIdx, t: 24 });
  rebuildTrapsMesh();
  AudioSys.pickup(); fxSpark(t.x, t.y + 0.5, t.z, 6, [1.0, 0.92, 0.72], 1.6, 0.45, 0.16);
  toast('+1 pelt, +1 raw meat', 'pelts');
  refreshUI();
}


// Shared collision helpers for critters (circles against world colliders + cabin boxes)
function _pushOutBox(x, z, b, r) {
  const nx = clamp(x, b.x0, b.x1), nz = clamp(z, b.z0, b.z1);
  const dx = x - nx, dz = z - nz, d = Math.hypot(dx, dz);
  if (d < r) {
    if (d > 1e-4) { x = nx + dx / d * r; z = nz + dz / d * r; }
    else {
      const dl = x - b.x0, dr = b.x1 - x, dt = z - b.z0, db = b.z1 - z, m = Math.min(dl, dr, dt, db);
      if (m === dl) x = b.x0 - r; else if (m === dr) x = b.x1 + r; else if (m === dt) z = b.z0 - r; else z = b.z1 + r;
    }
  }
  return [x, z];
}
function resolveCritterColliders(x, z, r, mode) {
  for (const c of World.colliders) {
    if (c.r <= 0) continue;
    const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), min = c.r + r;
    if (d < min) {
      if (d > 1e-4) { x = c.x + dx / d * min; z = c.z + dz / d * min; }
      else x = c.x + min;
    }
  }
  if (mode === 'dog' || mode === 'bear') {
    const boxes = getCabinBoxes();
    for (const b of boxes) { const p = _pushOutBox(x, z, b, r); x = p[0]; z = p[1]; }
  }
  if (mode === 'bear' && World.cabin.walls >= 7) {
    // bears never squeeze through the doorway or try to occupy the cabin
    const fp = { x0: SITE.x - SITE.hw - 0.55, x1: SITE.x + SITE.hw + 0.55, z0: SITE.z - SITE.hd - 0.55, z1: SITE.z + SITE.hd + 0.55 };
    const p = _pushOutBox(x, z, fp, r);
    return [clamp(p[0], -86, 86), clamp(p[1], -86, 86)];
  }
  const rr = Math.hypot(x, z);
  if (rr > 86) { x = x / rr * 86; z = z / rr * 86; }
  return [x, z];
}
// Try a straight step; if blocked, slide along one axis to slip around trees and posts.
function critterStep(x, z, dx, dz, r, mode) {
  const want = Math.hypot(dx, dz);
  if (want < 1e-6) return [x, z];
  let res = resolveCritterColliders(x + dx, z + dz, r, mode);
  const prog = (a) => ((a[0] - x) * dx + (a[1] - z) * dz) / want;
  let pr = prog(res);
  if (pr < want * 0.45) {
    const a = resolveCritterColliders(x + dx, z, r, mode);
    const b = resolveCritterColliders(x, z + dz, r, mode);
    const pa = prog(a), pb = prog(b);
    if (pa >= pb && pa > pr) { res = a; pr = pa; }
    else if (pb > pr) { res = b; pr = pb; }
  }
  return res;
}

function updateHares(dt) {
  // respawns
  for (let i = G.hareRespawn.length - 1; i >= 0; i--) {
    const r = G.hareRespawn[i]; r.t -= dt;
    if (r.t <= 0) {
      if (G.hares.filter(h => h.warren === r.warren).length < 3) spawnHare(r.warren);
      G.hareRespawn.splice(i, 1);
    }
  }
  const px = Player.pos.x, pz = Player.pos.z;
  for (const h of G.hares) {
    if (h.state === 'removed') continue;
    if (h.state === 'trapped') {
      const t = G.traps.find(tt => tt.id === h.trapId);
      if (t) { h.x = t.x; h.z = t.z; h.y = t.y; h.facing = t.rot + 0.6; }
      h.hop = damp(h.hop, 0, 8, dt);
      continue;
    }
    const w = World.warrens[h.warren];
    if (h.state === 'toTrap') {
      const t = G.traps.find(tt => tt.id === h.trapId);
      if (!t) { h.state = 'wander'; h.trapId = -1; h.moving = false; continue; }
      const dx = t.x - h.x, dz = t.z - h.z, d = Math.hypot(dx, dz);
      if (d < 0.22) {
        h.x = t.x; h.z = t.z; h.y = t.y; h.state = 'trapped'; h.moving = false; h.hop = 0;
        t.state = 'caught';
        const distP = dist2(h.x, h.z, px, pz), vol = clamp(1 - distP / 26, 0.05, 1);
        AudioSys.trapSnap(vol);
        if (distP < 20) fxPuff(h.x, h.y + 0.3, h.z, 5, [0.85, 0.78, 0.62], 0.7, 0.18, false);
        rebuildTrapsMesh();
        continue;
      }
      const sp = 3.0;
      const moved = critterStep(h.x, h.z, dx / d * sp * dt, dz / d * sp * dt, 0.2, 'hare');
      h.x = moved[0]; h.z = moved[1];
      h.facing = angleLerp(h.facing, Math.atan2(dx, dz), 1 - Math.exp(-10 * dt));
      h.hop = 1; h.phase += dt * 13;
      h.y = terrainH(h.x, h.z);
      continue;
    }
    // free hare
    const dP = Math.hypot(h.x - px, h.z - pz);
    if (h.state === 'wander' && dP < 3.1 && !G.dead && G.state === 'playing') {
      h.state = 'flee'; h.fleeT = 1.2 + Math.random() * 0.6; h.moving = true;
    }
    if (h.state === 'flee') {
      h.fleeT -= dt;
      const ax = h.x - px, az = h.z - pz, al = Math.hypot(ax, az) || 1;
      let nx = h.x + ax / al * 4.2 * dt, nz = h.z + az / al * 4.2 * dt;
      const dwx = nx - w.x, dwz = nz - w.z, dw = Math.hypot(dwx, dwz);
      const maxR = w.r + 2.5;
      if (dw > maxR) { nx = w.x + dwx / dw * maxR; nz = w.z + dwz / dw * maxR; }
      let move = critterStep(h.x, h.z, nx - h.x, nz - h.z, 0.2, 'hare');
      if (terrainH(move[0], move[1]) < POND.waterY + 0.4) move = [h.x, h.z];
      const mdx = move[0] - h.x, mdz = move[1] - h.z, moved = Math.hypot(mdx, mdz);
      h.x = move[0]; h.z = move[1];
      if (moved > 0.001) h.facing = angleLerp(h.facing, Math.atan2(mdx, mdz), 1 - Math.exp(-8 * dt));
      h.phase += dt * 17; h.hop = damp(h.hop, 1, 10, dt);
      if (h.fleeT <= 0) { h.state = 'wander'; h.moving = false; h.timer = 0.6 + Math.random() * 1.6; }
      h.y = terrainH(h.x, h.z);
      continue;
    }
    // wander
    if (h.moving) {
      const dx = h.tx - h.x, dz = h.tz - h.z, d = Math.hypot(dx, dz);
      if (d < 0.15) { h.moving = false; h.timer = 1.0 + Math.random() * 2.8; }
      else {
        const sp = 1.45;
        const before = [h.x, h.z];
        const moved = critterStep(h.x, h.z, dx / d * sp * dt, dz / d * sp * dt, 0.2, 'hare');
        h.x = moved[0]; h.z = moved[1];
        if (Math.hypot(h.x - before[0], h.z - before[1]) < sp * dt * 0.25) { h.moving = false; h.timer = 0.5 + Math.random() * 1.5; }
        h.facing = angleLerp(h.facing, Math.atan2(dx, dz), 1 - Math.exp(-7 * dt));
        h.phase += dt * 9.5; h.hop = damp(h.hop, 1, 9, dt);
      }
    } else {
      h.timer -= dt; h.hop = damp(h.hop, 0, 9, dt);
      if (h.timer <= 0) {
        const a = Math.random() * TAU, rr = Math.random() * w.r * 0.82;
        h.tx = w.x + Math.cos(a) * rr; h.tz = w.z + Math.sin(a) * rr;
        if (terrainH(h.tx, h.tz) < POND.waterY + 0.4 || distToSite(h.tx, h.tz) < 5) { h.timer = 0.3; } else { h.moving = true; }
      }
    }
    h.y = terrainH(h.x, h.z);
  }
  // arm waiting traps; an armed snare whose hare can't reach it resets after a while
  for (const t of G.traps) {
    if (t.state === 'empty') {
      t.retry -= dt;
      if (t.retry <= 0) { t.retry = 1.1; tryArmTrap(t); }
    } else if (t.state === 'armed') {
      t.armT = (t.armT || 0) + dt;
      if (t.armT > 12) {
        const h = G.hares.find(hh => hh.id === t.hareId);
        if (h && h.state === 'toTrap') { h.state = 'wander'; h.trapId = -1; h.moving = false; h.timer = 1 + Math.random() * 2; }
        t.state = 'empty'; t.hareId = -1; t.armT = 0; t.retry = 0.5;
      }
    }
  }
}

// ------------------------------- dog AI -------------------------------------
function resolveDogCollisions(x, z, r) {
  let res = resolveCritterColliders(x, z, r, 'dog');
  x = res[0]; z = res[1];
  // stay out of deep water
  if (terrainH(x, z) < POND.waterY + 0.12 && distToPond(x, z) < 12.5) {
    const dx = x - POND.x, dz = z - POND.z, d = Math.hypot(dx, dz) || 1;
    const need = POND.r * 0.74;
    if (d < need) { x = POND.x + dx / d * need; z = POND.z + dz / d * need; }
  }
  return [x, z];
}
function updateDog(dt) {
  const d = G.dog, px = Player.pos.x, pz = Player.pos.z;
  d.alertT = Math.max(0, d.alertT - dt); d.barkT = Math.max(0, d.barkT - dt); d.hopT = Math.max(0, d.hopT - dt);
  d.happy = damp(d.happy, 0, 0.5, dt);
  const distP = Math.hypot(px - d.x, pz - d.z);
  if (!d.found) {
    d.sitT = damp(d.sitT, 1, 5, dt); d.speed = 0; d.phase += dt * 1.4;
    if (distP < 8) d.facing = angleLerp(d.facing, Math.atan2(px - d.x, pz - d.z), 1 - Math.exp(-2.5 * dt));
    d.barkTimer -= dt;
    if (d.barkTimer <= 0) {
      d.barkTimer = distP < 18 ? 2.8 + Math.random() * 2.5 : 5.5 + Math.random() * 3;
      if (distP < 32) {
        const vol = clamp(1.12 - distP / 34, 0.24, 0.95);
        AudioSys.dogBark(vol); d.barkT = 0.35; d.hopT = 0.25;
      }
    }
    d.y = terrainH(d.x, d.z);
    return;
  }
  // following companion
  const pf = Player.facing;
  const fwdX = Math.sin(pf), fwdZ = Math.cos(pf);
  const rgtX = -Math.cos(pf), rgtZ = Math.sin(pf);
  let tx = px - fwdX * 0.35 + rgtX * 1.5, tz = pz - fwdZ * 0.35 + rgtZ * 1.5;
  // if the player is inside the cabin, wait outside by the door
  if (Math.abs(px - SITE.x) < SITE.hw && Math.abs(pz - SITE.z) < SITE.hd && World.cabin.footing) {
    tx = SITE.x + 1.5; tz = SITE.z + SITE.hd + 1.5;
  }
  d.targetX = tx; d.targetZ = tz;
  let dx = tx - d.x, dz = tz - d.z;
  const distT = Math.hypot(dx, dz);
  let desiredSpeed = 0;
  if (distT > 0.7) {
    desiredSpeed = clamp(distT * 2.6, 1.8, 8.4);
    if (distT < 1.6) desiredSpeed = Math.min(desiredSpeed, 2.4);
  }
  d.speed = damp(d.speed, desiredSpeed, desiredSpeed > d.speed ? 5.5 : 8, dt);
  if (d.speed > 0.15 && distT > 0.25) {
    const nx = d.x + dx / distT * d.speed * dt, nz = d.z + dz / distT * d.speed * dt;
    const res = resolveDogCollisions(nx, nz, 0.34);
    const moved = Math.hypot(res[0] - d.x, res[1] - d.z);
    if (moved < d.speed * dt * 0.3) d.stuckT += dt; else d.stuckT = Math.max(0, d.stuckT - dt * 2);
    d.x = res[0]; d.z = res[1];
    if (moved > 0.002) d.facing = angleLerp(d.facing, Math.atan2(res[0] - (d.x - dx / distT * d.speed * dt), res[1] - (d.z - dz / distT * d.speed * dt)) || d.facing, 1 - Math.exp(-11 * dt));
    d.phase += dt * (3.2 + d.speed * 2.1);
    d.idleT = 0; d.sitT = damp(d.sitT, 0, 9, dt);
  } else {
    d.idleT += dt; d.sitT = damp(d.sitT, d.idleT > 0.8 || d.happy > 0.2 ? 1 : 0, 4.5, dt);
    d.phase += dt * 1.3;
    if (distT < 2.2) d.facing = angleLerp(d.facing, Math.atan2(px - d.x, pz - d.z), 1 - Math.exp(-2.2 * dt));
  }
  // catch-up teleport
  if (distP > 20 || d.stuckT > 3.2) {
    let sp = resolveDogCollisions(tx, tz, 0.36);
    if (terrainH(sp[0], sp[1]) < POND.waterY + 0.2) sp = resolveDogCollisions(px, pz, 0.36);
    d.x = sp[0]; d.z = sp[1]; d.stuckT = 0; d.idleT = 0;
  }
  d.y = terrainH(d.x, d.z);
  // warning barks at the bear
  const b = G.bear, bearD = Math.hypot(b.x - d.x, b.z - d.z);
  if ((b.state === 'chase' || bearD < 12) && d.alertT <= 0.6) {
    if (d.alertT <= 0) {
      d.alertT = 2.6; d.barkT = 0.36; d.hopT = 0.3;
      AudioSys.dogBark(clamp(1 - distP / 40, 0.4, 1));
    }
  } else if (d.alertT > 0 && b.state !== 'chase' && bearD > 16) {
    // alert decays naturally
  }
  // occasional happy barks
  d.barkTimer -= dt;
  if (d.sitT > 0.8 && d.barkTimer <= 0 && b.state !== 'chase') {
    d.barkTimer = 7 + Math.random() * 9;
    if (Math.random() < 0.45) { d.barkT = 0.35; AudioSys.dogBark(0.35); }
  }
}
function petDog() {
  const d = G.dog;
  d.happy = 1; d.hopT = 0.4; d.barkT = 0.35; d.barkTimer = 5 + Math.random() * 5;
  AudioSys.dogBark(0.8); fxHearts(d.x, d.y - 0.1, d.z);
}

// ------------------------------- bear AI ------------------------------------
function updateBear(dt) {
  const b = G.bear, P = Player;
  b.attackCD = Math.max(0, b.attackCD - dt); b.roarT = Math.max(0, b.roarT - dt); b.lungeT = Math.max(0, b.lungeT - dt);
  if (G.debug.noBear) { b.speed = 0; b.y = terrainH(b.x, b.z); return; }
  const dxP = P.pos.x - b.x, dzP = P.pos.z - b.z, distP = Math.hypot(dxP, dzP);
  // once the back wall starts to rise, being inside the footprint means the cabin's walls are between you and the bear
  const insideFoot = Math.abs(P.pos.x - SITE.x) < SITE.hw - 0.2 && Math.abs(P.pos.z - SITE.z) < SITE.hd - 0.2;
  const playerInsideCabin = World.cabin.footing && World.cabin.walls >= 7 && insideFoot;
  b.coolT = Math.max(0, b.coolT - dt);
  const giveUp = (growl) => {
    b.state = 'return'; b.roarT = 0.4; b.coolT = 3.6 + Math.random() * 1.8;
    b.detourT = 0; b.detour = null; b.blockedT = 0; b.stallT = 0; b.lastDistP = distP;
    if (growl) AudioSys.bearGrowl(clamp(1 - distP / 30, 0.25, 0.7));
  };
  let tx, tz, speed = 0;
  if (b.state === 'patrol') {
    let wp = BEAR_PATH[b.wp];
    if (Math.hypot(wp[0] - b.x, wp[1] - b.z) < 1.8) { b.wp = (b.wp + 1) % BEAR_PATH.length; wp = BEAR_PATH[b.wp]; }
    tx = wp[0]; tz = wp[1];
    speed = 1.45 * (0.8 + 0.3 * Math.sin(G.time * 0.23 + 2));
    if (distP < 10.5 && !G.dead && !playerInsideCabin && b.coolT <= 0 && G.state === 'playing') {
      b.state = 'chase'; b.chaseT = 0; b.roarT = 0.85; b.stallT = 0; b.lastDistP = 1e9; b.detourT = 0; b.detour = null; b.blockedT = 0;
      tx = P.pos.x; tz = P.pos.z;
      AudioSys.bearGrowl(clamp(1 - distP / 26, 0.45, 1));
      if (G.dog.found) { G.dog.alertT = 2.8; G.dog.barkT = 0.36; }
      G.stats.bears++;
    }
  } else if (b.state === 'chase') {
    b.chaseT += dt;
    tx = P.pos.x; tz = P.pos.z;
    speed = 5.15;
    if (G.dead || playerInsideCabin) { giveUp(false); }
    else if (distP < 2.9 && b.attackCD <= 0) {
      b.attackCD = 1.75; b.lungeT = 0.5; b.roarT = 0.3; b.stallT = 0;
      AudioSys.bearHit();
      takeDamage(30, b.x, b.z, 'bear');
      if (G.dog.found) { G.dog.alertT = 2.6; G.dog.barkT = 0.36; }
    } else if (distP > 26 || b.chaseT > 18 || b.stallT > 1.6) {
      giveUp(true);
    }
  } else { // return to the patrol loop
    let wp = BEAR_PATH[b.wp];
    if (Math.hypot(wp[0] - b.x, wp[1] - b.z) < 1.6) {
      b.wp = (b.wp + 1) % BEAR_PATH.length; b.state = 'patrol'; wp = BEAR_PATH[b.wp];
    }
    tx = wp[0]; tz = wp[1];
    speed = 2.1;
    if (distP < 8 && !G.dead && !playerInsideCabin && b.coolT <= 0 && G.state === 'playing') {
      b.state = 'chase'; b.chaseT = 0; b.roarT = 0.7; b.stallT = 0; b.lastDistP = 1e9; b.detourT = 0; b.detour = null; b.blockedT = 0;
      tx = P.pos.x; tz = P.pos.z; AudioSys.bearGrowl(0.8);
    }
  }
  // detour around the cabin when it sits between the bear and where it wants to go
  if (b.detourT > 0) {
    b.detourT -= dt;
    if (!b.detour || b.detourT <= 0) { b.detourT = 0; b.detour = null; }
    else if (Math.hypot(b.detour[0] - b.x, b.detour[1] - b.z) < 1.25) { b.detourT = 0; b.detour = null; }
    else { tx = b.detour[0]; tz = b.detour[1]; speed = Math.max(speed, 2.6); }
  }
  const dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz) || 1;
  b.speed = damp(b.speed, speed, 4, dt);
  if (b.speed > 0.05) {
    const stepLen = b.speed * dt;
    const ox = b.x, oz = b.z;
    const nudged = critterStep(b.x, b.z, dx / d * stepLen, dz / d * stepLen, 0.82, 'bear');
    // don't wade into the pond
    let moved = 0;
    if (!(terrainH(nudged[0], nudged[1]) < POND.waterY + 0.25 && distToPond(nudged[0], nudged[1]) < 12.8)) {
      b.x = nudged[0]; b.z = nudged[1];
      moved = Math.hypot(b.x - ox, b.z - oz);
    }
    // blocked movement (not per-frame distance deltas) drives both cabin detours and the chase stall clock,
    // so the behaviour is identical at 30, 60, 120 or 144 fps
    const blocked = moved < stepLen * 0.3;
    if (blocked) b.blockedT += dt; else b.blockedT = Math.max(0, b.blockedT - dt * 2);
    if (b.state === 'chase') {
      if (blocked && b.detourT <= 0) b.stallT += dt; else b.stallT = 0;
    } else b.stallT = 0;
    if (b.blockedT > 0.28 && b.detourT <= 0 && World.cabin.walls >= 7 && Math.hypot(b.x - SITE.x, b.z - SITE.z) < 9.5) {
      const mx = SITE.hw + 1.75, mz = SITE.hd + 1.75;
      const corners = [[SITE.x - mx, SITE.z - mz], [SITE.x + mx, SITE.z - mz], [SITE.x - mx, SITE.z + mz], [SITE.x + mx, SITE.z + mz]];
      let best = null, bd = 1e9;
      for (const c of corners) {
        if (Math.hypot(c[0] - b.x, c[1] - b.z) < 1.35) continue; // don't pick the corner we're already standing on
        const dd = Math.hypot(c[0] - tx, c[1] - tz);
        if (dd < bd) { bd = dd; best = c; }
      }
      if (best) { b.detour = best; b.detourT = 4.2; b.blockedT = 0; }
    } else if (b.blockedT > 0.28) {
      b.blockedT = 0;
    }
    if (d > 0.05) b.facing = angleLerp(b.facing, Math.atan2(dx, dz), 1 - Math.exp(-(b.state === 'chase' ? 7 : 3.2) * dt));
    b.phase += dt * (2.0 + b.speed * 2.25);
  } else {
    b.phase += dt * 0.8;
  }
  b.y = terrainH(b.x, b.z);
}

// ------------------------------- snow / vitals ------------------------------
function updateVitals(dt) {
  const px = Player.pos.x, pz = Player.pos.z;
  const snow = snowAmountAt(px, pz);
  G.inSnow = damp(G.inSnow, snow, 2.2, dt);
  const h = terrainH(px, pz);
  const coldZone = h > SNOWLINE + 0.3;
  G.coldZone = coldZone;
  const missing = countMissingWear();
  G.coldMsgCD = Math.max(0, G.coldMsgCD - dt);
  G.fullEatCD = Math.max(0, (G.fullEatCD || 0) - dt);
  G.nearestHearth = World.cabin.hearth ? clamp(1 - Math.hypot(px - SITE.x, pz - SITE.z) / 8, 0, 1) : 0;
  G.hurtFlash = Math.max(0, G.hurtFlash - dt * 1.7);
  G.healFlash = Math.max(0, G.healFlash - dt * 1.6);
  G.invuln = Math.max(0, G.invuln - dt);
  if (coldZone) {
    if (missing === 0) {
      G.warmth = Math.min(100, G.warmth + 28 * dt);
      if (G.coldMsgCD <= 0 && G.warmth > 90) { toast('The furs hold the cold at bay', 'pelts'); G.coldMsgCD = 24; }
    } else {
      const rate = 3.5 + 14.5 * missing;
      G.warmth -= rate * dt;
      if (G.warmth <= 0) {
        G.warmth = 0;
        if (!G.dead) {
          G.health -= (10 + 2.5 * missing) * dt;
          G.hurtFlash = Math.max(G.hurtFlash, 0.25);
          if (G.health <= 0 && !G.debug.invincible) { G.health = 0; die('cold'); }
        }
        if (G.coldMsgCD <= 0) { toast('You are freezing — you need proper furs', 'hat'); G.coldMsgCD = 9; }
      } else if (G.coldMsgCD <= 0 && G.warmth < 65) {
        toast('The wind cuts through you', 'hat'); G.coldMsgCD = 12;
      }
    }
  } else {
    G.warmth = Math.min(100, G.warmth + 26 * dt);
    if (!G.dead && G.health < 100) G.health = Math.min(100, G.health + 0.35 * dt);
  }
  G.health = clamp(G.health, 0, 100); G.warmth = clamp(G.warmth, 0, 100);
  // environment audio levels
  let fire = G.nearestHearth * 0.8;
  if (World.cabin.hearth && Math.hypot(px - SITE.x, pz - SITE.z) < 5.5) fire = Math.max(fire, 0.8);
  AudioSys.tick(dt, { snow: snow, fire: fire });
}

// ------------------------------- tree felling -------------------------------
function hitTree(tree) {
  tree.hits++;
  Player.actionT = Player.actionDur;
  const cx = lerp(Player.pos.x, tree.x, 0.6), cz = lerp(Player.pos.z, tree.z, 0.6);
  const cy = tree.y + (tree.kind === 'sapling' ? 1.2 : 1.5);
  const hx = tree.x - (cx - tree.x) * 0.0;
  if (tree.kind === 'sapling') AudioSys.cut(); else AudioSys.chop();
  fxSpark(tree.x + (Player.pos.x - tree.x) * 0.1, cy, tree.z + (Player.pos.z - tree.z) * 0.1, tree.kind === 'sapling' ? 5 : 8, [0.86, 0.72, 0.5], 2.2, 0.6, 0.14);
  fxPuff(tree.x, cy - 0.2, tree.z, 3, [0.55, 0.72, 0.4], 1.2, 0.22, false);
  if (tree.hits >= tree.maxHits) fellTree(tree);
}
function fellTree(tree) {
  let dx = tree.x - Player.pos.x, dz = tree.z - Player.pos.z;
  let l = Math.hypot(dx, dz);
  if (l < 0.01) { dx = 0; dz = 1; l = 1; }
  dx /= l; dz /= l;
  tree.state = 'falling'; tree.fallT = 0; tree.fallDur = tree.kind === 'sapling' ? 0.8 : 1.25;
  tree.fallDx = dx; tree.fallDz = dz; tree.fallTheta = Math.atan2(dx, dz); tree.fallSound = false;
  tree.collider.r = 0;
  // mesh in local space, falling toward +Z
  const mb = new MeshBuilder();
  addTreeToBuilder(mb, tree, 0, 0, 0);
  if (tree.fallMesh) disposeMesh(tree.fallMesh);
  tree.fallMesh = uploadMesh(mb, { dynamic: true });
  G.stats.trees++;
  rebuildChopMesh();
}
function updateFallingTrees(dt) {
  for (const t of World.trees) {
    if (t.state !== 'falling') continue;
    t.fallT += dt;
    if (!t.fallSound && t.fallT > 0.35) {
      t.fallSound = true;
      const d = Math.hypot(Player.pos.x - t.x, Player.pos.z - t.z), vol = clamp(1 - d / 60, 0.15, 1);
      AudioSys.treeFall(vol);
    }
    const k = clamp(t.fallT / t.fallDur, 0, 1);
    t.fallTh = k * k * 1.5;
    if (k >= 1) {
      // settle into a pickup
      const off = t.kind === 'sapling' ? 1.6 : 2.7;
      let ix = t.x + t.fallDx * off, iz = t.z + t.fallDz * off;
      if (Math.hypot(ix, iz) > 84) { ix = t.x; iz = t.z + 0.8; }
      if (distToSite(ix, iz) < 5.5) { ix = t.x + 1.2; iz = t.z + 0.8; }
      const it = addItem(t.itemType, ix, iz, t.fallTheta);
      it.rot = t.fallTheta; it.seed = 7000 + t.id;
      t.itemId = it.id;
      t.state = 'stump'; t.fallTh = 0;
      if (t.fallMesh) { disposeMesh(t.fallMesh); t.fallMesh = null; }
      rebuildPickupsMesh();
      fxPuff(ix, terrainH(ix, iz) + 0.25, iz, 12, [0.72, 0.62, 0.48], 2.2, 0.3, false);
      AudioSys.place();
      rebuildChopMesh();
    }
  }
}
