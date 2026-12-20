// ---------------------------------------------------------------------------
// Player controller, third-person camera, interaction selection & actions
// ---------------------------------------------------------------------------
const Input = {
  moveX: 0, moveZ: 0, sprint: false, jumpPressed: false, jumpHeld: false,
  lookDX: 0, lookDY: 0, wheel: 0, dragging: false
};

const Player = {
  pos: { x: SPAWN.x, y: terrainH(SPAWN.x, SPAWN.z), z: SPAWN.z },
  vel: { x: 0, y: 0, z: 0 }, grounded: true, facing: PI,
  camYaw: 0, camPitch: -0.24, camDist: 6.6,
  camPos: { x: SPAWN.x, y: terrainH(SPAWN.x, SPAWN.z) + 3.4, z: SPAWN.z + 6.6 },
  camLook: { x: SPAWN.x, y: terrainH(SPAWN.x, SPAWN.z) + 1.4, z: SPAWN.z },
  camFov: 58, walkPhase: 0, speed: 0, landT: 0, actionT: 0, actionDur: 0.42,
  stepDist: 0, prompt: null, wade: 0, splashCD: 0, lastSurface: 'grass', headYaw: 0
};

function initPlayer() {
  const p = Player;
  p.pos.x = SPAWN.x; p.pos.z = SPAWN.z; p.pos.y = groundY(SPAWN.x, SPAWN.z);
  p.vel.x = p.vel.y = p.vel.z = 0; p.grounded = true; p.facing = PI; p.camYaw = 0; p.camPitch = -0.24; p.camDist = 6.6;
  p.camPos.x = p.pos.x; p.camPos.y = p.pos.y + 3.2; p.camPos.z = p.pos.z + 6.4;
  p.camLook.x = p.pos.x; p.camLook.y = p.pos.y + 1.4; p.camLook.z = p.pos.z;
  p.walkPhase = 0; p.speed = 0; p.landT = 0; p.actionT = 0; p.stepDist = 0; p.prompt = null; p.headYaw = 0;
}

function cameraForward(yaw, pitch) {
  const cp = Math.cos(pitch);
  return { x: Math.sin(yaw) * cp, y: Math.sin(pitch), z: -Math.cos(yaw) * cp };
}
function groundY(x, z) {
  let g = terrainH(x, z);
  const c = World.cabin;
  if (c && c.footing) {
    const lx = x - SITE.x, lz = z - SITE.z;
    if (Math.abs(lx) < SITE.hw + 0.02 && Math.abs(lz) < SITE.hd + 0.02) g = Math.max(g, SITE.floorY);
  }
  return g;
}
function insideCabinFootprint(x, z, pad) {
  const p = pad || 0;
  return Math.abs(x - SITE.x) < SITE.hw + p && Math.abs(z - SITE.z) < SITE.hd + p;
}

function collidePlayerWorld(x, z, r) {
  for (const c of World.colliders) {
    if (c.r <= 0) continue;
    const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), min = c.r + r;
    if (d < min) {
      if (d > 1e-4) { x = c.x + dx / d * min; z = c.z + dz / d * min; }
      else { x = c.x + min; }
    }
  }
  const boxes = getCabinBoxes();
  for (const b of boxes) {
    const nx = clamp(x, b.x0, b.x1), nz = clamp(z, b.z0, b.z1);
    const dx = x - nx, dz = z - nz, d = Math.hypot(dx, dz);
    if (d < r) {
      if (d > 1e-4) { x = nx + dx / d * r; z = nz + dz / d * r; }
      else {
        // centre is inside the box: push out along nearest face
        const dl = x - b.x0, dr = b.x1 - x, dt = z - b.z0, db = b.z1 - z;
        const m = Math.min(dl, dr, dt, db);
        if (m === dl) x = b.x0 - r; else if (m === dr) x = b.x1 + r; else if (m === dt) z = b.z0 - r; else z = b.z1 + r;
      }
    }
  }
  const rr = Math.hypot(x, z);
  if (rr > PLAY_RADIUS) { x = x / rr * PLAY_RADIUS; z = z / rr * PLAY_RADIUS; }
  return [x, z];
}
function pointBlockedForCamera(x, y, z) {
  // Trees, rocks and camp props no longer yank the camera in: anything between the camera and the hero
  // is dissolved by the round cutout window in the main shader instead (see renderFrame). Only terrain,
  // the cabin walls and the finished roof still act as hard camera blockers.
  if (y < terrainH(x, z) + 0.32) return true;
  const boxes = getCabinBoxes();
  for (const b of boxes) {
    if (x > b.x0 - 0.18 && x < b.x1 + 0.18 && z > b.z0 - 0.18 && z < b.z1 + 0.18 && y > b.y0 - 0.2 && y < b.y1 + 0.15) return true;
  }
  // the finished roof is opaque too: keep the camera underneath it when the player is inside
  if (World.cabin && World.cabin.roof) {
    const lx = x - SITE.x, lz = Math.abs(z - SITE.z);
    const eaveZ = SITE.hd + SITE.roofOver;
    if (Math.abs(lx) <= SITE.hw + 0.62 && lz <= eaveZ + 0.12) {
      const yRidge = SITE.floorY + SITE.wallTop + SITE.ridgeH;
      const yEave = SITE.floorY + SITE.wallTop - 0.56;
      const roofY = yRidge - (yRidge - yEave) * Math.min(1, lz / eaveZ);
      if (y > roofY - 0.32 && y < yRidge + 0.8) return true;
    }
  }
  return false;
}
function cameraClearDistance(tx, ty, tz, dx, dy, dz, maxDist) {
  const steps = 20;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, dist = maxDist * t;
    if (pointBlockedForCamera(tx + dx * dist, ty + dy * dist, tz + dz * dist)) {
      return Math.max(0.6, maxDist * (i - 1) / steps - 0.12);
    }
  }
  return maxDist;
}

function updatePlayer(dt) {
  const P = Player, pos = P.pos, vel = P.vel;
  if (G.state !== 'playing' && G.state !== 'ending') {
    P.prompt = null;
    updateCameraOrbitOnly(dt);
    return;
  }
  // look
  if (Input.lookDX || Input.lookDY) {
    P.camYaw += Input.lookDX * 0.0046;
    P.camPitch = clamp(P.camPitch - Input.lookDY * 0.0038, -0.95, 0.42);
    Input.lookDX = 0; Input.lookDY = 0;
  }
  if (Input.wheel) { P.camDist = clamp(P.camDist + Input.wheel * 0.004, 3.2, 11.5); Input.wheel = 0; }
  // low ceiling indoors: keep the orbit camera from diving through the floor or clipping the roof
  if (World.cabin.footing && World.cabin.roof && insideCabinFootprint(P.pos.x, P.pos.z, 0.05)) P.camPitch = clamp(P.camPitch, -0.30, 0.32);

  P.actionT = Math.max(0, P.actionT - dt);
  P.landT = Math.max(0, P.landT - dt * 4.2);
  P.splashCD = Math.max(0, P.splashCD - dt);

  const frozen = G.dead || G.modal !== null;
  let ix = frozen ? 0 : Input.moveX, iz = frozen ? 0 : Input.moveZ;
  const il = Math.hypot(ix, iz);
  if (il > 1) { ix /= il; iz /= il; }
  // camera-relative basis
  const fx = Math.sin(P.camYaw), fz = -Math.cos(P.camYaw);
  const rx = Math.cos(P.camYaw), rz = Math.sin(P.camYaw);
  const wishX = fx * iz + rx * ix, wishZ = fz * iz + rz * ix;
  const hasInput = Math.hypot(wishX, wishZ) > 0.02;

  // jump
  if (Input.jumpPressed && P.grounded && !frozen) {
    vel.y = 6.6; P.grounded = false; AudioSys.step(); fxPuff(pos.x, pos.y + 0.1, pos.z, 3, [0.8, 0.8, 0.74], 0.7, 0.16, false);
  }
  Input.jumpPressed = false;

  // speed
  const deepWater = terrainH(pos.x, pos.z) < POND.waterY - 0.05 && distToPond(pos.x, pos.z) < POND.r;
  const shallow = terrainH(pos.x, pos.z) < POND.waterY + 0.08 && distToPond(pos.x, pos.z) < 12.2;
  P.wade = shallow ? 1 : 0;
  let maxSpd = Input.sprint ? 7.0 : 4.45;
  if (G.carry) maxSpd *= 0.74;
  if (G.warmth < 22 && G.coldZone) maxSpd *= 0.78;
  if (deepWater) maxSpd *= 0.6; else if (shallow) maxSpd *= 0.8;
  if (P.actionT > 0) maxSpd *= 0.45;
  const accel = P.grounded ? 34 : 11;
  if (hasInput) {
    vel.x = approach(vel.x, wishX * maxSpd, accel * dt);
    vel.z = approach(vel.z, wishZ * maxSpd, accel * dt);
  } else if (P.grounded) {
    const sp = Math.hypot(vel.x, vel.z), ns = Math.max(0, sp - 36 * dt);
    if (sp > 1e-4) { vel.x *= ns / sp; vel.z *= ns / sp; } else { vel.x = 0; vel.z = 0; }
  } else {
    const k = Math.exp(-0.25 * dt); vel.x *= k; vel.z *= k;
  }

  // integrate horizontal + collisions
  if (!frozen) {
    let nx = pos.x + vel.x * dt, nz = pos.z + vel.z * dt;
    const res = collidePlayerWorld(nx, nz, 0.38);
    if (Math.abs(res[0] - nx) > 1e-5) vel.x *= 0.2;
    if (Math.abs(res[1] - nz) > 1e-5) vel.z *= 0.2;
    pos.x = res[0]; pos.z = res[1];
  } else {
    vel.x = 0; vel.z = 0;
  }

  // vertical / ground
  if (!frozen) {
    if (P.grounded) {
      const g = groundY(pos.x, pos.z);
      if (g >= pos.y - 0.7) { pos.y = g; vel.y = 0; }
      else { P.grounded = false; vel.y = 0; }
    } else {
      vel.y -= 18.5 * dt;
      if (vel.y < -30) vel.y = -30;
      pos.y += vel.y * dt;
      const g = groundY(pos.x, pos.z);
      if (vel.y <= 0 && pos.y <= g) {
        const impact = -vel.y;
        pos.y = g; vel.y = 0; P.grounded = true;
        P.landT = clamp(impact / 12, 0, 0.55);
        if (impact > 3.2) {
          const snowy = snowAmountAt(pos.x, pos.z) > 0.4;
          fxPuff(pos.x, pos.y + 0.08, pos.z, 5 + Math.floor(impact), snowy ? [0.94, 0.96, 1] : [0.82, 0.76, 0.64], 1.4, 0.22, false);
          if (!snowy) AudioSys.step('grass');
        }
      }
    }
  }

  const hs = Math.hypot(vel.x, vel.z);
  P.speed = hs;
  // facing
  if (P.actionT <= 0 && hs > 0.35 && !frozen) {
    const tf = Math.atan2(vel.x, vel.z);
    P.facing = angleLerp(P.facing, tf, 1 - Math.exp(-13 * dt));
  }
  // walk cycle & steps
  if (P.grounded && hs > 0.5) {
    P.walkPhase += dt * (3.6 + hs * 1.62);
    P.stepDist += hs * dt;
    const stepLen = Input.sprint ? 2.5 : 2.0;
    if (P.stepDist > stepLen) {
      P.stepDist = 0;
      let surf = 'grass';
      if (snowAmountAt(pos.x, pos.z) > 0.35) surf = 'snow';
      else if (World.cabin.footing && insideCabinFootprint(pos.x, pos.z, 0.1)) surf = 'wood';
      AudioSys.step(surf);
      if (surf === 'snow') fxPuff(pos.x, pos.y + 0.04, pos.z, 2, [0.94, 0.97, 1], 0.5, 0.16, false);
      else if (surf === 'grass' && Math.random() < 0.45) fxPuff(pos.x, pos.y + 0.04, pos.z, 1, [0.8, 0.76, 0.64], 0.4, 0.13, false);
    }
    if (shallow && P.splashCD <= 0) {
      P.splashCD = 0.42;
      AudioSys.splash();
      for (let i = 0; i < 5; i++) FX.spawn({ x: pos.x + (Math.random() - 0.5) * 0.5, y: POND.waterY + 0.04, z: pos.z + (Math.random() - 0.5) * 0.5, vx: (Math.random() - 0.5) * 1.2, vy: 0.7 + Math.random() * 0.6, vz: (Math.random() - 0.5) * 1.2, life: 0.45, size: 0.15, r: 0.86, g: 0.93, b: 1.0, a: 0.7, sprite: 0, add: false, grav: 3.5 });
    }
  } else if (P.grounded) {
    P.walkPhase = damp(P.walkPhase, Math.round(P.walkPhase / PI) * PI, 9, dt);
  }

  // interaction prompt
  P.prompt = G.modal ? null : computeInteraction();
  if (P.prompt && P.prompt.face) {
    // gentle head turn only; body stays player driven
  }
  updateCamera(dt, true);
}

function updateCameraOrbitOnly(dt) {
  // slowly settle camera toward player while in menus
  updateCamera(dt, false);
}

function updateCamera(dt, active) {
  const P = Player, pos = P.pos;
  const f = cameraForward(P.camYaw, P.camPitch);
  const movingFast = P.speed > 5.3 && Input.sprint;
  P.camFov = damp(P.camFov, 57 + (movingFast ? 4 : 0) + (G.coldZone && G.warmth < 20 ? -1.5 : 0), 5, dt);
  const tx = pos.x, ty = pos.y + 1.48, tz = pos.z;
  let ox = -f.x * P.camDist, oy = -f.y * P.camDist + 0.42, oz = -f.z * P.camDist;
  const olen = Math.hypot(ox, oy, oz) || 1;
  const clear = cameraClearDistance(tx, ty, tz, ox / olen, oy / olen, oz / olen, olen);
  const sc = clear / olen;
  let dx = tx + ox * sc, dy = ty + oy * sc, dz = tz + oz * sc;
  const tg = terrainH(dx, dz) + 0.42;
  if (dy < tg) dy = tg;
  const curDist = Math.hypot(P.camPos.x - tx, P.camPos.y - ty, P.camPos.z - tz);
  const pulling = clear < curDist - 0.1;
  const k = 1 - Math.exp(-(pulling ? 26 : 12) * dt), ky = 1 - Math.exp(-(pulling ? 24 : 10) * dt);
  P.camPos.x += (dx - P.camPos.x) * k;
  P.camPos.y += (dy - P.camPos.y) * ky;
  P.camPos.z += (dz - P.camPos.z) * k;
  const kl = 1 - Math.exp(-22 * dt);
  P.camLook.x += (tx - P.camLook.x) * kl;
  P.camLook.y += (ty - P.camLook.y) * kl;
  P.camLook.z += (tz - P.camLook.z) * kl;
}

// ------------------------------- interaction selection ----------------------
function computeInteraction() {
  const P = Player, px = P.pos.x, pz = P.pos.z, py = P.pos.y;
  const cands = [];
  const add = (c) => cands.push(c);

  // --- traps ---
  for (const t of G.traps) {
    const d = Math.hypot(px - t.x, pz - t.z);
    if (t.state === 'caught' && d < 2.8) add({ prio: 10, dist: d, kind: 'collect', trap: t, label: 'Collect hare', sub: '+1 pelt, +1 meat', icon: 'trap', enabled: true });
    else if ((t.state === 'empty' || t.state === 'armed') && d < 2.3) add({ prio: 24, dist: d, kind: 'packTrap', trap: t, label: 'Pack up snare', sub: trapTrackHint(t), icon: 'trap', enabled: true });
  }

  // --- loose items / snow nodes ---
  for (const it of World.items) {
    if (!it.active) continue;
    const d = Math.hypot(px - it.x, pz - it.z);
    if (d > 2.4 || Math.abs(py - it.y) > 2.2) continue;
    const ty = it.type;
    if (ty === 'iron' || ty === 'quartz') {
      if (G.inv.axe <= 0) continue;
      const dressed = countMissingWear() === 0;
      let sub = it.hits > 0 ? 'cracking…' : (ty === 'iron' ? 'iron veins in the rock' : 'pale crystal');
      if (!dressed) sub = 'too cold without full furs';
      add({ prio: 20, dist: d, kind: 'harvestNode', item: it, label: ty === 'iron' ? 'Break ironstone' : 'Break quartz', sub, icon: ty, enabled: dressed, face: true });
    } else if (ty === 'log' || ty === 'pole') {
      if (G.carry) continue;
      add({ prio: 20, dist: d, kind: 'takeCarry', item: it, label: ty === 'log' ? 'Take log' : 'Take sapling', sub: ty === 'log' ? 'for the walls' : 'for the roof', icon: ty, enabled: true, face: true });
    } else {
      const meta = { stick: ['Pick up stick', 'sticks', 'stick'], stone: ['Gather stone', 'stones', 'stone'], sharp: ['Take sharp stone', 'sharp', 'sharp'] }[ty];
      if (!meta) continue;
      add({ prio: 20, dist: d, kind: 'pickup', item: it, label: meta[0], sub: '', icon: meta[2], enabled: true });
    }
  }
  // --- berry bushes ---
  for (const b of World.bushes) {
    if (b.berries <= 0) continue;
    const d = Math.hypot(px - b.x, pz - b.z);
    if (d < 2.6) add({ prio: 22, dist: d, kind: 'berries', bush: b, label: 'Gather berries', sub: b.berries + ' ripe', icon: 'berries', enabled: true, face: true });
  }
  // --- dog: finding & petting ---
  const dg = G.dog, dDog = Math.hypot(px - dg.x, pz - dg.z);
  if (!dg.found && dDog < 3.6) add({ prio: 12, dist: dDog, kind: 'befriend', label: 'Say hello', sub: 'a border collie', icon: 'dog', enabled: true, face: true });
  if (dg.found && dDog < 2.8) add({ prio: 72, dist: dDog, kind: 'pet', label: 'Pet collie', sub: '', icon: 'dog', enabled: true, face: true });

  // --- hearth & bed inside the cabin ---
  const inCabin = World.cabin.footing && insideCabinFootprint(px, pz, -0.12);
  if (World.cabin.hearth) {
    const hx = SITE.x - 1.5, hz = SITE.z - 0.92;
    const d = Math.hypot(px - hx, pz - hz);
    if (d < 2.25 && G.inv.meat > 0) add({ prio: 26, dist: d, kind: 'cook', label: 'Cook meat', sub: `${G.inv.meat} raw → cooked`, icon: 'cooked', enabled: true, face: true });
  }
  if (World.cabin.bed) {
    const bx = SITE.x + 1.5, bz = SITE.z - 0.62;
    const d = Math.hypot(px - bx, pz - bz);
    if (d < 2.3) add({ prio: 26, dist: d, kind: 'rest', label: 'Rest', sub: 'heal and wake by the cabin', icon: 'bed', enabled: true, face: true });
  }

  // --- choppable trees ---
  if (G.inv.axe > 0 && !G.carry) {
    let bestT = null, bestD = 3.15;
    for (const t of World.trees) {
      if (t.state !== 'standing') continue;
      const d = Math.hypot(px - t.x, pz - t.z) - (t.kind === 'sapling' ? 0.4 : 0.8);
      if (d < bestD) { bestD = d; bestT = t; }
    }
    if (bestT) {
      add({ prio: 30, dist: Math.max(0, bestD), kind: 'chop', tree: bestT, label: bestT.kind === 'sapling' ? 'Cut sapling' : 'Chop tree', sub: bestT.kind === 'sapling' ? 'roof pole' : 'wall log', icon: 'axe', enabled: true, face: true });
    }
  }

  // --- cabin site ---
  const dSite = distToSite(px, pz);
  const c = World.cabin;
  if (dSite < 7.4 && !inCabin) {
    if (!c.footing) {
      const have = G.inv.stones >= 5;
      // don't let a disabled stage prompt swallow the "Drop ..." fallback while carrying
      if (have || !G.carry) add({ prio: have ? 28 : 42, dist: dSite, kind: 'site', siteAct: 'footing', label: 'Lay stone footing', sub: `${Math.min(5, G.inv.stones)}/5 stones`, icon: 'stone', enabled: have });
    } else if (c.walls < 8) {
      if (G.carry === 'log') add({ prio: 28, dist: dSite, kind: 'site', siteAct: 'wall', label: 'Place log on wall', sub: `${c.walls}/8 logs`, icon: 'log', enabled: true, face: true });
      else if (!G.carry) add({ prio: 42, dist: dSite, kind: 'site', siteAct: 'none', label: 'Log walls', sub: `${c.walls}/8 logs`, icon: 'log', enabled: false });
    } else if (c.poles < 5) {
      if (G.carry === 'pole') add({ prio: 28, dist: dSite, kind: 'site', siteAct: 'roof', label: 'Place roof pole', sub: `${c.poles}/5 poles`, icon: 'pole', enabled: true, face: true });
      else if (!G.carry) add({ prio: 42, dist: dSite, kind: 'site', siteAct: 'none', label: 'Roof frame', sub: `${c.poles}/5 poles`, icon: 'pole', enabled: false });
    } else if (!G.carry) {
      const built = countAddonsBuilt();
      if (built < 5) add({ prio: 28, dist: dSite, kind: 'site', siteAct: 'menu', label: 'Cabin fittings', sub: `${built}/5 built`, icon: 'hearth', enabled: true });
    }
  }

  // --- set trap fallback ---
  if (G.inv.traps > 0 && !G.carry) {
    const tx = px + Math.sin(P.facing) * 0.95, tz = pz + Math.cos(P.facing) * 0.95;
    if (canSetTrapAt(tx, tz)) add({ prio: 60, dist: 1, kind: 'setTrap', tx, tz, label: 'Set snare', sub: `snare ×${G.inv.traps}`, icon: 'trap', enabled: true });
  }
  // --- drop carried item ---
  if (G.carry) add({ prio: 86, dist: 1, kind: 'drop', label: G.carry === 'log' ? 'Drop log' : 'Drop sapling', sub: '', icon: G.carry, enabled: true });

  if (!cands.length) return null;
  cands.sort((a, b) => (a.prio - b.prio) || (a.dist - b.dist));
  return cands[0];
}

function doInteract() {
  if (G.modal || G.dead || G.state !== 'playing') return;
  const it = computeInteraction();
  if (!it) return;
  if (!it.enabled) { AudioSys.click(); return; }
  const P = Player;
  const faceTo = (x, z) => { P.facing = Math.atan2(x - P.pos.x, z - P.pos.z); };
  switch (it.kind) {
    case 'pickup': {
      const item = it.item;
      item.active = false;
      if (item.respawn > 0) { item.timer = item.respawn; item.respawning = true; }
      const key = item.type === 'stick' ? 'sticks' : (item.type === 'stone' ? 'stones' : 'sharp');
      giveItem(key, 1);
      AudioSys.pickup(); toastPickup(key, 1);
      fxSpark(item.x, item.y + 0.25, item.z, 4, [1.0, 0.92, 0.7], 1.4, 0.4, 0.14);
      rebuildPickupsMesh(); refreshUI();
      break;
    }
    case 'takeCarry': {
      const item = it.item; faceTo(item.x, item.z);
      item.active = false; item.respawning = false;
      G.carry = item.carry;
      rebuildPickupsMesh(); AudioSys.place(); refreshUI();
      toast(G.carry === 'log' ? 'Carrying a log' : 'Carrying a sapling', G.carry);
      break;
    }
    case 'harvestNode': {
      if (P.actionT > 0) break;
      const item = it.item; faceTo(item.x, item.z);
      P.actionT = P.actionDur = 0.42;
      AudioSys.chop();
      fxSpark(item.x, item.y + 0.35, item.z, 8, item.type === 'iron' ? [0.95, 0.66, 0.42] : [0.72, 0.9, 1.0], 2.4, 0.55, 0.14);
      item.hits++;
      if (item.hits >= item.maxHits) {
        item.active = false;
        const key = item.type === 'iron' ? 'ironstone' : 'quartz';
        giveItem(key, 2); AudioSys.craft(); toastPickup(key, 2);
        fxSpark(item.x, item.y + 0.4, item.z, 10, item.type === 'iron' ? [1.0, 0.7, 0.4] : [0.75, 0.92, 1.0], 2.8, 0.55, 0.17);
        rebuildPickupsMesh();
      }
      refreshUI();
      break;
    }
    case 'berries': {
      const b = it.bush; faceTo(b.x, b.z);
      const n = b.berries; b.berries = 0; b.regen = 42;
      giveItem('berries', n);
      AudioSys.pickup(); toastPickup('berries', n);
      fxSpark(b.x, b.y + 0.8, b.z, 5, [1.0, 0.3, 0.3], 1.3, 0.45, 0.14);
      rebuildPickupsMesh(); refreshUI();
      break;
    }
    case 'befriend': {
      const d = G.dog;
      d.found = true; d.state = 'follow'; d.hopT = 0.4; d.barkT = 0.36; d.happy = 1; d.idleT = 0;
      AudioSys.dogBark(1); fxHearts(d.x, d.y - 0.1, d.z);
      toast('A border collie joins you', 'dog'); refreshUI();
      break;
    }
    case 'pet': petDog(); break;
    case 'chop': {
      P.facing = Math.atan2(it.tree.x - P.pos.x, it.tree.z - P.pos.z);
      if (P.actionT > 0) break;
      hitTree(it.tree); refreshUI();
      break;
    }
    case 'cook': cookMeatAtHearth(); break;
    case 'rest': restInBed(); break;
    case 'collect': collectCaughtTrap(it.trap); break;
    case 'packTrap': packUpTrap(it.trap); break;
    case 'setTrap': {
      const tx = P.pos.x + Math.sin(P.facing) * 0.95, tz = P.pos.z + Math.cos(P.facing) * 0.95;
      placeTrapAt(tx, tz); refreshUI();
      break;
    }
    case 'drop': {
      const tx = P.pos.x + Math.sin(P.facing) * 1.0, tz = P.pos.z + Math.cos(P.facing) * 1.0;
      const item = addItem(G.carry, tx, tz, Math.random() * TAU);
      item.seed = 9100 + item.id;
      G.carry = null; rebuildPickupsMesh(); AudioSys.place(); refreshUI();
      break;
    }
    case 'site': {
      const c = World.cabin;
      if (it.siteAct === 'footing') {
        payCost({ stones: 5 }); c.footing = true;
        rebuildCabinMesh(); AudioSys.build(); fxPuff(SITE.x, SITE.y + 0.3, SITE.z + 2.6, 16, [0.88, 0.84, 0.76], 2.0, 0.3, false);
        toast('Stone footing laid', 'stone'); refreshUI();
      } else if (it.siteAct === 'wall') {
        G.carry = null; c.walls++; rebuildCabinMesh();
        AudioSys.build(); fxPuff(SITE.x, SITE.floorY + c.walls * 0.3, SITE.z + SITE.hd, 10, [0.84, 0.76, 0.6], 1.4, 0.25, false);
        if (c.walls >= 8) toast('The walls are raised', 'log');
        refreshUI();
      } else if (it.siteAct === 'roof') {
        G.carry = null; c.poles++; if (c.poles >= 5) c.roof = true;
        rebuildCabinMesh(); AudioSys.build();
        fxSpark(SITE.x, SITE.floorY + 4.2, SITE.z, 8, [1.0, 0.86, 0.56], 2.0, 0.5, 0.16);
        if (c.roof) { toast('The roof is on', 'pole'); fxPuff(SITE.x, SITE.floorY + 4.9, SITE.z, 18, [0.86, 0.8, 0.68], 2.0, 0.32, false); }
        refreshUI();
      } else if (it.siteAct === 'menu') {
        openModal('craft', { cabin: true });
      }
      break;
    }
  }
}
