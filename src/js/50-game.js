// ---------------------------------------------------------------------------
// Game loop, simulation orchestration, rendering passes, ambient effects
// ---------------------------------------------------------------------------
const SUN_DIR = V3.norm([-0.5, 0.63, 0.43]);
const ENV = {
  sunCol: [1.36, 1.17, 0.92], skyCol: [0.46, 0.56, 0.74], gndCol: [0.3, 0.27, 0.22],
  fogCol: [0.75, 0.82, 0.9], fogDens: 0.0035
};
const Game = {
  fps: 0, fpsAcc: 0, fpsFrames: 0, shake: 0, staticVP: null, dynVP: null, dynCenter: [0, 4, 10],
  lastTime: 0, raf: 0, ambientTick: 0, smokeTick: 0, fireTick: 0, snowTick: 0, moteTick: 0, running: false,
  cameraPos: [0, 6, 38], cameraLook: [0, 4.6, -5], cameraFov: 57, staticShadowDirty: true, frame: 0
};

function initGame() {
  computeStaticShadowVP();
  Game.dynCenter = [Player.pos.x, Player.pos.y + 1, Player.pos.z];
  refreshUI();
}

function computeStaticShadowVP() {
  const center = [2, 2, -4];
  const eye = [center[0] + SUN_DIR[0] * 280, center[1] + SUN_DIR[1] * 280, center[2] + SUN_DIR[2] * 280];
  const view = m4lookAt(eye, center, [0, 1, 0]);
  const proj = m4ortho(-134, 134, -134, 134, 20, 580);
  Game.staticVP = m4mul(proj, view);
}
function computeDynamicShadowVP(center) {
  const eye = [center[0] + SUN_DIR[0] * 90, center[1] + SUN_DIR[1] * 90, center[2] + SUN_DIR[2] * 90];
  const view = m4lookAt(eye, center, [0, 1, 0]);
  const proj = m4ortho(-31, 31, -31, 31, 1, 200);
  return m4mul(proj, view);
}
function updateDoor(dt) {
  const c = World.cabin;
  if (!c.door) { c.doorOpen = 0; return; }
  const px = Player.pos.x, pz = Player.pos.z;
  const frontX = SITE.x, frontZ = SITE.z + SITE.hd + 0.1;
  const nearFront = Math.hypot(px - frontX, pz - frontZ) < 2.05 && pz > SITE.z + SITE.hd - 0.5;
  const inside = insideCabinFootprint(px, pz, 0) && (frontZ - pz) < 2.4;
  const want = (G.state === 'playing' && !G.dead && (nearFront || inside)) ? 1 : 0;
  c.doorOpen = damp(c.doorOpen, want, want ? 9 : 5.5, dt);
  if (c.doorOpen < 0.002) c.doorOpen = 0;
  if (c.doorOpen > 0.998) c.doorOpen = 1;
}
function getDoorMatrix() {
  const a = World.cabin.door ? World.cabin.doorOpen : 0;
  return m4mul(m4translate(SITE.x - SITE.doorHalf, SITE.floorY, SITE.z + SITE.hd + 0.12), m4rotY(-1.9 * a));
}

// ------------------------------- simulation --------------------------------
function updatePickupRespawns(dt) {
  let dirty = false;
  for (const it of World.items) {
    if (!it.active && it.respawning && it.respawn > 0) {
      it.timer -= dt;
      if (it.timer <= 0) { it.active = true; it.respawning = false; dirty = true; }
    }
  }
  for (const b of World.bushes) {
    if (b.berries < b.max) {
      b.regen -= dt;
      if (b.regen <= 0) { b.berries = b.max; dirty = true; }
    }
  }
  if (dirty) rebuildPickupsMesh();
}

function updateAmbientFx(dt) {
  const t = G.time;
  const px = Player.pos.x, pz = Player.pos.z, py = Player.pos.y;
  // snow flurries around the player in the high country
  const snow = snowAmountAt(px, pz);
  if (snow > 0.15 && (G.state !== 'intro')) {
    Game.snowTick -= dt;
    while (Game.snowTick <= 0) {
      Game.snowTick += 0.034 * (1 - snow * 0.25);
      const a = Math.random() * TAU, rr = 2 + Math.sqrt(Math.random()) * 17;
      FX.spawn({
        x: px + Math.cos(a) * rr, y: py + 3 + Math.random() * 9, z: pz + Math.sin(a) * rr,
        vx: -0.9 + (Math.random() - 0.5) * 0.6, vy: -(1.0 + Math.random() * 1.1), vz: 0.4 + (Math.random() - 0.5) * 0.6,
        life: 5.0 + Math.random() * 2.5, size: 0.10 + Math.random() * 0.10, sizeEnd: 0.06,
        r: 1.0, g: 1.0, b: 1.0, a: 0.95, sprite: 0, add: false, drag: 0.02, fadeIn: 0.3, swirl: 0.65
      });
    }
  }
  // golden motes in the valley meadow (subtle life)
  if (G.state === 'playing' && snow < 0.2) {
    Game.moteTick -= dt;
    if (Game.moteTick <= 0) {
      Game.moteTick = 0.24;
      const a = Math.random() * TAU, rr = 3 + Math.random() * 9;
      FX.spawn({ x: px + Math.cos(a) * rr, y: py + 0.7 + Math.random() * 2.2, z: pz + Math.sin(a) * rr, vx: 0.15 + Math.random() * 0.2, vy: 0.08 + Math.random() * 0.12, vz: -0.1 + Math.random() * 0.2, life: 4.0 + Math.random() * 2.0, size: 0.045 + Math.random() * 0.04, r: 1.0, g: 0.9, b: 0.6, a: 0.55, sprite: 0, add: true, drag: 0.05, fadeIn: 0.8, fadePow: 1.5, swirl: 0.35 });
    }
  }
  // hearth fire + chimney smoke + lantern embers
  if (World.cabin.hearth) {
    Game.fireTick -= dt;
    while (Game.fireTick <= 0) {
      Game.fireTick += 0.045;
      const fx = SITE.x - 1.5 + (Math.random() - 0.5) * 0.52, fz = SITE.z - 1.08;
      FX.spawn({ x: fx, y: SITE.floorY + 0.34 + Math.random() * 0.14, z: fz, vx: (Math.random() - 0.5) * 0.16, vy: 0.65 + Math.random() * 0.55, vz: (Math.random() - 0.5) * 0.12, life: 0.45 + Math.random() * 0.35, size: 0.32 + Math.random() * 0.16, sizeEnd: 0.08, r: 1.15, g: 0.5 + Math.random() * 0.2, b: 0.14, a: 0.75, sprite: 0, add: true, drag: 0.6, fadePow: 1.3 });
      if (Math.random() < 0.3) FX.spawn({ x: fx + (Math.random() - 0.5) * 0.24, y: SITE.floorY + 0.5, z: fz, vx: (Math.random() - 0.5) * 0.7, vy: 1.2 + Math.random() * 1.0, vz: (Math.random() - 0.5) * 0.4, life: 1.0 + Math.random() * 0.8, size: 0.06, r: 1.2, g: 0.7, b: 0.25, a: 0.9, sprite: 2, add: true, grav: -0.2, drag: 0.4, swirl: 0.5 });
    }
    Game.smokeTick -= dt;
    while (Game.smokeTick <= 0) {
      Game.smokeTick += 0.16;
      const ct = World.chimneyTop;
      if (ct) {
        FX.spawn({ x: ct[0] + (Math.random() - 0.5) * 0.2, y: ct[1], z: ct[2] + (Math.random() - 0.5) * 0.2, vx: 0.28 + (Math.random() - 0.5) * 0.2, vy: 0.9 + Math.random() * 0.45, vz: 0.22 + (Math.random() - 0.5) * 0.2, life: 4.2 + Math.random() * 1.6, size: 0.55, sizeEnd: 2.4, r: 0.82, g: 0.84, b: 0.86, a: 0.34, sprite: 3, add: false, drag: 0.12, fadeIn: 0.5, fadePow: 1.6, swirl: 0.3 });
      }
    }
  }
  if (World.cabin.lantern) {
    Game.ambientTick -= dt;
    if (Game.ambientTick <= 0) {
      Game.ambientTick = 0.35;
      FX.spawn({ x: SITE.x + 1.22 + (Math.random() - 0.5) * 0.3, y: SITE.floorY + 1.8, z: SITE.z + SITE.hd + 0.65 + (Math.random() - 0.5) * 0.3, vx: (Math.random() - 0.5) * 0.15, vy: 0.18, vz: (Math.random() - 0.5) * 0.15, life: 1.2, size: 0.08, r: 1.2, g: 0.85, b: 0.45, a: 0.65, sprite: 0, add: true, fadePow: 1.6, swirl: 0.3 });
    }
  }
}

function showEnding() {
  if (G.ended) return;
  G.ended = true; G.modal = 'ending'; G.state = 'ending'; G.endingPending = -1;
  clearInputs();
  document.body.classList.add('modal-open');
  const mins = Math.floor(G.playTime / 60), secs = Math.floor(G.playTime % 60);
  const statsEl = document.getElementById('endStats');
  statsEl.innerHTML =
    `<div class="stat"><b>${mins}:${String(secs).padStart(2, '0')}</b><span>in the wild</span></div>` +
    `<div class="stat"><b>${G.stats.trees}</b><span>trees felled</span></div>` +
    `<div class="stat"><b>${G.stats.hares}</b><span>hares trapped</span></div>` +
    `<div class="stat"><b>${G.stats.deaths}</b><span>hard knocks</span></div>`;
  document.getElementById('ending').classList.remove('hidden');
  AudioSys.complete();
}

function updateSimulation(dt, realDt) {
  G.time += dt;
  // UI timers always tick with real time
  updateFade(G.modal === null ? dt : realDt * (G.fade.dir !== 0 ? 1 : 0));
  updateHudLive(realDt);
  if (G.state === 'intro') {
    // living background for the title vista
    updateHares(dt * 0.5); updateDog(dt); updateBear(dt);
    updateAmbientFx(dt);
    return;
  }
  if (G.modal !== null) {
    // paused: keep particles drifting softly for a living backdrop
    FX.update(dt * 0.25, G.time);
    return;
  }
  if (G.state === 'ending' && G.modal === null) { G.state = 'playing'; }
  if (G.modal === null) {
    updateInput();
    updateDoor(dt);
    updatePlayer(dt);
    updateDog(dt);
    updateBear(dt);
    updateHares(dt);
    updateFallingTrees(dt);
    updatePickupRespawns(dt);
    updateVitals(dt);
    FX.update(dt, G.time);
    updateAmbientFx(dt);
    G.playTime += dt;
    if (G.endingPending > 0) {
      G.endingPending -= dt;
      if (G.endingPending <= 0) showEnding();
    }
  }
  Game.shake = Math.max(0, Game.shake - realDt * 2.6);
}

// ------------------------------- rendering ----------------------------------
function gatherCharacterCalls(time) {
  const calls = [];
  if (G.state !== 'intro') {
    const pc = getPlayerCalls(time);
    for (const c of pc) calls.push(c);
  }
  const dc = getDogCalls(time); for (const c of dc) calls.push(c);
  const bc = getBearCalls(time); for (const c of bc) calls.push(c);
  for (const h of G.hares) if (h.state !== 'removed') getHareCalls(h, time, calls);
  return calls;
}
function gatherFallingTrees() {
  const calls = [];
  for (const t of World.trees) {
    if (t.state === 'falling' && t.fallMesh) {
      const m = m4mul(m4translate(t.x, t.y, t.z), m4mul(m4rotY(t.fallTheta), m4rotX(t.fallTh)));
      calls.push({ mesh: t.fallMesh, matrix: m, cast: true });
    }
  }
  return calls;
}

function computeMainCamera() {
  let pos, look, fov;
  if (G.state === 'intro') {
    const t = G.time * 0.05;
    const cx = -8.4 + 2.8 * Math.sin(t + 0.3), cz = 33.5 + 2.2 * Math.sin(t * 0.7 + 0.9);
    const cy = Math.max(terrainH(cx, cz) + 3.0, 6.3 + 0.45 * Math.sin(t * 0.63));
    pos = [cx, cy, cz]; look = [1.2, 5.0, -9]; fov = 52;
  } else {
    const P = Player;
    const sh = Game.shake;
    const ox = sh * 0.22 * Math.sin(G.time * 67), oy = sh * 0.2 * Math.sin(G.time * 53 + 1.7), oz = sh * 0.22 * Math.cos(G.time * 59);
    pos = [P.camPos.x + ox, P.camPos.y + oy, P.camPos.z + oz];
    look = [P.camLook.x + ox * 0.5, P.camLook.y + oy * 0.5, P.camLook.z + oz * 0.5];
    fov = P.camFov;
  }
  const view = m4lookAt(pos, look, [0, 1, 0]);
  const aspect = R.W / Math.max(1, R.H);
  const proj = m4perspective(fov * PI / 180, aspect, 0.12, 780);
  const vp = m4mul(proj, view);
  return { pos, look, fov, view, proj, vp, invVP: m4invert(vp) };
}

function renderFrame() {
  const gl = R.gl;
  const cam = computeMainCamera();
  Game.cameraPos = cam.pos; Game.cameraLook = cam.look; Game.cameraFov = cam.fov;

  // ---- gather calls ----
  const dynChars = gatherCharacterCalls(G.time);
  const falling = gatherFallingTrees();
  const dynCalls = dynChars.concat(falling);
  const doorM = getDoorMatrix();
  const statics = [
    { mesh: World.meshes.terrain, matrix: IDENT },
    { mesh: World.meshes.staticMesh, matrix: IDENT, cut: true },
    { mesh: World.chopMesh, matrix: IDENT, cut: true },
    { mesh: World.cabinMesh, matrix: IDENT }
  ];
  // ---- static shadow map (cached until the world changes) ----
  if (World.staticShadowDirty || Game.staticShadowDirty) {
    renderShadowMap(R.shadow, Game.staticVP, statics);
    World.staticShadowDirty = false; Game.staticShadowDirty = false;
  }
  // ---- dynamic shadow map ----
  const center = (G.state === 'intro') ? [2, 4, 18] : [Player.pos.x, Player.pos.y + 1, Player.pos.z];
  Game.dynCenter[0] = damp(Game.dynCenter[0], center[0], 10, 1 / 60);
  Game.dynCenter[1] = damp(Game.dynCenter[1], center[1], 10, 1 / 60);
  Game.dynCenter[2] = damp(Game.dynCenter[2], center[2], 10, 1 / 60);
  Game.dynVP = computeDynamicShadowVP(Game.dynCenter);
  renderShadowMap(R.shadowDyn, Game.dynVP, dynCalls);

  // ---- main framebuffer ----
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, R.W, R.H);
  gl.clearColor(0.55, 0.7, 0.88, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // sky
  const sky = R.progs.sky;
  gl.useProgram(sky.p);
  gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.CULL_FACE);
  gl.uniformMatrix4fv(sky.u.uInvVP, false, cam.invVP);
  gl.uniform3f(sky.u.uCamPos, cam.pos[0], cam.pos[1], cam.pos[2]);
  gl.uniform3f(sky.u.uSunDir, SUN_DIR[0], SUN_DIR[1], SUN_DIR[2]);
  gl.uniform3f(sky.u.uSunCol, ENV.sunCol[0], ENV.sunCol[1], ENV.sunCol[2]);
  gl.uniform1f(sky.u.uTime, G.time);
  gl.bindVertexArray(R.emptyVAO);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindVertexArray(null);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);

  // main pass
  const mp = R.progs.main;
  gl.useProgram(mp.p);
  gl.uniformMatrix4fv(mp.u.uVP, false, cam.vp);
  gl.uniform3f(mp.u.uCamPos, cam.pos[0], cam.pos[1], cam.pos[2]);
  gl.uniform3f(mp.u.uSunDir, SUN_DIR[0], SUN_DIR[1], SUN_DIR[2]);
  gl.uniform3f(mp.u.uSunCol, ENV.sunCol[0], ENV.sunCol[1], ENV.sunCol[2]);
  gl.uniform3f(mp.u.uSkyCol, ENV.skyCol[0], ENV.skyCol[1], ENV.skyCol[2]);
  gl.uniform3f(mp.u.uGndCol, ENV.gndCol[0], ENV.gndCol[1], ENV.gndCol[2]);
  gl.uniform3f(mp.u.uFogCol, ENV.fogCol[0], ENV.fogCol[1], ENV.fogCol[2]);
  gl.uniform1f(mp.u.uFogDens, ENV.fogDens);
  gl.uniform1f(mp.u.uTime, G.time);
  gl.uniform1f(mp.u.uEmissiveBoost, 0.0);
  gl.uniform1f(mp.u.uShadowOn, 1.0);
  gl.uniform1f(mp.u.uShadowDynSize, R.shadowDynSize);
  gl.uniform1f(mp.u.uShadowSize, R.shadowSize);
  gl.uniformMatrix4fv(mp.u.uShadowMat, false, Game.staticVP);
  gl.uniformMatrix4fv(mp.u.uShadowDynMat, false, Game.dynVP);
  // see-through window: world geometry between the orbit camera and the hero dissolves around the hero
  let cutOn = 0, cutX = 0, cutY = 0, cutR = 1, cutPX = 0, cutPY = 0, cutPZ = 0;
  if (G.state !== 'intro') {
    cutPX = Player.pos.x; cutPY = Player.pos.y + 1.0; cutPZ = Player.pos.z;
    const vp = cam.vp;
    const cx = vp[0] * cutPX + vp[4] * cutPY + vp[8] * cutPZ + vp[12];
    const cy = vp[1] * cutPX + vp[5] * cutPY + vp[9] * cutPZ + vp[13];
    const cw = vp[3] * cutPX + vp[7] * cutPY + vp[11] * cutPZ + vp[15];
    if (cw > 0.2) {
      const nx = cx / cw, ny = cy / cw;
      if (nx > -1.25 && nx < 1.25 && ny > -1.25 && ny < 1.25) {
        const ed = Math.hypot(cutPX - cam.pos[0], cutPY - cam.pos[1], cutPZ - cam.pos[2]);
        const hPx = (1.9 * R.H) / (2 * Math.max(0.2, ed) * Math.tan(cam.fov * PI / 360));
        cutX = (nx * 0.5 + 0.5) * R.W; cutY = (ny * 0.5 + 0.5) * R.H;
        cutR = clamp(hPx * 0.54, R.H * 0.065, R.H * 0.21);
        cutOn = 1;
      }
    }
  }
  gl.uniform3f(mp.u.uCutPos, cutPX, cutPY, cutPZ);
  gl.uniform3f(mp.u.uCutInfo, cutX, cutY, cutR);
  gl.uniform1f(mp.u.uCutOn, cutOn);
  gl.uniform1f(mp.u.uStipple, 1.0);
  // point lights (hearth flicker + lantern)
  const lp = new Float32Array(16), lc = new Float32Array(12);
  let li = 0;
  if (World.cabin.hearth) {
    const fl = 0.86 + 0.14 * Math.sin(G.time * 11.3) * Math.sin(G.time * 6.7 + 1.1);
    lp[li * 4] = SITE.x - 1.5; lp[li * 4 + 1] = SITE.floorY + 0.8; lp[li * 4 + 2] = SITE.z - 0.5; lp[li * 4 + 3] = 9.2;
    lc[li * 3] = 1.05 * fl; lc[li * 3 + 1] = 0.56 * fl; lc[li * 3 + 2] = 0.24 * fl; li++;
  }
  if (World.cabin.lantern) {
    const fl = 0.92 + 0.08 * Math.sin(G.time * 7.1 + 0.7);
    lp[li * 4] = SITE.x + 1.22; lp[li * 4 + 1] = SITE.floorY + 1.82; lp[li * 4 + 2] = SITE.z + SITE.hd + 0.65; lp[li * 4 + 3] = 7.5;
    lc[li * 3] = 1.0 * fl; lc[li * 3 + 1] = 0.72 * fl; lc[li * 3 + 2] = 0.36 * fl; li++;
  }
  gl.uniform4fv(mp.u.uLPos, lp);
  gl.uniform3fv(mp.u.uLCol, lc);
  // textures
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.atlas); gl.uniform1i(mp.u.uAtlas, 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R.detail); gl.uniform1i(mp.u.uDetail, 1);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, R.shadow.tex); gl.uniform1i(mp.u.uShadow, 2);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, R.shadowDyn.tex); gl.uniform1i(mp.u.uShadowDyn, 3);
  // opaque draws
  const draws = statics.concat([
    { mesh: World.meshes.far, matrix: IDENT },
    { mesh: World.pickupsMesh, matrix: IDENT },
    { mesh: G.trapsMesh, matrix: IDENT }
  ]);
  drawMainCalls(gl, draws);
  if (World.cabin.door) drawMainCalls(gl, [{ mesh: World.doorMesh, matrix: doorM }]);
  drawMainCalls(gl, dynCalls);
  gl.bindVertexArray(null);

  // water pass
  const wp = R.progs.water;
  gl.useProgram(wp.p);
  gl.uniformMatrix4fv(wp.u.uVP, false, cam.vp);
  gl.uniform3f(wp.u.uCamPos, cam.pos[0], cam.pos[1], cam.pos[2]);
  gl.uniform3f(wp.u.uSunDir, SUN_DIR[0], SUN_DIR[1], SUN_DIR[2]);
  gl.uniform3f(wp.u.uSunCol, ENV.sunCol[0], ENV.sunCol[1], ENV.sunCol[2]);
  gl.uniform3f(wp.u.uDeepCol, 0.07, 0.2, 0.26);
  gl.uniform3f(wp.u.uShallowCol, 0.16, 0.37, 0.4);
  gl.uniform3f(wp.u.uFogCol, ENV.fogCol[0], ENV.fogCol[1], ENV.fogCol[2]);
  gl.uniform1f(wp.u.uTime, G.time);
  gl.uniform1f(wp.u.uFogDens, ENV.fogDens);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false); gl.disable(gl.CULL_FACE);
  gl.bindVertexArray(World.meshes.water.vao);
  gl.drawElements(gl.TRIANGLES, World.meshes.water.count, gl.UNSIGNED_INT, 0);
  gl.bindVertexArray(null);

  // particles
  const scale = 0.5 / Math.tan(cam.fov * 0.5 * PI / 180);
  FX.render(gl, cam.vp, R.H, scale * 0.9);

  // restore GL state
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.disable(gl.BLEND);
  gl.activeTexture(gl.TEXTURE0);
}

// ------------------------------- main loop ----------------------------------
function frameLoop(now) {
  Game.raf = requestAnimationFrame(frameLoop);
  if (!Game.lastTime) Game.lastTime = now;
  let realDt = (now - Game.lastTime) / 1000;
  Game.lastTime = now;
  if (!(realDt > 0)) realDt = 0.016;
  if (realDt > 0.1) realDt = 0.1;
  Game.fpsAcc += realDt; Game.fpsFrames++;
  if (Game.fpsAcc >= 0.5) { Game.fps = Game.fpsFrames / Game.fpsAcc; Game.fpsAcc = 0; Game.fpsFrames = 0; }
  const scale = (TouchUI.debug && G.debug.timeScale) ? G.debug.timeScale : 1;
  const dt = Math.min(0.05, realDt) * scale;
  updateSimulation(dt, realDt);
  renderFrame();
  Game.frame++;
}

function startLoop() {
  if (Game.running) return;
  Game.running = true;
  Game.lastTime = 0;
  Game.raf = requestAnimationFrame(frameLoop);
}
