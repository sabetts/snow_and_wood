// ---------------------------------------------------------------------------
// Procedural character & creature rigs (player, border collie, bear, hares)
// Every part is a small MeshBuilder mesh transformed per frame.
// ---------------------------------------------------------------------------
const Rigs = { ready: false, player: {}, dog: {}, bear: {}, hare: {}, carryLog: null, carryPole: null };
const C_SKIN = [1.06, 0.82, 0.67], C_SKIN_D = [0.93, 0.69, 0.55], C_HAIR = [0.42, 0.27, 0.17];
const C_FUR = [0.72, 0.56, 0.40], C_FUR_LIGHT = [1.04, 0.95, 0.82], C_FUR_DARK = [0.58, 0.44, 0.32], C_FUR_PANTS = [0.64, 0.5, 0.36];
const C_BLACK = [0.17, 0.17, 0.2], C_WHITE = [1.06, 1.02, 0.94], C_COLLAR = [1.12, 0.28, 0.22];
const C_BEAR = [0.56, 0.38, 0.25], C_BEAR_D = [0.44, 0.3, 0.21], C_BEAR_L = [0.8, 0.64, 0.48];

function buildPart(fn) { const mb = new MeshBuilder(); fn(mb); return uploadMesh(mb); }

function _limb(mb, len, r0, r1, tile, col, caps) {
  mb.lathe(0, -len, 0, [[r0, 0], [r0 * 1.06, len * 0.14], [r1 * 0.92, len * 0.56], [r1, len * 0.92], [r1 * 0.82, len]], 8, tile || TILE.FUR, col, { caps: caps !== false, capCol: col, uvScale: 0.9 });
}

function buildPlayerRig() {
  if (!Rigs.ready) return;
  const wear = G.wear;
  const P = Rigs.player;
  // free the previous outfit's GPU buffers before replacing them
  const old = new Set();
  for (const k of ['torso', 'head', 'armL', 'armR', 'armRNoAxe', 'legL', 'legR']) {
    if (P[k] && !old.has(P[k])) { old.add(P[k]); disposeMesh(P[k]); }
  }
  // ---- torso ----
  P.torso = buildPart(mb => {
    const baseCol = wear.shirt ? C_FUR : C_SKIN;
    if (wear.shirt) {
      mb.lathe(0, -0.08, 0, [[0.235, 0], [0.225, 0.1], [0.215, 0.3], [0.25, 0.48], [0.235, 0.58], [0.115, 0.64]], 10, TILE.FUR, C_FUR, { caps: true, capCol: C_FUR_DARK, uvScale: 1.1 });
      // shaggy hem + fur collar
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU;
        mb.sphere(Math.cos(a) * 0.225, 0.0, Math.sin(a) * 0.225, 0.085, 0.075, 0.085, 6, 4, TILE.FUR, tint(C_FUR, 0.9 + 0.12 * (i % 2)), { uvScale: 0.8 });
      }
      mb.lathe(0, 0.58, 0, [[0.215, 0], [0.245, 0.045], [0.2, 0.095], [0.12, 0.11]], 10, TILE.FUR, C_FUR_LIGHT, { uvScale: 0.9 });
      // belt + buckle
      mb.lathe(0, 0.02, 0, [[0.238, 0], [0.25, 0.025], [0.238, 0.07]], 10, TILE.BARK, [0.42, 0.3, 0.22], { uvScale: 0.7, caps: false });
      mb.box(0, 0.055, 0.245, 0.09, 0.075, 0.035, TILE.ORE, [0.9, 0.78, 0.48], { emit: 0.06, shade: false });
    } else {
      mb.lathe(0, -0.04, 0, [[0.205, 0], [0.185, 0.08], [0.17, 0.2], [0.19, 0.36], [0.22, 0.5], [0.205, 0.58], [0.1, 0.63]], 10, TILE.FUR, C_SKIN, { caps: true, capCol: C_SKIN_D, uvScale: 1.0 });
      // simple fur loin-wrap so the wanderer keeps a little dignity
      mb.lathe(0, -0.07, 0, [[0.222, 0], [0.23, 0.045], [0.212, 0.13], [0.198, 0.16]], 10, TILE.FUR, [0.62, 0.5, 0.36], { uvScale: 0.9, caps: true, capCol: [0.5, 0.4, 0.3] });
      // collarbone shading + navel hint
      mb.sphere(0, 0.45, 0.165, 0.16, 0.07, 0.05, 7, 4, TILE.FUR, tint(C_SKIN, 1.04), { uvScale: 0.8 });
      mb.sphere(0, 0.2, 0.172, 0.025, 0.02, 0.02, 5, 3, TILE.FUR, C_SKIN_D, { uvScale: 0.5 });
    }
  });
  // ---- head ----
  P.head = buildPart(mb => {
    mb.lathe(0, 0.0, 0, [[0.085, 0], [0.075, 0.08], [0.07, 0.11]], 8, TILE.FUR, tint(C_SKIN, 0.94), { uvScale: 0.7 });
    mb.sphere(0, 0.18, 0.025, 0.185, 0.205, 0.185, 10, 8, TILE.FUR, C_SKIN, { uvScale: 0.95 });
    // jaw / muzzle hint
    mb.sphere(0, 0.115, 0.15, 0.088, 0.07, 0.085, 7, 5, TILE.FUR, tint(C_SKIN, 1.02), { uvScale: 0.7 });
    mb.sphere(0, 0.15, 0.205, 0.03, 0.028, 0.028, 5, 4, TILE.FUR, C_SKIN_D, { uvScale: 0.5 });
    // eyes, brows
    for (const sx of [-1, 1]) {
      mb.sphere(sx * 0.068, 0.2, 0.19, 0.023, 0.028, 0.018, 5, 4, TILE.FLINT, [0.07, 0.06, 0.06], { uvScale: 0.4, emit: 0.02 });
      mb.box(sx * 0.07, 0.24, 0.19, 0.075, 0.022, 0.025, TILE.FUR, C_HAIR, { rotY: sx * 0.15, shade: false });
      mb.sphere(sx * 0.185, 0.17, 0.0, 0.035, 0.06, 0.045, 6, 4, TILE.FUR, C_SKIN_D, { uvScale: 0.6 });
      // rosy cheek tint
      mb.sphere(sx * 0.105, 0.13, 0.155, 0.045, 0.035, 0.03, 5, 3, TILE.FUR, [1.08, 0.66, 0.54], { uvScale: 0.5, flatCol: true });
    }
    if (wear.hat) {
      // trapper hat with ear flaps and fur trim
      mb.sphere(0, 0.265, 0.0, 0.225, 0.17, 0.225, 10, 7, TILE.FUR, C_FUR, { uvScale: 1.1 });
      mb.lathe(0, 0.255, 0, [[0.228, 0], [0.24, 0.04], [0.222, 0.085], [0.19, 0.1]], 10, TILE.FUR, C_FUR_LIGHT, { uvScale: 1.0 });
      mb.sphere(0, 0.44, 0.0, 0.07, 0.055, 0.07, 6, 4, TILE.FUR, C_FUR_LIGHT, { uvScale: 0.6 });
      for (const sx of [-1, 1]) {
        mb.box(sx * 0.215, 0.17, 0.0, 0.07, 0.23, 0.17, TILE.FUR, C_FUR, { rotZ: sx * 0.12, uvScale: 0.8 });
        mb.sphere(sx * 0.235, 0.065, 0.0, 0.06, 0.06, 0.085, 6, 4, TILE.FUR, C_FUR_LIGHT, { uvScale: 0.6 });
      }
    } else {
      // tousled hair
      mb.sphere(0, 0.29, -0.025, 0.198, 0.135, 0.2, 9, 6, TILE.FUR, C_HAIR, { uvScale: 1.0 });
      mb.sphere(-0.09, 0.33, 0.06, 0.1, 0.075, 0.1, 7, 5, TILE.FUR, tint(C_HAIR, 1.14), { uvScale: 0.9 });
      mb.sphere(0.075, 0.345, 0.03, 0.095, 0.07, 0.11, 7, 5, TILE.FUR, tint(C_HAIR, 1.08), { uvScale: 0.9 });
      mb.sphere(0.0, 0.24, -0.16, 0.18, 0.14, 0.1, 8, 5, TILE.FUR, tint(C_HAIR, 0.92), { uvScale: 1.0 });
    }
  });
  // ---- arms ----
  const buildArm = (side, withAxe) => buildPart(mb => {
    const sleeve = wear.shirt;
    _limb(mb, 0.52, 0.072, 0.092, TILE.FUR, sleeve ? C_FUR : C_SKIN);
    if (sleeve) {
      mb.lathe(0, -0.48, 0, [[0.105, 0], [0.115, 0.04], [0.1, 0.075]], 8, TILE.FUR, C_FUR_LIGHT, { uvScale: 0.8 });
    }
    // hand
    if (wear.gloves) {
      mb.sphere(side * 0.005, -0.585, 0.01, 0.088, 0.105, 0.092, 8, 6, TILE.FUR, C_FUR_DARK, { uvScale: 0.8 });
      mb.lathe(0, -0.575, 0, [[0.096, 0], [0.105, 0.03], [0.09, 0.075]], 8, TILE.FUR, C_FUR_LIGHT, { uvScale: 0.7 });
    } else {
      mb.sphere(0, -0.59, 0.01, 0.07, 0.082, 0.072, 7, 5, TILE.FUR, tint(C_SKIN, 0.97), { uvScale: 0.7 });
    }
    // stone axe held in right hand (the no-axe variant is swapped in while carrying)
    if (side > 0 && withAxe) {
      const wood = [0.72, 0.58, 0.42];
      beam3(mb, [0.0, -0.56, -0.3], [0.0, -0.62, 0.66], 0.065, 0.065, TILE.BARK, wood, { uvScale: 0.9 });
      // binding + flint head
      mb.box(0, -0.615, 0.58, 0.11, 0.11, 0.15, TILE.WOOD, [0.52, 0.4, 0.3], { uvScale: 0.6 });
      mb.box(0, -0.74, 0.62, 0.075, 0.32, 0.24, TILE.FLINT, [0.6, 0.64, 0.74], { rotZ: 0.04, uvScale: 0.9, emit: 0.03 });
      mb.box(0, -0.88, 0.64, 0.055, 0.14, 0.17, TILE.FLINT, [0.72, 0.76, 0.86], { uvScale: 0.8, emit: 0.04 });
    }
  });
  P.armL = buildArm(-1, false);
  P.armR = buildArm(1, true);
  P.armRNoAxe = buildArm(1, false);
  // ---- legs ----
  const buildLeg = () => buildPart(mb => {
    if (wear.pants) {
      _limb(mb, 0.66, 0.118, 0.15, TILE.FUR, C_FUR_PANTS);
      mb.lathe(0, -0.56, 0, [[0.155, 0], [0.17, 0.045], [0.15, 0.085]], 8, TILE.FUR, C_FUR_LIGHT, { uvScale: 0.8 });
    } else {
      _limb(mb, 0.84, 0.085, 0.125, TILE.FUR, C_SKIN);
      // knee hint
      mb.sphere(0, -0.4, 0.065, 0.07, 0.075, 0.05, 6, 4, TILE.FUR, tint(C_SKIN, 1.03), { uvScale: 0.6 });
    }
    if (wear.boots) {
      // fur boot with cuff, wrapped shaft, toe
      _limb(mb, 0.43, 0.13, 0.145, TILE.FUR, C_FUR_DARK, false);
      mb.lathe(0, -0.5, 0, [[0.15, 0], [0.175, 0.055], [0.165, 0.12], [0.148, 0.15]], 9, TILE.FUR, C_FUR_LIGHT, { uvScale: 0.9 });
      mb.sphere(0, -0.835, 0.075, 0.135, 0.09, 0.2, 8, 5, TILE.FUR, C_FUR_DARK, { uvScale: 0.9 });
      mb.box(0, -0.9, 0.065, 0.24, 0.05, 0.4, TILE.BARK, [0.3, 0.24, 0.2], { uvScale: 0.8 });
      mb.lathe(0, -0.56, 0, [[0.152, 0], [0.158, 0.03], [0.152, 0.055]], 8, TILE.BARK, [0.46, 0.35, 0.26], { uvScale: 0.6, caps: false });
    } else {
      // bare foot
      mb.sphere(0, -0.855, 0.07, 0.1, 0.065, 0.19, 8, 5, TILE.FUR, wear.pants ? C_FUR_LIGHT : tint(C_SKIN, 0.95), { uvScale: 0.8 });
    }
  });
  P.legL = buildLeg();
  P.legR = buildLeg();
}

function buildCarryMeshes() {
  Rigs.carryLog = buildPart(mb => {
    addRoundLog(mb, [0.3, 1.93, -1.15], [0.3, 1.74, 1.65], 0.28, TILE.BARK, [0.88, 0.74, 0.58], [1.08, 0.88, 0.62], 9);
    beam3(mb, [0.34, 1.9, -0.1], [0.62, 2.26, -0.35], 0.09, 0.09, TILE.BARK, [0.82, 0.68, 0.52], { uvScale: 0.9 });
    beam3(mb, [0.26, 1.8, 0.7], [0.55, 1.52, 0.9], 0.08, 0.08, TILE.BARK, [0.8, 0.66, 0.5], { uvScale: 0.9 });
  });
  Rigs.carryPole = buildPart(mb => {
    addRoundLog(mb, [0.27, 1.96, -1.5], [0.27, 1.76, 2.15], 0.115, TILE.FUR, [0.94, 0.8, 0.62], [1.04, 0.86, 0.62], 7);
    mb.blob(0.3, 2.05, 1.25, 0.28, 0.2, 0.24, 17, TILE.LEAF, [1.1, 1.12, 0.84], { jitter: 0.24, uvScale: 1.0 });
    mb.blob(0.18, 2.0, 1.62, 0.22, 0.16, 0.2, 23, TILE.LEAF, [1.0, 1.05, 0.8], { jitter: 0.24, uvScale: 1.0 });
  });
}

// ------------------------------- border collie ------------------------------
function buildDogRig() {
  const D = Rigs.dog;
  D.body = buildPart(mb => {
    // torso (origin = chest-height body centre), forward +Z. White bib and back sheen are painted on the
    // sphere grid instead of stacking near-tangent spheres, so no jagged see-through patches appear.
    mb.sphere(0, 0, -0.02, 0.185, 0.19, 0.37, 10, 7, TILE.FUR, C_BLACK, {
      uvScale: 1.1,
      colFn: (i, j) => {
        const phi = -PI / 2 + PI * (i + 0.5) / 7;
        // only the front column of faces goes white (a clean bib down the chest, no flank panel)
        if (j === 2 && Math.sin(phi) < 0.42) return C_WHITE;
        return C_BLACK;
      }
    });
    // white chest ruff: sits clearly in front of the black torso so its outline is clean
    mb.sphere(0, -0.06, 0.29, 0.148, 0.155, 0.12, 8, 6, TILE.FUR, C_WHITE, { uvScale: 1.0 });
    // red collar + brass tag
    mb.push(m4mul(m4translate(0, 0.055, 0.31), m4rotX(1.02)));
    mb.lathe(0, -0.035, 0, [[0.132, 0], [0.15, 0.022], [0.15, 0.055], [0.132, 0.078]], 10, TILE.FUR, C_COLLAR, { caps: false, uvScale: 0.7 });
    mb.pop();
    mb.sphere(0, -0.075, 0.375, 0.03, 0.035, 0.022, 6, 4, TILE.ORE, [1.1, 0.86, 0.38], { emit: 0.12, uvScale: 0.4 });
  });
  D.head = buildPart(mb => {
    // pivot at back of skull, mesh extends forward +Z. The white blaze is painted up the front of the
    // skull grid (no overlapping white sphere to z-fight/jag against the black head).
    mb.sphere(0, 0.045, 0.065, 0.16, 0.155, 0.165, 9, 7, TILE.FUR, C_BLACK, {
      uvScale: 1.0,
      colFn: (i, j) => {
        const phi = -PI / 2 + PI * (i + 0.5) / 7, th = TAU * (j + 0.5) / 9;
        const dy = Math.sin(phi), dz = Math.cos(phi) * Math.sin(th), dx = Math.cos(phi) * Math.cos(th);
        if (dz > 0.3 && Math.abs(dx) < 0.45 && dy > -0.5) return C_WHITE; // forehead blaze
        return C_BLACK;
      }
    });
    // muzzle + cheeks (sit clearly proud of the skull)
    mb.sphere(0, 0.0, 0.24, 0.085, 0.075, 0.12, 8, 5, TILE.FUR, C_WHITE, { uvScale: 0.8 });
    mb.sphere(-0.058, -0.005, 0.21, 0.056, 0.056, 0.075, 6, 4, TILE.FUR, C_WHITE, { uvScale: 0.7 });
    mb.sphere(0.058, -0.005, 0.21, 0.056, 0.056, 0.075, 6, 4, TILE.FUR, C_WHITE, { uvScale: 0.7 });
    // nose
    mb.sphere(0, 0.03, 0.345, 0.052, 0.045, 0.04, 7, 5, TILE.FLINT, [0.09, 0.08, 0.08], { uvScale: 0.5 });
    // eyes with tiny catchlights
    for (const sx of [-1, 1]) {
      mb.sphere(sx * 0.076, 0.095, 0.192, 0.026, 0.03, 0.025, 6, 4, TILE.FLINT, [0.06, 0.045, 0.04], { uvScale: 0.4 });
      mb.sphere(sx * 0.07, 0.106, 0.213, 0.009, 0.009, 0.008, 4, 3, TILE.FUR, [1.2, 1.2, 1.2], { uvScale: 0.3, emit: 0.15, flatCol: true });
    }
    // tongue (small pink hint)
    mb.box(0, -0.055, 0.27, 0.055, 0.035, 0.1, TILE.FUR, [1.05, 0.48, 0.5], { rotX: 0.2, uvScale: 0.4, shade: false });
  });
  const earBuild = (sx) => buildPart(mb => {
    // semi-erect ear: wide base tapering up, tipped forward
    mb.cone(0, 0, 0, 0.078, 0.19, 5, TILE.FUR, C_BLACK, { uvScale: 0.7 });
    mb.cone(sx * 0.012, 0.02, 0.028, 0.042, 0.12, 5, TILE.FUR, [0.8, 0.5, 0.45], { uvScale: 0.5 });
  });
  D.earL = earBuild(-1); D.earR = earBuild(1);
  D.tail = buildPart(mb => {
    // one tapered brush (black, white tip) rooted deep in the rump: smooth surface, no visible segments
    mb.push(m4mul(m4translate(0, 0, 0.04), m4rotX(-PI / 2)));
    mb.lathe(0, 0, 0, [[0.05, 0], [0.068, 0.05], [0.073, 0.12], [0.068, 0.19], [0.056, 0.26], [0.04, 0.33], [0.024, 0.38], [0.008, 0.41]], 8, TILE.FUR, C_BLACK, {
      caps: true, capCol: C_BLACK, uvScale: 0.8,
      colFn: (i) => i >= 4 ? C_WHITE : C_BLACK
    });
    mb.pop();
  });
  const buildDogLeg = () => buildPart(mb => {
    // one continuous leg: black upper, white sock continuing from its end, paw attached at the bottom
    _limb(mb, 0.2, 0.052, 0.064, TILE.FUR, C_BLACK);
    mb.push(m4translate(0, -0.195, 0));
    _limb(mb, 0.16, 0.056, 0.055, TILE.FUR, C_WHITE);
    mb.pop();
    mb.sphere(0, -0.335, 0.028, 0.066, 0.058, 0.086, 7, 4, TILE.FUR, C_WHITE, { uvScale: 0.7 });
  });
  D.leg = buildDogLeg();
}

// ------------------------------- bear ---------------------------------------
function buildBearRig() {
  const B = Rigs.bear;
  B.body = buildPart(mb => {
    mb.sphere(0, 0.02, 0, 0.52, 0.55, 0.82, 11, 8, TILE.FUR, C_BEAR, { uvScale: 1.5 });
    // shoulder hump, neck ruff, belly and rump overlap the torso deeply so they read as one mass
    mb.sphere(0, 0.2, 0.3, 0.46, 0.46, 0.52, 10, 7, TILE.FUR, tint(C_BEAR, 0.95), { uvScale: 1.4 });
    mb.sphere(0, 0.1, 0.56, 0.43, 0.42, 0.42, 9, 6, TILE.FUR, C_BEAR_D, { uvScale: 1.4 });
    mb.sphere(0, -0.14, 0.12, 0.46, 0.36, 0.62, 9, 6, TILE.FUR, C_BEAR_D, { uvScale: 1.4 });
    mb.sphere(0, 0.06, -0.56, 0.43, 0.45, 0.44, 10, 7, TILE.FUR, C_BEAR, { uvScale: 1.3 });
    // tail nub tucked on the rump
    mb.sphere(0, 0.08, -0.97, 0.1, 0.115, 0.11, 6, 4, TILE.FUR, C_BEAR_D, { uvScale: 0.8 });
  });
  B.head = buildPart(mb => {
    // pivot at neck/back of head, forward +Z
    mb.sphere(0, 0.03, 0.08, 0.34, 0.32, 0.35, 10, 7, TILE.FUR, C_BEAR, { uvScale: 1.3 });
    mb.sphere(0, -0.08, 0.34, 0.22, 0.19, 0.23, 9, 6, TILE.FUR, C_BEAR_L, { uvScale: 1.1 });
    mb.sphere(0, 0.06, 0.25, 0.2, 0.14, 0.2, 8, 5, TILE.FUR, C_BEAR, { uvScale: 1.1 });
    mb.sphere(0, -0.02, 0.545, 0.1, 0.08, 0.07, 8, 5, TILE.FLINT, [0.1, 0.08, 0.08], { uvScale: 0.6 });
    for (const sx of [-1, 1]) {
      mb.sphere(sx * 0.155, 0.11, 0.34, 0.034, 0.038, 0.03, 6, 4, TILE.FLINT, [0.07, 0.055, 0.05], { uvScale: 0.4 });
      mb.sphere(sx * 0.3, 0.3, 0.02, 0.115, 0.13, 0.09, 7, 5, TILE.FUR, C_BEAR_D, { uvScale: 0.8 });
      mb.sphere(sx * 0.27, 0.265, 0.075, 0.07, 0.075, 0.045, 6, 4, TILE.FUR, C_BEAR_L, { uvScale: 0.6 });
      mb.box(sx * 0.13, 0.17, 0.275, 0.13, 0.035, 0.05, TILE.FUR, C_BEAR_D, { rotY: -sx * 0.25, rotZ: sx * 0.2, shade: false });
    }
    // mouth line
    mb.box(0, -0.155, 0.42, 0.16, 0.035, 0.1, TILE.FUR, C_BEAR_D, { uvScale: 0.5, shade: false });
  });
  B.leg = buildPart(mb => {
    // one continuous leg (hip -> ankle) with a shaggy cuff and a paw that pushes up into it:
    // no seam or hole between limb and paw from any angle
    mb.lathe(0, -0.74, 0, [[0.18, 0], [0.195, 0.06], [0.185, 0.14], [0.2, 0.24], [0.235, 0.36], [0.265, 0.5], [0.27, 0.6], [0.25, 0.68], [0.22, 0.74]], 9, TILE.FUR, C_BEAR, { caps: true, capCol: C_BEAR_D, uvScale: 1.1 });
    mb.lathe(0, -0.76, 0, [[0.2, 0], [0.228, 0.045], [0.212, 0.1], [0.19, 0.155]], 9, TILE.FUR, C_BEAR_D, { caps: false, uvScale: 0.9 });
    mb.sphere(0, -0.79, 0.075, 0.235, 0.13, 0.31, 9, 6, TILE.FUR, C_BEAR_D, { uvScale: 1.1 });
    // claws: short ivory cones angled down-forward out of the paw front
    for (let i = -1; i <= 1; i++) {
      mb.push(m4mul(m4translate(i * 0.11, -0.775, 0.29), m4rotX(2.45)));
      mb.cone(0, 0, 0, 0.04, 0.15, 5, TILE.FUR, [0.92, 0.86, 0.72], { uvScale: 0.5 });
      mb.pop();
    }
  });
}

// ------------------------------- hare ---------------------------------------
function buildHareRig() {
  const H = Rigs.hare;
  H.body = buildPart(mb => {
    mb.sphere(0, 0.19, -0.02, 0.155, 0.17, 0.25, 9, 6, TILE.FUR, [0.84, 0.72, 0.56], { uvScale: 0.9 });
    mb.sphere(0, 0.145, 0.055, 0.125, 0.13, 0.17, 8, 5, TILE.FUR, [1.12, 1.04, 0.9], { uvScale: 0.8 });
    // haunch + tail
    mb.sphere(0, 0.2, -0.16, 0.17, 0.17, 0.17, 8, 5, TILE.FUR, [0.76, 0.65, 0.5], { uvScale: 0.8 });
    mb.sphere(0, 0.25, -0.29, 0.07, 0.07, 0.07, 6, 4, TILE.FUR, [1.22, 1.16, 1.02], { uvScale: 0.6 });
    // feet
    mb.sphere(-0.08, 0.1, -0.15, 0.055, 0.07, 0.14, 6, 4, TILE.FUR, [0.78, 0.67, 0.52], { uvScale: 0.7 });
    mb.sphere(0.08, 0.1, -0.15, 0.055, 0.07, 0.14, 6, 4, TILE.FUR, [0.78, 0.67, 0.52], { uvScale: 0.7 });
    mb.sphere(-0.075, 0.075, 0.14, 0.045, 0.05, 0.06, 5, 4, TILE.FUR, [1.05, 0.98, 0.86], { uvScale: 0.6 });
    mb.sphere(0.075, 0.075, 0.14, 0.045, 0.05, 0.06, 5, 4, TILE.FUR, [1.05, 0.98, 0.86], { uvScale: 0.6 });
  });
  H.head = buildPart(mb => {
    // origin at neck, forward +Z
    mb.sphere(0, 0.03, 0.05, 0.115, 0.12, 0.135, 8, 6, TILE.FUR, [0.84, 0.72, 0.56], { uvScale: 0.8 });
    mb.sphere(0, -0.015, 0.17, 0.07, 0.065, 0.09, 7, 5, TILE.FUR, [1.12, 1.04, 0.9], { uvScale: 0.6 });
    mb.sphere(0, 0.01, 0.255, 0.03, 0.026, 0.026, 5, 4, TILE.FLINT, [0.65, 0.42, 0.4], { uvScale: 0.4 });
    for (const sx of [-1, 1]) {
      mb.sphere(sx * 0.07, 0.065, 0.135, 0.02, 0.024, 0.02, 5, 4, TILE.FLINT, [0.07, 0.055, 0.05], { uvScale: 0.3 });
      // long ears rising from the crown
      mb.push(m4mul(m4translate(sx * 0.06, 0.12, -0.01), m4mul(m4rotZ(sx * -0.16), m4rotX(-0.28))));
      mb.sphere(0, 0.16, 0.0, 0.045, 0.19, 0.03, 7, 5, TILE.FUR, [0.78, 0.67, 0.52], { uvScale: 0.7 });
      mb.sphere(0, 0.165, 0.018, 0.024, 0.135, 0.018, 6, 4, TILE.FUR, [1.12, 0.78, 0.76], { uvScale: 0.5 });
      mb.pop();
    }
  });
}

function buildRigs() {
  Rigs.ready = true;
  buildDogRig();
  buildBearRig();
  buildHareRig();
  buildCarryMeshes();
  buildPlayerRig();
}

// ------------------------------- transforms --------------------------------
function getPlayerCalls(time) {
  const P = Rigs.player, pl = Player, pos = pl.pos, out = [];
  if (!P.torso) return out;
  // when the orbit camera is squeezed right up against the hero, dissolve the model with a dithered fade
  // instead of snapping it out of view
  let modelFade = 1;
  if (G.state !== 'intro' && !G.modal) {
    const cd = Math.hypot(pl.camPos.x - pos.x, pl.camPos.y - (pos.y + 1.35), pl.camPos.z - pos.z);
    modelFade = smoothstep(0.95, 2.05, cd);
    if (modelFade <= 0.02) return out;
  }
  const amp = pl.grounded ? clamp(pl.speed / 4.6, 0, 1.3) : 0;
  const ph = pl.walkPhase;
  const bob = (pl.grounded ? Math.abs(Math.sin(ph)) * 0.045 * amp : 0);
  const lean = 0.045 * amp + (pl.speed > 5.2 ? 0.07 : 0) + (pl.grounded ? 0 : 0.08) + pl.landT * 0.16;
  const base = m4mul(m4translate(pos.x, pos.y + bob - pl.landT * 0.1, pos.z), m4rotY(pl.facing));
  const torsoM = m4mul(base, m4mul(m4translate(0, 0.9, 0), m4mul(m4rotX(lean), m4rotZ(Math.sin(ph) * 0.035 * amp))));
  // legs
  let legL = Math.sin(ph) * 0.66 * amp, legR = -legL;
  if (!pl.grounded) { legL = -0.3; legR = 0.28; }
  if (pl.vel.y > 1) { legL = -0.45; legR = 0.2; }
  // arms
  let armLx = -Math.sin(ph) * 0.6 * amp, armRx = Math.sin(ph) * 0.6 * amp;
  let armLz = -0.1, armRz = 0.1;
  const act = pl.actionT > 0 ? 1 - pl.actionT / pl.actionDur : -1;
  if (G.carry) {
    armLx = -2.15; armRx = -2.05; armLz = -0.34; armRz = 0.3;
  } else if (act >= 0) {
    // swing right arm overhead down
    const s = Math.sin(clamp(act, 0, 1) * PI);
    const down = smoothstep(0.35, 0.62, act);
    armRx = -2.3 + down * 2.55;
    armRz = 0.22;
    armLx = -0.25; armLz = -0.25;
  } else if (!pl.grounded) {
    armLx = -0.45; armRx = -0.45; armLz = -0.65; armRz = 0.65;
  }
  out.push({ mesh: P.legL, matrix: m4mul(base, m4mul(m4translate(-0.15, 0.9 - pl.landT * 0.07, 0), m4rotX(legL))), cast: true });
  out.push({ mesh: P.legR, matrix: m4mul(base, m4mul(m4translate(0.15, 0.9 - pl.landT * 0.07, 0), m4rotX(legR))), cast: true });
  out.push({ mesh: P.torso, matrix: torsoM, cast: true });
  out.push({ mesh: P.head, matrix: m4mul(base, m4mul(m4translate(0, 1.47, 0.025), m4mul(m4rotX(lean * 0.4 + Math.sin(time * 1.3) * 0.015), m4rotY(pl.headYaw || 0)))), cast: true });
  out.push({ mesh: P.armL, matrix: m4mul(torsoM, m4mul(m4translate(-0.31, 0.5, 0), m4mul(m4rotZ(armLz), m4rotX(armLx)))), cast: true });
  const armRMesh = (G.carry || G.inv.axe <= 0) ? P.armRNoAxe : P.armR;
  out.push({ mesh: armRMesh, matrix: m4mul(torsoM, m4mul(m4translate(0.31, 0.5, 0), m4mul(m4rotZ(armRz), m4rotX(armRx)))), cast: true });
  if (G.carry === 'log') out.push({ mesh: Rigs.carryLog, matrix: base, cast: true, dynamic: true });
  else if (G.carry === 'pole') out.push({ mesh: Rigs.carryPole, matrix: base, cast: true, dynamic: true });
  if (modelFade < 1) for (const c of out) { c.fade = modelFade; c.cast = false; }
  return out;
}

function getDogCalls(time, snap) {
  const D = Rigs.dog, d = G.dog, out = [];
  if (!D.body) return out;
  const sit = d.sitT, ally = d.found ? 1 : 0;
  const amp = clamp(d.speed / 2.2, 0, 1.25);
  const ph = d.phase;
  const bob = Math.abs(Math.sin(ph)) * 0.035 * amp + (d.hopT > 0 ? Math.sin((1 - d.hopT / 0.4) * PI) * 0.14 : 0);
  const drop = sit * 0.085;
  const pitch = -sit * 0.40 + Math.sin(ph) * 0.03 * amp + (d.hopT > 0 ? -0.2 * Math.sin((1 - d.hopT / 0.4) * PI) : 0);
  const root = m4mul(m4translate(d.x, d.y + bob, d.z), m4rotY(d.facing));
  const bodyM = m4mul(root, m4mul(m4translate(0, 0.43 - drop, 0), m4mul(m4rotX(pitch), m4rotZ(Math.sin(time * 1.4 + 1) * 0.02 + (1 - sit) * 0))));
  out.push({ mesh: D.body, matrix: bodyM, cast: true });
  // head: look toward player when idle/close, otherwise forward
  let lookYaw = 0, lookPitch = 0.06 + Math.sin(time * 1.1) * 0.03;
  if (d.found && typeof Player !== 'undefined') {
    const dx = Player.pos.x - d.x, dz = Player.pos.z - d.z, dist = Math.hypot(dx, dz);
    if (dist < 9) {
      const rel = wrapAngle(Math.atan2(dx, dz) - d.facing);
      lookYaw = clamp(rel, -0.7, 0.7) * (1 - amp * 0.65);
      lookPitch += clamp((Player.pos.y + 1.4 - d.y - 0.75) * 0.12, -0.3, 0.3) * (1 - amp * 0.5);
    }
  }
  if (d.barkT > 0) lookPitch -= 0.18 * Math.sin(clamp(1 - d.barkT / 0.35, 0, 1) * PI);
  const headM = m4mul(bodyM, m4mul(m4translate(0, 0.13, 0.35), m4mul(m4rotX(lookPitch + sit * 0.1), m4rotY(lookYaw))));
  out.push({ mesh: D.head, matrix: headM, cast: true });
  // ears — perk up when alert, fold slightly when running/sitting
  const alert = Math.max(d.alertT > 0 ? 1 : 0, d.barkT > 0 ? 1 : 0);
  const earF = 0.18 + amp * 0.3 + sit * 0.18 - alert * 0.28 + Math.sin(ph * 2) * 0.05 * amp;
  const earSplay = 0.12 + alert * 0.08 - sit * 0.08;
  out.push({ mesh: D.earL, matrix: m4mul(headM, m4mul(m4translate(-0.095, 0.16, 0.01), m4mul(m4rotZ(-earSplay), m4rotX(earF)))) });
  out.push({ mesh: D.earR, matrix: m4mul(headM, m4mul(m4translate(0.095, 0.16, 0.01), m4mul(m4rotZ(earSplay), m4rotX(earF)))) });
  // tail
  const wagSpd = d.alertT > 0 ? 14 : (sit > 0.5 ? 9 : 7);
  const wagAmp = d.alertT > 0 ? 0.15 : (sit > 0.5 ? 0.65 : 0.4) * (0.6 + 0.4 * (d.happy || 0));
  const tailM = m4mul(bodyM, m4mul(m4translate(0, 0.06, -0.28), m4mul(m4rotX(sit > 0.5 ? 0.32 : 0.1 + amp * 0.34 + (d.alertT > 0 ? -0.35 : 0)), m4rotY(Math.sin(time * wagSpd) * wagAmp))));
  out.push({ mesh: D.tail, matrix: tailM, cast: true });
  // legs
  const sw = Math.sin(ph) * 0.72 * amp;
  const legDefs = [
    [-0.115, 0.24, sw, 1], [0.115, 0.24, -sw, 1],
    [-0.12, -0.24, -sw * (1 - sit), 0], [0.12, -0.24, sw * (1 - sit), 0]
  ];
  for (let i = 0; i < 4; i++) {
    const L = legDefs[i];
    const isFront = i < 2;
    let ang = L[2];
    if (sit > 0.01) ang = lerp(ang, isFront ? 0.12 : -1.08, sit);
    if (d.hopT > 0) ang += Math.sin((1 - d.hopT / 0.35) * PI) * 0.25;
    const mM = m4mul(bodyM, m4mul(m4translate(L[0], -0.07, L[1]), m4rotX(ang)));
    out.push({ mesh: D.leg, matrix: mM, cast: true });
  }
  return out;
}

function getBearCalls(time) {
  const B = Rigs.bear, b = G.bear, out = [];
  if (!B.body) return out;
  const amp = clamp(b.speed / 1.7, 0, 1.7);
  const ph = b.phase;
  const bob = Math.abs(Math.sin(ph)) * 0.05 * Math.min(amp, 1.4);
  const lunge = b.lungeT > 0 ? Math.sin((1 - b.lungeT / 0.5) * PI) : 0;
  const root = m4mul(m4translate(b.x, b.y + bob, b.z), m4rotY(b.facing));
  const bodyM = m4mul(root, m4mul(m4translate(0, 1.08 + lunge * 0.12, 0), m4mul(m4rotX(-lunge * 0.24 + Math.sin(ph * 2) * 0.025 * amp), m4rotZ(Math.sin(ph) * 0.055 * Math.min(amp, 1.2)))));
  out.push({ mesh: B.body, matrix: bodyM, cast: true });
  const headM = m4mul(bodyM, m4mul(m4translate(0, 0.28, 0.68), m4mul(m4rotX(0.04 + Math.sin(ph * 2 + 0.6) * 0.05 * amp - lunge * 0.12 + (b.roarT > 0 ? -0.22 : 0)), m4rotY(Math.sin(time * 0.7 + 2) * 0.08 * (1 - clamp(amp, 0, 1)) + b.headYaw))));
  out.push({ mesh: B.head, matrix: headM, cast: true });
  const sw = Math.sin(ph) * 0.5 * Math.min(amp, 1.5);
  // legs pivot from root so paws stay near ground; front paws lift during a swipe
  const legDefs = [
    [-0.34, 0.52, sw, 1, 1], [0.34, 0.52, -sw, 1, 1],
    [-0.36, -0.5, -sw, 0, 0], [0.36, -0.5, sw, 0, 0]
  ];
  for (let i = 0; i < 4; i++) {
    const L = legDefs[i];
    let ang = L[2];
    if (L[4]) ang += -1.25 * lunge * (i === 0 ? 0.75 : 0.35);
    const attach = L[4] ? m4mul(bodyM, m4translate(L[0], -0.2, L[1])) : m4mul(root, m4translate(L[0], 0.94, L[1]));
    const mM = m4mul(attach, m4rotX(ang));
    out.push({ mesh: B.leg, matrix: mM, cast: true });
  }
  return out;
}

function getHareCalls(h, time, out) {
  const H = Rigs.hare;
  if (!H.body) return;
  const moving = h.hop > 0;
  const hp = moving ? Math.abs(Math.sin(h.phase)) * 0.15 * h.hop : 0;
  const pitch = moving ? -Math.sin(h.phase * 2) * 0.12 * h.hop : 0;
  const root = m4mul(m4translate(h.x, h.y + hp, h.z), m4mul(m4rotY(h.facing), m4rotX(pitch)));
  const tintMul = [1, 1, 1];
  out.push({ mesh: H.body, matrix: root, cast: true, tint: h.tint || null });
  let headPitch = 0, headYaw = 0;
  if (h.state === 'trapped') {
    headPitch = 0.25 + Math.sin(time * 16 + h.seed) * 0.02;
    headYaw = Math.sin(time * 3 + h.seed) * 0.12;
  } else if (moving) {
    headPitch = 0.08 + Math.sin(h.phase * 2 + 0.5) * 0.06;
  } else {
    headPitch = -0.35 + Math.sin(time * 2.6 + h.seed) * 0.07;
    headYaw = Math.sin(time * 0.8 + h.seed * 2.1) * 0.25;
  }
  const headM = m4mul(root, m4mul(m4translate(0, 0.23, 0.14), m4mul(m4rotX(headPitch), m4rotY(headYaw))));
  out.push({ mesh: H.head, matrix: headM, cast: true, tint: h.tint || null });
}
