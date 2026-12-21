// ---------------------------------------------------------------------------
// HUD, icons, craft modal, intro/ending overlays, desktop + touch input
// ---------------------------------------------------------------------------
const ICONS = {
  stick: '<path d="M4.5 19.5L18.5 5.5" stroke="#b98552" stroke-width="2.6" stroke-linecap="round"/><path d="M13.5 10.5l4-.4M9 15l-2.2 2.8" stroke="#b98552" stroke-width="1.8" stroke-linecap="round"/>',
  stone: '<path d="M4 16.2l2.6-7.4 6.9-2.6 6.5 4.4-1.8 7-8.6 1.4z" fill="#9aa2a8"/><path d="M6.6 8.8l6.9-2.6 2 4.8-6.5 2.4z" fill="#c2c8cc" opacity=".75"/><path d="M9 13.4l8.5 4.6" stroke="#6e777e" stroke-width="1.2" fill="none"/>',
  sharp: '<path d="M5 19l4.5-13L18 9.5 15.5 19z" fill="#3f4a5c"/><path d="M9.5 6L8 19h7.5z" fill="#77869c" opacity=".8"/><path d="M9.5 6L18 9.5l-5 3z" fill="#a9bdd6" opacity=".65"/>',
  pelts: '<path d="M6 5.5c2.6-2 9.4-2 12 0 1 2.2.2 4.6-1.2 6.1 1.6 2.2 1.4 5.3-.8 6.9-2.4 1.4-6 1.4-8.4 0-2.2-1.6-2.4-4.7-.8-6.9C5.4 10.1 4.6 7.7 6 5.5z" fill="#d8b58a"/><path d="M9 9.5c2-1 4-1 6 0" stroke="#8f6a48" stroke-width="1.4" fill="none" stroke-linecap="round"/><circle cx="9.5" cy="14" r="1.2" fill="#8f6a48" opacity=".6"/><circle cx="14.5" cy="14.5" r="1.1" fill="#8f6a48" opacity=".6"/>',
  meat: '<path d="M5.5 14.5c0-4 3.5-7.5 7.6-7.5 3.3 0 5.9 2.3 5.9 5.2 0 4-3.6 7.3-7.8 7.3-3.3 0-5.7-2-5.7-5z" fill="#c8564a"/><path d="M14.5 4.2c2.6-.8 4.6.9 4.4 2.9-.2 1.7-2 2.5-3.4 1.5-1.2-.8-1.5-3-1-4.4z" fill="#efe2c8"/><path d="M8.3 13.4c1.5-2.3 4.2-4 7-4.4" stroke="#e79a8e" stroke-width="1.3" fill="none" stroke-linecap="round"/>',
  cooked: '<path d="M5 15c0-3.8 3.2-7 7.2-7 3.1 0 5.5 2.1 5.5 4.9 0 3.8-3.3 6.9-7.3 6.9C7.2 19.8 5 18 5 15z" fill="#9a5a32"/><path d="M8 13.5c1.5-2.2 4-3.8 6.6-4.1" stroke="#d99a62" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M9.5 3.8c-1 1.3-1 2.2 0 3.4M13 3.2c-1 1.3-1 2.2 0 3.4" stroke="#d8c8ae" stroke-width="1.3" fill="none" stroke-linecap="round"/>',
  berries: '<path d="M12 8c.6-2.6 2.6-4.2 4.8-4.2-.3 2.4-2 4.1-4.8 4.2z" fill="#5f8b4b"/><circle cx="8.4" cy="12.2" r="2.7" fill="#c83b46"/><circle cx="13.2" cy="10.6" r="2.7" fill="#d94a54"/><circle cx="15.2" cy="15" r="2.7" fill="#b7303c"/><circle cx="10.2" cy="16" r="2.6" fill="#cc3d49"/><circle cx="7.8" cy="11.5" r=".7" fill="#f4a3a8"/><circle cx="14.6" cy="14.3" r=".7" fill="#f4a3a8"/>',
  iron: '<path d="M4 16.5l3.2-7.8 6.4-3.1 5.2 3.6 1.2 7.1-6.3 3.2z" fill="#6e7078"/><path d="M9.3 9.6l1.8 4.4-3.6 1.2zM14 12.8l3.4-2.6-1 4.5zM12 16.4l2.5 1.2-2 1.2z" fill="#c16a3c"/>',
  quartz: '<path d="M6.5 19.5l1.6-9.5 3-4.2 2.4 4 2.7-2.4 1.6 6.4 1.2 5.7z" fill="#8fc3e6"/><path d="M8.1 10l3 3.6 3-3.8 2.4 4 1.7-2.8 1 8.5H8.3z" fill="#c6e8fb"/><path d="M11.1 5.8l3 3.8-3 4z" fill="#e9f7ff" opacity=".8"/>',
  trap: '<path d="M4 20C4.5 11 8.5 6.5 13 7.2c3.8.6 4.2 5.2 1.2 7.3" stroke="#b48150" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="12.6" cy="17.5" rx="5.2" ry="2.6" fill="none" stroke="#d8b98b" stroke-width="1.8"/><path d="M4 20l3-3.6" stroke="#b48150" stroke-width="1.8" stroke-linecap="round"/>',
  axe: '<path d="M5 20L16 7.5" stroke="#a77548" stroke-width="2.5" stroke-linecap="round"/><path d="M12.5 4.5c3 .2 5.8 1.6 7.5 4-1.4 2.7-3.7 4.6-6.8 5.3l-2.3-2.4 2.6-2z" fill="#8b97a8"/><path d="M15.5 6.2c1.6.4 3 1.2 4 2.3-1 1.7-2.4 3-4.2 3.7z" fill="#c1ccd9"/>',
  log: '<rect x="3" y="8.5" width="18" height="7.5" rx="3.7" fill="#8e6543"/><ellipse cx="18.5" cy="12.25" rx="2.6" ry="3.7" fill="#d8b184"/><ellipse cx="18.5" cy="12.25" rx="1.3" ry="2" fill="none" stroke="#a67d53" stroke-width=".9"/><path d="M6 10.5h7M6 13.5h6" stroke="#6f4d31" stroke-width="1" stroke-linecap="round"/>',
  pole: '<path d="M5.5 20.5L17 4.5" stroke="#b48a5d" stroke-width="2" stroke-linecap="round"/><path d="M13 10c2.4-2.2 4.8-2.6 6.8-1.4-1.2 2.3-3.6 3-6.8 1.4zM10 14.8c-2.4-1.8-4.8-2-6.8-.8 1.3 2.2 3.7 2.7 6.8.8z" fill="#6f9c54"/><path d="M5.5 20.5l1.6-2.2" stroke="#7e5a38" stroke-width="2.4" stroke-linecap="round"/>',
  boots: '<path d="M6.5 4.5h5.2v7.2l4.8 2.2c1.9.9 2.6 2.2 2.3 4.3l-.2 1.3H6.5z" fill="#8c6647"/><rect x="5.6" y="4" width="7" height="2.7" rx="1.2" fill="#ead7b8"/><path d="M6.5 19.5h12" stroke="#3f2f22" stroke-width="1.5"/>',
  pants: '<path d="M6 4h12l1.6 16h-4.8L12 11l-2.8 9H4.4z" fill="#7d5c41"/><path d="M6 4h12v2.4H6z" fill="#e3ceac"/>',
  shirt: '<path d="M8.5 4L4 7l2.4 4.2L8 10v10h8V10l1.6 1.2L20 7l-4.5-3c-.9 1.3-2.1 2-3.5 2s-2.6-.7-3.5-2z" fill="#8c6647"/><path d="M8.5 4c.9 1.3 2.1 2 3.5 2s2.6-.7 3.5-2" stroke="#ead7b8" stroke-width="2" fill="none" stroke-linecap="round"/>',
  hat: '<path d="M5 13.5c0-4.5 3-8 7-8s7 3.5 7 8v5.8h-3.2v-5.2H8.2v5.2H5z" fill="#8c6647"/><path d="M5.2 12.2c4.3-1.9 9.3-1.9 13.6 0" stroke="#ead7b8" stroke-width="2.3" fill="none" stroke-linecap="round"/><circle cx="12" cy="4.4" r="1.8" fill="#ead7b8"/>',
  gloves: '<path d="M4 11.5c0-1.7 1-3.1 2.4-3.4V5.4c0-.9.6-1.5 1.4-1.5s1.4.6 1.4 1.5v2.2h.7V3.8c0-.9.6-1.5 1.4-1.5s1.4.6 1.4 1.5v3.8h.7V4.7c0-.9.6-1.5 1.4-1.5s1.4.6 1.4 1.5v3.9c1.2.5 1.8 1.7 1.8 3.5 0 4.5-2.1 8.2-5.5 8.2S4 17.1 4 12.6z" fill="#8c6647"/><path d="M6.4 12.2c3 1 6.2 1 9.4 0" stroke="#ead7b8" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  hearth: '<path d="M3.5 20.5V10L12 3.5 20.5 10v10.5z" fill="#8e8b84"/><path d="M8 20.5v-6.8c0-2.4 1.8-4.2 4-4.2s4 1.8 4 4.2v6.8z" fill="#2b2420"/><path d="M12 12.2c1.6 1.8 2.6 3 2.6 4.4 0 1.4-1.1 2.5-2.6 2.5s-2.6-1.1-2.6-2.5c0-1.5 1.1-2.7 2.6-4.4z" fill="#f2913d"/><path d="M12 15.2c.7.8 1.1 1.3 1.1 2 0 .6-.5 1.1-1.1 1.1s-1.1-.5-1.1-1.1c0-.7.4-1.2 1.1-2z" fill="#ffe089"/>',
  bed: '<path d="M3 18.5V8.2h2.2v6h13.6v-2.4c0-1.5-1-2.5-2.6-2.5h-5.7V7.1h6.1c3 0 4.8 1.8 4.8 4.8v6.6h-2.2v-2H5.2v2z" fill="#7d5c41"/><path d="M8 11.9h6.4c1.3 0 2.2.8 2.4 2.1H8z" fill="#ead7b8"/><path d="M12.2 14v2.2h7.4V14z" fill="#9a6b48"/>',
  door: '<path d="M5.5 20.5V5.2C5.5 4 6.4 3 7.6 3h8.8c1.2 0 2.1 1 2.1 2.2v15.3z" fill="#8c6647"/><path d="M8 6h8M8 10h8M8 14h8M12 6v8M8 18h8" stroke="#664830" stroke-width="1.1"/><circle cx="16.6" cy="13" r="1.1" fill="#e2c487"/><path d="M3.5 20.5h17" stroke="#664830" stroke-width="1.6" stroke-linecap="round"/>',
  windows: '<rect x="4" y="4" width="16" height="16" rx="1.6" fill="#8c6647"/><rect x="6.3" y="6.3" width="11.4" height="11.4" fill="#ffd47a"/><path d="M12 6.3v11.4M6.3 12h11.4" stroke="#8c6647" stroke-width="1.7"/><path d="M7.6 7.8h3.4L7.6 11z" fill="#fff0c2" opacity=".8"/>',
  lantern: '<path d="M12 2v3.2M8.2 5.2h7.6" stroke="#5e5a55" stroke-width="1.5" stroke-linecap="round"/><path d="M8 8.2h8l1.4 2H6.6z" fill="#5e5a55"/><rect x="7.6" y="10.2" width="8.8" height="8.4" rx="1.8" fill="#ffd47a"/><path d="M12 11.4c1.4 1.5 2 2.5 2 3.6 0 1.2-.9 2-2 2s-2-.8-2-2c0-1.1.6-2.1 2-3.6z" fill="#f2913d"/><path d="M6.8 18.6h10.4v1.8H6.8z" fill="#5e5a55"/>',
  dog: '<path d="M5 8.5L3.8 3.6l4.8 2.2c2.2-.8 4.6-.8 6.8 0l4.8-2.2L19 8.5c.9 1.5 1.2 3.3.8 5.3-.8 4.5-3.9 7.2-7.8 7.2s-7-2.7-7.8-7.2c-.4-2-.1-3.8.8-5.3z" fill="#23262b"/><path d="M12 6.2c1.3 0 2.2 1 2.2 2.4 0 1.6-1 2.9-2.2 4.1-1.2-1.2-2.2-2.5-2.2-4.1 0-1.4.9-2.4 2.2-2.4z" fill="#f6f0e4"/><path d="M8.4 15.2c1 2.2 2.3 3.5 3.6 4.2 1.3-.7 2.6-2 3.6-4.2-1.1.9-2.3 1.4-3.6 1.4s-2.5-.5-3.6-1.4z" fill="#f6f0e4"/><circle cx="9.3" cy="12.2" r="1.05" fill="#f6f0e4"/><circle cx="14.7" cy="12.2" r="1.05" fill="#f6f0e4"/><circle cx="9.3" cy="12.2" r=".55" fill="#1a1b1e"/><circle cx="14.7" cy="12.2" r=".55" fill="#1a1b1e"/><path d="M10.8 15.4c.8.6 1.6.6 2.4 0" stroke="#f6f0e4" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
  bag: '<path d="M6 8.5h12l1.6 11H4.4z" fill="#c69662"/><path d="M8.5 8.5V7c0-2 1.5-3.6 3.5-3.6S15.5 5 15.5 7v1.5" stroke="#9a7148" stroke-width="2" fill="none" stroke-linecap="round"/><rect x="9" y="11.5" width="6" height="4.6" rx="1.2" fill="#f0dfbf"/>',
  fork: '<path d="M7 3v8M5 3v5c0 1.4.9 2.3 2 2.3S9 9.4 9 8V3M7 10.3V21M16.5 21V3c-2.2 2-2.8 5-2.8 8.5h2.8" stroke="#f0e6d2" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15 9c1.3 1.5 1.3 4.5 0 6M17.6 6.5c2.7 2.9 2.7 8.1 0 11" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  soundOff: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round"/>',
  heart: '<path d="M12 20.5C6.4 16.6 3 13.4 3 9.4 3 6.6 5.1 4.7 7.6 4.7c1.7 0 3.3.9 4.4 2.5 1.1-1.6 2.7-2.5 4.4-2.5C18.9 4.7 21 6.6 21 9.4c0 4-3.4 7.2-9 11.1z" fill="#e0574b"/>',
  snow: '<g stroke="#bfe2f7" stroke-width="1.7" stroke-linecap="round" fill="none"><path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17"/><path d="M9.5 4.2L12 6l2.5-1.8M9.5 19.8L12 18l2.5 1.8"/></g>'
};
const ICON_ALIASES = { sticks: 'stick', stones: 'stone', ironstone: 'iron', traps: 'trap', rawmeat: 'meat', logs: 'log', poles: 'pole' };
function iconHTML(name, extraClass) {
  const key = ICONS[name] ? name : (ICON_ALIASES[name] && ICONS[ICON_ALIASES[name]] ? ICON_ALIASES[name] : 'leaf');
  const body = ICONS[key] || '<path d="M5 19c1-8 5-13 14-14-1 9-6 13-14 14z" fill="#7fa65e"/>';
  return `<svg class="ico ico-${key}${extraClass ? ' ' + extraClass : ''}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
}

const TouchUI = {
  mode: 'desktop', joyId: null, lookId: null, lookLastX: 0, lookLastY: 0,
  joyX: 0, joyY: 0, joyLen: 0, keys: {}, runLatch: false, fwdTapAt: 0, debug: false, debugTimer: 0, started: false, forced: false,
  locked: false, lockUsed: false, lockSkip: false,
  promptSig: '', lastChipSig: ''
};

// Desktop pointer lock: click the world to capture the mouse, move to look, Esc releases.
function releasePointerLook() {
  if (document.pointerLockElement) {
    try { document.exitPointerLock(); } catch (e) { }
  }
}

function detectTouch() {
  const q = new URLSearchParams(location.search);
  TouchUI.forced = (q.get('touch') === '1' || q.get('touch') === '0');
  if (q.get('touch') === '1') return true;
  if (q.get('touch') === '0') return false;
  try {
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return true;
  } catch (e) { }
  return ('ontouchstart' in window) && (navigator.maxTouchPoints || 0) > 0 && (!window.matchMedia || !window.matchMedia('(pointer: fine)').matches);
}

function renderIntroControls() {
  const el = document.getElementById('introControls');
  if (!el) return;
  if (TouchUI.mode === 'touch') {
    el.innerHTML = '<span><b>stick</b>move</span><span><b>drag</b>look</span><span><b>buttons</b>use, jump, craft</span>';
    const sub = document.getElementById('introSub');
    if (sub) sub.textContent = 'You have nothing but your hands. The woods have everything else.';
  } else {
    el.innerHTML = '<span><b>W A S D</b>move</span><span><b>double-tap W</b>run</span><span><b>Space</b>jump</span><span><b>click + move</b>look</span><span><b>Esc</b>release mouse</span><span><b>E</b>use</span><span><b>C</b>craft</span><span><b>F</b>eat</span><span><b>M</b>sound</span>';
  }
}

function setInputMode(mode) {
  if (TouchUI.mode === mode) return;
  TouchUI.mode = mode;
  document.body.classList.toggle('touch', mode === 'touch');
  if (mode === 'touch') releasePointerLook();
  if (mode !== 'touch') {
    TouchUI.joyId = null; TouchUI.joyX = 0; TouchUI.joyY = 0; TouchUI.joyLen = 0;
    const knob = document.getElementById('joyKnob'); if (knob) knob.style.transform = '';
  }
  TouchUI.lookId = null; Input.dragging = false;
  TouchUI.runLatch = false; TouchUI.fwdTapAt = 0;
  TouchUI.lastChipSig = null; TouchUI.promptSig = '';
  renderIntroControls();
  if (R.gl) resizeRenderer(mode === 'touch');
  if (G.started) {
    // never rebuild an open craft sheet mid-click/tap: only the HUD chips change now, the rest refreshes on close
    if (G.modal === 'craft') renderChips(); else refreshUI();
  }
}

function setupUI() {
  TouchUI.mode = detectTouch() ? 'touch' : 'desktop';
  document.body.classList.toggle('touch', TouchUI.mode === 'touch');
  renderIntroControls();

  const canvas = R.canvas;
  const intro = document.getElementById('intro');
  const startBtn = document.getElementById('startBtn');
  const modalEl = document.getElementById('modal');
  const endingEl = document.getElementById('ending');
  const endBtn = document.getElementById('endBtn');
  const btnCraft = document.getElementById('btnCraft');
  const btnEat = document.getElementById('btnEat');
  const btnMute = document.getElementById('btnMute');
  btnCraft.innerHTML = iconHTML('bag');
  btnMute.innerHTML = iconHTML('sound');
  btnEat.innerHTML = iconHTML('fork') + '<span class="badge hidden" id="eatBadge"></span>';
  btnCraft.title = 'Craft (C)'; btnEat.title = 'Eat (F)'; btnMute.title = 'Sound (M)';

  const startExperience = () => {
    if (G.state !== 'intro') return;
    G.state = 'playing'; G.started = true; G.time = 0; G.modal = null;
    intro.classList.add('hidden');
    document.body.classList.remove('intro-mode');
    document.getElementById('hud').classList.remove('hidden');
    AudioSys.start();
    G.dog.barkTimer = 0.75; // line the opening bark up with the hint toast
    Player.camYaw = 0; Player.camPitch = -0.24; Player.camPos.x = Player.pos.x; Player.camPos.z = Player.pos.z + 6.4;
    refreshUI();
    if (TouchUI.mode === 'desktop') canvas.focus && canvas.focus();
    window.setTimeout(() => { toast('The woods are quiet. Somewhere, a dog barks.', 'leaf'); }, 700);
    window.setTimeout(() => {
      if (G.state === 'playing' && !G.modal && TouchUI.mode === 'desktop' && !TouchUI.forced && !TouchUI.locked && !TouchUI.lockUsed && document.hasFocus()) {
        pushToast({ text: 'Click the world to capture the mouse · Esc frees it', t: 3.4, life: 3.4, small: true });
      }
    }, 2100);
  };
  window.__startExperience = startExperience;
  startBtn.addEventListener('click', (e) => { e.stopPropagation(); startExperience(); });
  intro.addEventListener('click', () => startExperience());
  endBtn.addEventListener('click', () => {
    endingEl.classList.add('hidden');
    G.modal = null; G.ended = true; G.state = 'playing';
    document.body.classList.remove('modal-open');
    refreshUI();
  });

  const toggleMute = () => {
    const m = AudioSys.toggleMute();
    btnMute.innerHTML = iconHTML(m ? 'soundOff' : 'sound');
  };
  btnMute.addEventListener('click', (e) => { e.stopPropagation(); e.currentTarget.blur(); toggleMute(); });
  btnEat.addEventListener('click', (e) => { e.stopPropagation(); e.currentTarget.blur(); if (G.state === 'playing' && !G.modal) eatBestFood(); });
  btnCraft.addEventListener('click', (e) => { e.stopPropagation(); e.currentTarget.blur(); if (G.state === 'playing' && !G.modal) openModal('craft'); });
  document.getElementById('modalClose').addEventListener('click', () => closeModal());
  modalEl.addEventListener('click', (e) => {
    if (e.target === modalEl) { closeModal(); return; }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.getAttribute('data-act'), id = btn.getAttribute('data-id');
    let changed = false;
    if (act === 'craft') changed = craftRecipe(id);
    else if (act === 'build') changed = buildAddon(id);
    else if (act === 'eat') changed = eatFood(id);
    if (changed) AudioSys.click();
  });
  // Prompt button (desktop click / touch tap)
  document.getElementById('promptBtn').addEventListener('click', (e) => { e.stopPropagation(); e.currentTarget.blur(); doInteract(); });
  document.getElementById('btnAct').addEventListener('click', (e) => { e.stopPropagation(); e.currentTarget.blur(); if (TouchUI.mode === 'touch') doInteract(); });

  // ------------------------------ keyboard ---------------------------------
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (!TouchUI.forced && e.pointerType !== 'touch' && TouchUI.mode !== 'desktop' && e.isTrusted) setInputMode('desktop');
    if (G.state === 'intro') {
      if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); startExperience(); }
      return;
    }
    if (e.code === 'Backquote' && TouchUI.debug) { e.preventDefault(); document.getElementById('debug').classList.toggle('hidden'); return; }
    if (G.modal === 'ending') {
      if (e.code === 'Enter' || e.code === 'Escape') { e.preventDefault(); endingEl.classList.add('hidden'); G.modal = null; G.ended = true; G.state = 'playing'; document.body.classList.remove('modal-open'); }
      return;
    }
    if (G.modal === 'craft') {
      if (e.code === 'Escape' || (e.code === 'KeyC' && !e.repeat)) { e.preventDefault(); closeModal(); return; }
      if (e.code === 'Tab') {
        const focusables = [...modalEl.querySelectorAll('button:not(:disabled)')].filter(b => b.offsetParent !== null);
        if (!focusables.length) { e.preventDefault(); return; }
        const idx = focusables.indexOf(document.activeElement);
        if (e.shiftKey) {
          if (idx <= 0) { e.preventDefault(); focusables[focusables.length - 1].focus(); }
        } else if (idx === -1 || idx === focusables.length - 1) {
          e.preventDefault(); focusables[0].focus();
        }
      }
      return;
    }
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) { TouchUI.keys[e.code] = true; return; }
    TouchUI.keys[e.code] = true;
    if (e.code === 'Space') { Input.jumpPressed = true; AudioSys.resume(); }
    else if (e.code === 'KeyW' || e.code === 'ArrowUp') {
      // double-tap forward to run: the second fresh press inside the window latches sprint while forward is held
      const now = performance.now();
      if (now - TouchUI.fwdTapAt <= 320) { TouchUI.runLatch = true; TouchUI.fwdTapAt = 0; }
      else TouchUI.fwdTapAt = now;
    }
    else if (e.code === 'KeyE') { doInteract(); }
    else if (e.code === 'KeyC' || e.code === 'Tab') { e.preventDefault(); openModal('craft'); }
    else if (e.code === 'KeyF') { if (G.state === 'playing') eatBestFood(); }
    else if (e.code === 'KeyM') { toggleMute(); }
    if (TouchUI.debug) handleDebugKey(e);
  });
  window.addEventListener('keyup', (e) => { TouchUI.keys[e.code] = false; });
  window.addEventListener('blur', () => {
    TouchUI.keys = {}; TouchUI.joyX = 0; TouchUI.joyZ = 0; TouchUI.joyLen = 0; TouchUI.runLatch = false; TouchUI.fwdTapAt = 0;
    Input.dragging = false; Input.moveX = 0; Input.moveZ = 0;
    canvas.classList.remove('dragging');
    releasePointerLook();
  });

  // ------------------------------ mouse look / wheel ------------------------
  let lastMouse = { x: 0, y: 0, id: null };
  const syncPointerLook = () => {
    const locked = document.pointerLockElement === canvas && TouchUI.mode === 'desktop' && !TouchUI.forced;
    if (locked === TouchUI.locked) return;
    const wasLocked = TouchUI.locked;
    TouchUI.locked = locked;
    canvas.classList.toggle('locked', locked);
    document.body.classList.toggle('pointer-locked', locked);
    if (locked) {
      TouchUI.lockUsed = true;
      if (lastMouse.id !== null && canvas.hasPointerCapture && canvas.hasPointerCapture(lastMouse.id)) {
        try { canvas.releasePointerCapture(lastMouse.id); } catch (err) { }
      }
      lastMouse.id = null;
      Input.dragging = false; canvas.classList.remove('dragging');
      TouchUI.lockSkip = true; // discard the cursor-jump sample browsers emit on lock
    } else {
      TouchUI.lockSkip = false;
      // Esc released the mouse mid-game: offer a quiet reminder, but never nag when a sheet took focus
      if (wasLocked && G.state === 'playing' && !G.modal && TouchUI.mode === 'desktop' && !TouchUI.forced && document.hasFocus()) {
        pushToast({ text: 'Mouse released · click the world to look again', t: 2.8, life: 2.8, small: true });
      }
    }
  };
  document.addEventListener('pointerlockchange', syncPointerLook);
  document.addEventListener('pointerlockerror', () => { TouchUI.lockSkip = false; });
  document.addEventListener('mousemove', (e) => {
    if (!TouchUI.locked || TouchUI.mode !== 'desktop' || document.pointerLockElement !== canvas) return;
    if (TouchUI.lockSkip) { TouchUI.lockSkip = false; return; }
    if (typeof e.movementX === 'number' && typeof e.movementY === 'number') {
      Input.lookDX += e.movementX; Input.lookDY += e.movementY;
    }
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (G.state !== 'playing' || G.modal) return;
    if (e.pointerType === 'touch') {
      setInputMode('touch');
      if (TouchUI.lookId !== null) return;
      TouchUI.lookId = e.pointerId; TouchUI.lookLastX = e.clientX; TouchUI.lookLastY = e.clientY;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { }
    } else {
      if (e.button !== 0 || TouchUI.forced) return;
      setInputMode('desktop');
      if (TouchUI.locked) return;
      // Start the drag fallback first; a successful pointer lock cancels it in syncPointerLook.
      Input.dragging = true; lastMouse.x = e.clientX; lastMouse.y = e.clientY; lastMouse.id = e.pointerId;
      canvas.classList.add('dragging');
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { }
      if (canvas.requestPointerLock) {
        try {
          const p = canvas.requestPointerLock();
          if (p && typeof p.catch === 'function') p.catch(() => { });
        } catch (err) { }
      }
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') {
      if (TouchUI.lookId !== e.pointerId) return;
      const dx = e.clientX - TouchUI.lookLastX, dy = e.clientY - TouchUI.lookLastY;
      TouchUI.lookLastX = e.clientX; TouchUI.lookLastY = e.clientY;
      Input.lookDX += dx * 1.3; Input.lookDY += dy * 1.3;
    } else if (!TouchUI.locked && Input.dragging) {
      const dx = e.clientX - lastMouse.x, dy = e.clientY - lastMouse.y;
      lastMouse.x = e.clientX; lastMouse.y = e.clientY;
      Input.lookDX += dx; Input.lookDY += dy;
    }
  });
  const endCanvasPointer = (e) => {
    if (e.pointerType === 'touch') { if (TouchUI.lookId === e.pointerId) TouchUI.lookId = null; }
    else if (Input.dragging) { Input.dragging = false; lastMouse.id = null; canvas.classList.remove('dragging'); }
    else if (e.pointerType !== 'touch' && lastMouse.id === e.pointerId) lastMouse.id = null;
  };
  canvas.addEventListener('pointerup', endCanvasPointer);
  canvas.addEventListener('pointercancel', endCanvasPointer);
  canvas.addEventListener('lostpointercapture', endCanvasPointer);
  canvas.addEventListener('wheel', (e) => {
    if (G.state !== 'playing' || G.modal) return;
    e.preventDefault(); Input.wheel += e.deltaY;
  }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('pointerdown', (e) => { if (TouchUI.forced) return; if (e.pointerType === 'mouse' && TouchUI.mode !== 'desktop') setInputMode('desktop'); if (e.pointerType === 'touch' && TouchUI.mode !== 'touch') setInputMode('touch'); }, true);

  // ------------------------------ touch joystick ----------------------------
  const joy = document.getElementById('joy'), knob = document.getElementById('joyKnob');
  const setJoyFrom = (e) => {
    const rect = joy.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const max = rect.width * 0.3;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    TouchUI.joyX = dx / max; TouchUI.joyZ = -dy / max; TouchUI.joyLen = Math.min(1, len / max);
  };
  const resetJoy = () => {
    TouchUI.joyId = null; TouchUI.joyX = 0; TouchUI.joyZ = 0; TouchUI.joyLen = 0;
    knob.style.transform = 'translate(0px, 0px)';
  };
  joy.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    setInputMode('touch');
    if (TouchUI.joyId !== null) return;
    TouchUI.joyId = e.pointerId;
    try { joy.setPointerCapture(e.pointerId); } catch (err) { }
    setJoyFrom(e);
  });
  joy.addEventListener('pointermove', (e) => {
    if (TouchUI.joyId !== e.pointerId) return;
    e.preventDefault(); setJoyFrom(e);
  });
  const joyEnd = (e) => { if (TouchUI.joyId === e.pointerId) resetJoy(); };
  joy.addEventListener('pointerup', joyEnd);
  joy.addEventListener('pointercancel', joyEnd);
  joy.addEventListener('lostpointercapture', joyEnd);
  const btnJump = document.getElementById('btnJump');
  btnJump.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    setInputMode('touch'); Input.jumpPressed = true;
  });

  // debug query flag
  const q = new URLSearchParams(location.search);
  if (q.get('debug') === '1') { TouchUI.debug = true; document.getElementById('debug').classList.remove('hidden'); }
}

function updateInput() {
  const K = TouchUI.keys;
  let kx = 0, kz = 0;
  if (K.KeyW || K.ArrowUp) kz += 1;
  if (K.KeyS || K.ArrowDown) kz -= 1;
  if (K.KeyD || K.ArrowRight) kx += 1;
  if (K.KeyA || K.ArrowLeft) kx -= 1;
  let mx = kx + (TouchUI.mode === 'touch' ? TouchUI.joyX : 0);
  let mz = kz + (TouchUI.mode === 'touch' ? TouchUI.joyZ : 0);
  Input.moveX = clamp(mx, -1, 1); Input.moveZ = clamp(mz, -1, 1);
  // run: double-tapped forward key latches while forward is still held (Shift kept as a silent fallback);
  // touch keeps its analog rim-push sprint
  const fwdHeld = !!(K.KeyW || K.ArrowUp) && !(K.KeyS || K.ArrowDown);
  if (!fwdHeld) TouchUI.runLatch = false;
  Input.sprint = !!(K.ShiftLeft || K.ShiftRight || (fwdHeld && TouchUI.runLatch) || (TouchUI.mode === 'touch' && TouchUI.joyLen > 0.86));
}
function clearInputs() {
  TouchUI.keys = {};
  TouchUI.runLatch = false; TouchUI.fwdTapAt = 0;
  Input.moveX = 0; Input.moveZ = 0; Input.sprint = false; Input.lookDX = 0; Input.lookDY = 0; Input.jumpPressed = false; Input.dragging = false;
  TouchUI.joyId = null; TouchUI.joyX = 0; TouchUI.joyZ = 0; TouchUI.joyLen = 0; TouchUI.lookId = null;
  releasePointerLook(); // sheets via C/Tab and the ending hand the cursor back (callers set G.modal first)
  const c = R && R.canvas; if (c) c.classList.remove('dragging');
  const knob = document.getElementById('joyKnob'); if (knob) knob.style.transform = 'translate(0px, 0px)';
}

// ------------------------------- modal control ------------------------------
function openModal(kind, opts) {
  if (G.state !== 'playing' && G.state !== 'ending') return;
  if (kind !== 'craft') return;
  G.modal = 'craft';
  document.body.classList.add('modal-open');
  clearInputs();
  const el = document.getElementById('modal');
  el.classList.remove('hidden');
  const o = opts || {};
  renderCraftModal(o);
  // when opened from the cabin site, put keyboard focus on the first buildable fitting, not a hidden top-row item
  let first = null;
  if (o.cabin) first = el.querySelector('[data-act="build"]:not(:disabled)');
  if (!first) first = el.querySelector('#craftScroll [data-act]:not(:disabled)');
  if (!first) first = el.querySelector('#modalClose');
  if (first) first.focus({ preventScroll: true });
}
function closeModal() {
  if (G.modal !== 'craft') return;
  G.modal = null;
  document.getElementById('modal').classList.add('hidden');
  document.body.classList.remove('modal-open');
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  AudioSys.click();
  refreshUI(); // pick up any input-mode switch that happened while the sheet was open
}

function costChipsHTML(cost) {
  let h = '';
  for (const k in cost) {
    const have = G.inv[k] || 0, need = cost[k];
    const ok = have >= need;
    h += `<span class="cost-chip${ok ? '' : ' miss'}">${iconHTML(k)}${ok ? need : have + '/' + need}</span>`;
  }
  return h;
}

function renderCraftModal(opts) {
  opts = opts || {};
  const sc = document.getElementById('craftScroll');
  const nearCabin = distToSite(Player.pos.x, Player.pos.z) <= 10.5;
  let h = '';
  // full satchel summary (also exposes every count that the compact touch HUD caps behind "+N")
  const sat = INV_ORDER.filter(k => (G.inv[k] || 0) > 0).map(k => `<span class="sat-chip">${iconHTML(k)}${G.inv[k]}</span>`).join('');
  h += `<div class="satchel-row"><span class="sat-label">Carrying</span>${sat || '<span class="sat-empty">nothing yet</span>'}</div>`;
  // provisions
  h += `<div class="sec-head"><h3>Provisions</h3><span class="sec-note">${Math.round(G.health)} / 100 vitality</span></div><div class="recipe-grid provisions">`;
  const provs = [['berries', 'Berries', '+18 vitality'], ['meat', 'Raw Meat', '+10 · cook it at a hearth'], ['cooked', 'Cooked Meat', '+55 · warms you through']];
  for (const p of provs) {
    const n = G.inv[p[0]], can = canEatFood(p[0]);
    h += `<div class="recipe"><div class="r-ico">${iconHTML(p[0])}</div><div class="r-main"><div class="r-name">${p[1]} <span style="font-weight:600;color:#82694f">× ${n}</span></div><div class="r-blurb">${p[2]}</div></div><button class="r-btn" data-act="eat" data-id="${p[0]}" ${can ? '' : 'disabled'}>${!can && n > 0 ? 'Full' : 'Eat'}</button></div>`;
  }
  h += '</div>';
  // furs
  h += `<div class="sec-head"><h3>Furs</h3><span class="sec-note">${countMissingWear() === 0 ? 'dressed for any weather' : countMissingWear() + ' of 5 pieces missing'}</span></div><div class="recipe-grid">`;
  for (const w of WEAR_RECIPES) {
    const built = G.wear[w.id], can = !built && canAfford(w.cost);
    h += `<div class="recipe${built ? ' built' : ''}"><div class="r-ico">${iconHTML(w.id)}</div><div class="r-main"><div class="r-name">${w.name}</div>${built ? '' : `<div class="r-cost">${costChipsHTML(w.cost)}</div>`}</div><button class="r-btn${built ? ' done' : ''}" data-act="craft" data-id="${w.id}" ${built || !can ? 'disabled' : ''}>${built ? 'Worn' : 'Craft'}</button></div>`;
  }
  h += '</div>';
  // tools
  h += `<div class="sec-head"><h3>Tools</h3><span class="sec-note">made by hand</span></div><div class="recipe-grid">`;
  for (const r of TOOL_RECIPES) {
    const built = r.once && G.inv[r.id] > 0;
    const can = !built && canAfford(r.cost);
    const blurb = r.id === 'axe' ? 'Flaked stone bound to a stout branch' : 'A spring snare for small game';
    h += `<div class="recipe${built ? ' built' : ''}"><div class="r-ico">${iconHTML(r.id)}</div><div class="r-main"><div class="r-name">${r.name}${r.repeat && G.inv.traps > 0 ? ` <span style="font-weight:600;color:#82694f">× ${G.inv.traps}</span>` : ''}</div><div class="r-blurb">${blurb}</div>${built ? '' : `<div class="r-cost">${costChipsHTML(r.cost)}</div>`}</div><button class="r-btn${built ? ' done' : ''}" data-act="craft" data-id="${r.id}" ${built || !can ? 'disabled' : ''}>${built ? 'Crafted' : 'Craft'}</button></div>`;
  }
  h += '</div>';
  // cabin fittings
  const shell = cabinShellDone();
  let note = '';
  if (!shell) note = 'Once walls and roof stand';
  else if (!nearCabin) note = 'Build these at the cabin site';
  else note = `${countAddonsBuilt()} of 5 built`;
  h += `<div class="sec-head" data-sec="cabin"><h3>Cabin Fittings</h3><span class="sec-note">${note}</span></div><div class="recipe-grid">`;
  for (const a of CABIN_ADDONS) {
    const built = !!World.cabin[a.id];
    const can = shell && nearCabin && !built && canAfford(a.cost);
    let label = built ? 'Built' : (can ? 'Build' : (!shell ? 'Not yet' : (!nearCabin ? 'At cabin' : 'Build')));
    h += `<div class="recipe${built ? ' built' : ''}${opts.cabin && !built ? ' flash' : ''}"><div class="r-ico">${iconHTML(a.id)}</div><div class="r-main"><div class="r-name">${a.name}</div><div class="r-blurb">${a.blurb}</div>${built ? '' : `<div class="r-cost">${costChipsHTML(a.cost)}</div>`}</div><button class="r-btn${built ? ' done' : (!can ? ' warn' : '')}" data-act="build" data-id="${a.id}" ${built || !can ? 'disabled' : ''}>${label}</button></div>`;
  }
  h += '</div>';
  sc.innerHTML = h;
  if (opts.cabin) {
    const sec = sc.querySelector('[data-sec="cabin"]');
    if (sec) sc.scrollTop = Math.max(0, sec.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 10);
  } else {
    sc.scrollTop = 0;
  }
}

function shortPromptLabel(p) {
  if (p.kind === 'site') return ({ footing: 'Lay footing', wall: 'Place log', roof: 'Place pole', menu: 'Fittings' })[p.siteAct] || 'Use';
  switch (p.kind) {
    case 'pickup': case 'takeCarry': return 'Take';
    case 'harvestNode': return 'Break';
    case 'berries': return 'Gather';
    case 'befriend': return 'Say hello';
    case 'pet': return 'Pet';
    case 'chop': return p.tree && p.tree.kind === 'sapling' ? 'Cut' : 'Chop';
    case 'cook': return 'Cook';
    case 'rest': return 'Rest';
    case 'collect': return 'Collect';
    case 'packTrap': return 'Pack up';
    case 'setTrap': return 'Set snare';
    case 'drop': return 'Drop';
    default: return 'Use';
  }
}

function craftableCount() {
  let n = 0;
  for (const w of WEAR_RECIPES) if (!G.wear[w.id] && canAfford(w.cost)) n++;
  for (const r of TOOL_RECIPES) if (!(r.once && G.inv[r.id] > 0) && canAfford(r.cost)) n++;
  return n;
}

// HUD inventory chips only (+ carried item as the leading chip, so it can never collide with the row)
function renderChips() {
  const chipsEl = document.getElementById('chips');
  if (!chipsEl) return;
  let ch = '';
  const owned = INV_ORDER.filter(k => (G.inv[k] || 0) > 0);
  if (G.carry) ch += `<span class="chip carry-chip" title="Both hands full">${iconHTML(G.carry)}${G.carry === 'log' ? 'Log' : 'Sapling'}</span>`;
  if (TouchUI.mode === 'touch') {
    // keep the phone HUD to one or two tidy rows; the satchel always has the full list
    const prio = ['traps', 'axe', 'pelts', 'ironstone', 'quartz', 'sticks', 'stones', 'sharp', 'cooked', 'berries', 'meat'];
    const sorted = owned.slice().sort((a, b) => prio.indexOf(a) - prio.indexOf(b));
    const limit = 6;
    for (const k of sorted.slice(0, limit)) ch += `<span class="chip">${iconHTML(k)}${G.inv[k]}</span>`;
    if (sorted.length > limit) ch += `<span class="chip more" title="${sorted.slice(limit).map(k => G.inv[k] + ' ' + (RES_NAMES[k] || k)).join(', ')}">+${sorted.length - limit}</span>`;
  } else {
    for (const k of owned) ch += `<span class="chip">${iconHTML(k)}${G.inv[k]}</span>`;
  }
  if (ch !== TouchUI.lastChipSig) { chipsEl.innerHTML = ch; TouchUI.lastChipSig = ch; }
}

function refreshUI() {
  if (!G.started) return;
  renderChips();
  // badges
  const eatBadge = document.getElementById('eatBadge');
  // only count food that would actually do something right now (no badge when full and warm)
  const edible = G.health < 99.5 ? (G.inv.berries + G.inv.cooked + G.inv.meat) : (G.warmth < 99.5 ? G.inv.cooked : 0);
  if (eatBadge) { eatBadge.textContent = edible; eatBadge.classList.toggle('hidden', edible <= 0); }
  const craftable = craftableCount();
  let badge = document.getElementById('craftBadge');
  const btnCraft = document.getElementById('btnCraft');
  if (craftable > 0) {
    if (!badge) { badge = document.createElement('span'); badge.className = 'badge'; badge.id = 'craftBadge'; btnCraft.appendChild(badge); }
    badge.textContent = craftable; badge.classList.remove('hidden');
  } else if (badge) badge.classList.add('hidden');
  // modal refresh if open: keep scroll position and move focus sensibly if the activated button just became disabled
  if (G.modal === 'craft' && document.getElementById('modal')) {
    const modalEl = document.getElementById('modal'), scroll = document.getElementById('craftScroll');
    const st = scroll ? scroll.scrollTop : 0;
    const active = document.activeElement;
    const prev = [...modalEl.querySelectorAll('[data-act], #modalClose')];
    const activeIdx = prev.indexOf(active);
    const focusAct = active && active.getAttribute ? active.getAttribute('data-act') : null;
    const focusId = active && active.getAttribute ? active.getAttribute('data-id') : null;
    renderCraftModal();
    if (scroll) scroll.scrollTop = st;
    if (activeIdx >= 0) {
      let target = (focusAct && focusId) ? modalEl.querySelector(`[data-act="${focusAct}"][data-id="${focusId}"]`) : null;
      if (!target || target.disabled) {
        target = null;
        const now = [...modalEl.querySelectorAll('[data-act], #modalClose')];
        for (let i = activeIdx + 1; i < now.length; i++) {
          const b = now[i];
          if (b.id === 'modalClose' || !b.disabled) { target = b; break; }
        }
        if (!target) target = modalEl.querySelector('#craftScroll [data-act]:not(:disabled)') || modalEl.querySelector('#modalClose');
      }
      if (target) target.focus({ preventScroll: true });
    }
  }
  updateHudLive(0);
}

function updateHudLive(dt) {
  if (!G.started) return;
  const root = document.documentElement.style;
  // bars
  const hp = document.getElementById('hpFill'), wf = document.getElementById('warmthFill');
  if (hp) hp.style.width = clamp(G.health, 0, 100) + '%';
  if (wf) wf.style.width = clamp(G.warmth, 0, 100) + '%';
  const ww = document.getElementById('warmthWrap');
  if (ww) ww.classList.toggle('show', G.coldZone || G.warmth < 99.2 || G.inSnow > 0.08);
  root.setProperty('--fade', G.fade.a.toFixed(3));
  let frost = 0;
  if (G.coldZone) frost = clamp(0.22 + (1 - G.warmth / 100) * 0.78, 0, 1);
  else if (G.inSnow > 0.05) frost = clamp(G.inSnow * 0.16 + (countMissingWear() > 0 ? 0.06 : 0), 0, 0.3);
  root.setProperty('--frost', frost.toFixed(3));
  root.setProperty('--hurt', clamp(G.hurtFlash * 0.85 + (G.health < 25 ? 0.18 + 0.1 * Math.sin(G.time * 5) : 0), 0, 1).toFixed(3));

  // prompt + action button
  const prompt = (G.modal || G.state !== 'playing') ? null : Player.prompt;
  const sig = prompt ? `${prompt.label}|${prompt.sub || ''}|${prompt.enabled}|${TouchUI.mode}` : '';
  if (sig !== TouchUI.promptSig) {
    TouchUI.promptSig = sig;
    const pel = document.getElementById('prompt');
    if (prompt) {
      pel.classList.remove('hidden');
      pel.classList.toggle('disabled', !prompt.enabled);
      document.getElementById('promptLabel').textContent = prompt.label;
      document.getElementById('promptSub').textContent = prompt.sub || '';
      document.getElementById('promptKey').textContent = TouchUI.mode === 'touch' ? '' : 'E';
    } else pel.classList.add('hidden');
    const act = document.getElementById('btnAct');
    const showAct = !!prompt && prompt.enabled && TouchUI.mode === 'touch';
    act.classList.toggle('show', showAct);
    if (showAct) { document.getElementById('btnActLabel').textContent = shortPromptLabel(prompt); act.disabled = false; }
  }
  // toasts
  if (dt > 0) {
    for (let i = G.toasts.length - 1; i >= 0; i--) {
      const t = G.toasts[i]; t.t -= dt;
      if (!t.el) {
        const el = document.createElement('div'); el.className = 'toast' + (t.small ? ' small' : '');
        el.innerHTML = (t.icon ? iconHTML(t.icon) : '') + `<span>${t.text}</span>`;
        document.getElementById('toasts').appendChild(el); t.el = el;
      }
      if (t.t < 0.45) t.el.classList.add('out');
      if (t.t <= 0) { if (t.el && t.el.parentNode) t.el.parentNode.removeChild(t.el); G.toasts.splice(i, 1); }
    }
  }
  // debug overlay
  if (TouchUI.debug) {
    TouchUI.debugTimer -= dt;
    if (TouchUI.debugTimer <= 0) { TouchUI.debugTimer = 0.12; updateDebugOverlay(); }
  }
}

function updateDebugOverlay() {
  const el = document.getElementById('debug');
  if (!el || el.classList.contains('hidden')) return;
  const P = Player, pad = (v, n) => (typeof v === 'number' ? v.toFixed(n === undefined ? 1 : n) : v);
  el.textContent =
    `fps ${pad(Game.fps || 0, 0)}  state ${G.state}/${G.modal || '-'}  time ${pad(G.playTime, 1)}\n` +
    `pos ${pad(P.pos.x)} ${pad(P.pos.y)} ${pad(P.pos.z)}  face ${pad(P.facing, 2)}  cam ${pad(P.camYaw, 2)} ${pad(P.camPitch, 2)}\n` +
    `hp ${pad(G.health, 0)} warmth ${pad(G.warmth, 0)} snow ${pad(G.inSnow, 2)} cold ${G.coldZone} carry ${G.carry || '-'}\n` +
    `cabin f${+World.cabin.footing} w${World.cabin.walls} p${World.cabin.poles} r${+World.cabin.roof} +${countAddonsBuilt()}/5\n` +
    `inv ${INV_ORDER.filter(k => G.inv[k] > 0).map(k => k + ':' + G.inv[k]).join(' ') || '-'}\n` +
    `wear ${Object.keys(G.wear).filter(k => G.wear[k]).join(',') || '-'}  traps ${G.traps.length}  hares ${G.hares.length}\n` +
    `dog ${pad(G.dog.x)} ${pad(G.dog.z)} ${G.dog.found ? 'following' : 'waiting'}  bear ${pad(G.bear.x)} ${pad(G.bear.z)} ${G.bear.state}\n` +
    `prompt ${P.prompt ? P.prompt.label + (P.prompt.enabled ? '' : ' (disabled)') : '-'}`;
}

// Debug keyboard shortcuts only active with ?debug=1
function handleDebugKey(e) {
  if (e.code === 'BracketRight') { giveItem('sticks', 5); giveItem('stones', 5); giveItem('pelts', 1); toast('debug: +5 sticks +5 stones +1 pelt', 'bag'); refreshUI(); }
  else if (e.code === 'BracketLeft') { G.debug.noBear = !G.debug.noBear; toast('debug: bear ' + (G.debug.noBear ? 'frozen' : 'active'), 'axe'); }
  else if (e.code === 'KeyT') { Player.pos.x = -14; Player.pos.z = 38; Player.pos.y = groundY(-14, 38); toast('debug: teleported near warren A', 'trap'); }
  else if (e.code === 'KeyY') { Player.pos.x = 0; Player.pos.z = -66; Player.pos.y = groundY(0, -66); toast('debug: teleported to snowline', 'snow'); }
}
