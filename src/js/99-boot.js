// ---------------------------------------------------------------------------
// Boot, fatal-error reporting, and the window.__sw debug / test API
// ---------------------------------------------------------------------------
function showFatal(err) {
  const el = document.getElementById('fatal');
  if (!el) return;
  const msg = err && err.stack ? err.stack : String(err);
  el.textContent = msg;
  el.style.display = 'block';
}

function exposeDebugApi() {
  window.__sw = {
    G, World, Player, Game, R, FX, AudioSys, TouchUI, Input, SITE, SPAWN, POND, CAMP, SNOWLINE, Rigs, getPlayerCalls, getCabinBoxes, trapTrackHint, updateBear, resetBear,
    H: terrainH, snowAmountAt, terrainSlope, canSetTrapAt, pathDistance, groundY,
    start() { window.__startExperience(); },
    teleport(x, z, yaw) {
      Player.pos.x = x; Player.pos.z = z; Player.pos.y = groundY(x, z) + 0.02;
      Player.vel.x = Player.vel.y = Player.vel.z = 0; Player.grounded = true;
      if (yaw !== undefined) { Player.camYaw = yaw; Player.facing = yaw + PI; }
      Player.camPos.x = x; Player.camPos.y = Player.pos.y + 3.2; Player.camPos.z = z + 6.2;
      Player.camLook.x = x; Player.camLook.y = Player.pos.y + 1.45; Player.camLook.z = z;
      Game.dynCenter = [x, Player.pos.y + 1, z];
    },
    face(yaw) { Player.camYaw = yaw; Player.camPitch = -0.24; },
    give(key, n) { giveItem(key, n === undefined ? 1 : n); if (key === 'axe' && G.inv.axe > 0) buildPlayerRig(); refreshUI(); },
    setWear(flags) { Object.assign(G.wear, flags); buildPlayerRig(); refreshUI(); },
    wearAll() { for (const k in G.wear) G.wear[k] = true; buildPlayerRig(); refreshUI(); },
    craft(id) { return craftRecipe(id); },
    buildAddon(id) { return buildAddon(id); },
    interact() { doInteract(); },
    prompt() { return computeInteraction(); },
    openCraft(opts) { openModal('craft', opts || {}); },
    closeCraft() { closeModal(); },
    eat(kind) { return eatFood(kind || 'berries'); },
    forceCabin(state) {
      Object.assign(World.cabin, state);
      rebuildCabinMesh(); refreshUI();
    },
    refresh() { refreshUI(); },
    rebuildPickups() { rebuildPickupsMesh(); },
    rebuildChop() { rebuildChopMesh(); },
    skipIntro() { window.__startExperience(); },
    finishNow() { G.started = true; showEnding(); },
    timeScale(s) { TouchUI.debug = true; G.debug.timeScale = s; },
    freezeBear(on) { G.debug.noBear = !!on; },
    setInvincible(on) { G.debug.invincible = !!on; },
    snapshot() {
      return {
        state: G.state, modal: G.modal, started: G.started, ended: G.ended, dead: G.dead,
        health: G.health, warmth: G.warmth, coldZone: G.coldZone, inSnow: G.inSnow,
        inv: JSON.parse(JSON.stringify(G.inv)), wear: JSON.parse(JSON.stringify(G.wear)),
        carry: G.carry, cabin: JSON.parse(JSON.stringify(World.cabin)),
        pos: { x: Player.pos.x, y: Player.pos.y, z: Player.pos.z }, yaw: Player.camYaw, facing: Player.facing,
        prompt: Player.prompt ? { label: Player.prompt.label, sub: Player.prompt.sub || '', enabled: !!Player.prompt.enabled, kind: Player.prompt.kind } : null,
        dog: { found: G.dog.found, x: G.dog.x, z: G.dog.z, sitT: G.dog.sitT },
        bear: { x: G.bear.x, z: G.bear.z, state: G.bear.state },
        traps: G.traps.map(t => ({ id: t.id, x: t.x, z: t.z, state: t.state, hareId: t.hareId })),
        hares: G.hares.map(h => ({ id: h.id, warren: h.warren, state: h.state, x: h.x, z: h.z, trapId: h.trapId })),
        stats: JSON.parse(JSON.stringify(G.stats)),
        treesStanding: World.trees.filter(t => t.state === 'standing').length,
        fps: Game.fps, mode: TouchUI.mode, playTime: G.playTime,
        staticTreeCount: World.staticTreeCount
      };
    }
  };
}

function bootGame() {
  try {
    const q = new URLSearchParams(location.search);
    const mobile = detectTouch();
    TouchUI.mode = mobile ? 'touch' : 'desktop';
    document.body.classList.toggle('touch', mobile);
    const canvas = document.getElementById('scene');
    initRenderer(canvas, { mobile });
    initWorld({});
    initAnimals();
    initPlayer();
    buildRigs();
    setupUI();
    initGame();
    startLoop();
    exposeDebugApi();
    if (q.get('skipintro') === '1') window.__startExperience();
  } catch (err) {
    console.error(err);
    showFatal(err);
  }
}

window.addEventListener('error', (e) => {
  if (e && e.error) showFatal(e.error);
  else if (e && e.message) showFatal(e.message);
});
window.addEventListener('unhandledrejection', (e) => {
  if (e && e.reason) showFatal(e.reason);
});

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootGame);
else bootGame();
