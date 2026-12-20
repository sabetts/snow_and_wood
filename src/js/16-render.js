// ---------------------------------------------------------------------------
// Renderer base: programs, textures, shadow maps, sky, water, particles
// ---------------------------------------------------------------------------
const IDENT = m4id();
const R = {
  gl: null, canvas: null, W: 1, H: 1, dpr: 1,
  progs: {}, atlas: null, detail: null, sprites: null,
  shadow: null, shadowDyn: null, shadowSize: 2048, shadowDynSize: 1024,
  emptyVAO: null, particle: null, atlasCanvas: null, detailCanvas: null, spriteCanvas: null
};

function _compileShader(gl, type, src, label) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    console.error('Shader compile error [' + label + ']:', log);
    throw new Error('Shader compile error [' + label + ']: ' + log);
  }
  return s;
}
function _makeProgram(gl, vsSrc, fsSrc, label) {
  const vs = _compileShader(gl, gl.VERTEX_SHADER, vsSrc, label + '.vs');
  const fs = _compileShader(gl, gl.FRAGMENT_SHADER, fsSrc, label + '.fs');
  const p = gl.createProgram();
  gl.attachShader(p, vs); gl.attachShader(p, fs);
  gl.bindAttribLocation(p, 0, 'aPos');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(p);
    console.error('Program link error [' + label + ']:', log);
    throw new Error('Program link error [' + label + ']: ' + log);
  }
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(p, i);
    if (!info) continue;
    const name = info.name.replace(/\[0\]$/, '');
    u[name] = gl.getUniformLocation(p, info.name);
  }
  gl.deleteShader(vs); gl.deleteShader(fs);
  return { p, u };
}

function _makeShadowFBO(gl, S) {
  const stex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, stex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, S, S, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, stex, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  if (status !== gl.FRAMEBUFFER_COMPLETE) console.warn('Shadow FBO incomplete:', status);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fbo, tex: stex, size: S };
}

function _loadTexture(gl, canvas, mip) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

function initRenderer(canvas, opts) {
  opts = opts || {};
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 is not supported by this browser.');
  R.gl = gl; R.canvas = canvas;

  const programDefs = {
    main: [SHADERS.mainVS, SHADERS.mainFS],
    shadow: [SHADERS.shadowVS, SHADERS.shadowFS],
    sky: [SHADERS.skyVS, SHADERS.skyFS],
    water: [SHADERS.waterVS, SHADERS.waterFS],
    part: [SHADERS.partVS, SHADERS.partFS]
  };
  for (const k in programDefs) R.progs[k] = _makeProgram(gl, programDefs[k][0], programDefs[k][1], k);

  R.atlasCanvas = buildAtlasCanvas();
  R.atlas = _loadTexture(gl, R.atlasCanvas, true);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  if (aniso) {
    gl.bindTexture(gl.TEXTURE_2D, R.atlas);
    gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }
  R.detailCanvas = buildDetailCanvas();
  R.detail = _loadTexture(gl, R.detailCanvas, true);
  gl.bindTexture(gl.TEXTURE_2D, R.detail);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  R.spriteCanvas = buildSpriteCanvas();
  R.sprites = _loadTexture(gl, R.spriteCanvas, true);

  R.shadowSize = opts.mobile ? 1024 : 2048;
  R.shadowDynSize = 1024;
  R.shadow = _makeShadowFBO(gl, R.shadowSize);
  R.shadowDyn = _makeShadowFBO(gl, R.shadowDynSize);
  R.emptyVAO = gl.createVertexArray();
  R.particle = makeParticleBuffers(gl, 1800, 900);

  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.CULL_FACE);
  gl.cullFace(gl.BACK);
  gl.frontFace(gl.CCW);
  gl.clearColor(0.55, 0.70, 0.88, 1);

  resizeRenderer(opts.mobile);
  window.addEventListener('resize', () => resizeRenderer(typeof TouchUI !== 'undefined' && TouchUI.mode === 'touch'));
  window.addEventListener('orientationchange', () => resizeRenderer(typeof TouchUI !== 'undefined' && TouchUI.mode === 'touch'));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => resizeRenderer(typeof TouchUI !== 'undefined' && TouchUI.mode === 'touch'));
}

function resizeRenderer(mobile) {
  if (!R.gl) return;
  const maxDpr = mobile ? 1.2 : 1.6;
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const w = Math.max(1, Math.floor(window.innerWidth * dpr));
  const h = Math.max(1, Math.floor(window.innerHeight * dpr));
  if (R.canvas.width !== w || R.canvas.height !== h) { R.canvas.width = w; R.canvas.height = h; }
  R.W = w; R.H = h; R.dpr = dpr;
  R.gl.viewport(0, 0, w, h);
}

function makeParticleBuffers(gl, capGlow, capSoft) {
  const mk = (cap) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, cap * 9 * 4, gl.DYNAMIC_DRAW);
    const stride = 9 * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, stride, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, stride, 28);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, stride, 32);
    gl.bindVertexArray(null);
    return { vao, vbo, cap, data: new Float32Array(cap * 9), count: 0 };
  };
  return { glow: mk(capGlow), soft: mk(capSoft) };
}

class Particles {
  constructor(max) { this.max = max; this.list = []; this.time = 0; }
  spawn(o) {
    if (this.list.length >= this.max) return null;
    const p = {
      x: o.x || 0, y: o.y || 0, z: o.z || 0,
      vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0,
      life: o.life === undefined ? 1 : o.life, maxLife: o.life === undefined ? 1 : o.life,
      size: o.size === undefined ? 0.3 : o.size, sizeEnd: o.sizeEnd === undefined ? -1 : o.sizeEnd,
      grow: o.grow || 0,
      r: o.r === undefined ? 1 : o.r, g: o.g === undefined ? 1 : o.g, b: o.b === undefined ? 1 : o.b,
      a: o.a === undefined ? 1 : o.a, sprite: o.sprite || 0, add: o.add !== false,
      grav: o.grav || 0, drag: o.drag || 0, fadeIn: o.fadeIn || 0, fadePow: o.fadePow === undefined ? 1 : o.fadePow,
      windX: o.windX || 0, windZ: o.windZ || 0, swirl: o.swirl || 0, phase: Math.random() * TAU, dead: false
    };
    this.list.push(p);
    return p;
  }
  update(dt, time) {
    this.time = time;
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      p.life -= dt;
      if (p.grav) p.vy -= p.grav * dt;
      if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k; }
      p.x += (p.vx + (p.swirl ? Math.sin(time * 1.3 + p.phase) * p.swirl : 0)) * dt;
      p.y += p.vy * dt;
      p.z += (p.vz + Math.cos(time * 1.1 + p.phase) * p.swirl * 0.7) * dt;
      if (p.life <= 0 || p.dead) L.splice(i, 1);
    }
  }
  render(gl, vp, viewH, scale) {
    const PB = R.particle;
    let ng = 0, ns = 0;
    const dg = PB.glow.data, ds = PB.soft.data;
    for (let i = 0; i < this.list.length; i++) {
      const p = this.list[i];
      if (p.life <= 0.001) continue;
      const age = p.maxLife - p.life;
      let fade = p.fadeIn > 0 ? smoothstep(0, p.fadeIn, age) : 1;
      const lf = clamp(p.life / Math.max(p.maxLife, 0.001), 0, 1);
      fade *= Math.pow(lf, p.fadePow);
      if (fade <= 0.002) continue;
      let size = p.size;
      if (p.sizeEnd >= 0) size = lerp(p.sizeEnd, p.size, lf);
      if (p.grow) size *= (1 + (1 - lf) * p.grow);
      const a = p.a * fade;
      if (p.add) {
        if (ng >= PB.glow.cap) continue;
        const o = ng * 9;
        dg[o] = p.x; dg[o + 1] = p.y; dg[o + 2] = p.z; dg[o + 3] = p.r; dg[o + 4] = p.g; dg[o + 5] = p.b; dg[o + 6] = a; dg[o + 7] = size; dg[o + 8] = p.sprite;
        ng++;
      } else {
        if (ns >= PB.soft.cap) continue;
        const o = ns * 9;
        ds[o] = p.x; ds[o + 1] = p.y; ds[o + 2] = p.z; ds[o + 3] = p.r; ds[o + 4] = p.g; ds[o + 5] = p.b; ds[o + 6] = a; ds[o + 7] = size; ds[o + 8] = p.sprite;
        ns++;
      }
    }
    const prog = R.progs.part;
    gl.useProgram(prog.p);
    gl.uniformMatrix4fv(prog.u.uVP, false, vp);
    gl.uniform1f(prog.u.uViewH, viewH);
    gl.uniform1f(prog.u.uScale, scale);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, R.sprites);
    gl.uniform1i(prog.u.uSprites, 1);
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    if (ng > 0) {
      gl.bindVertexArray(PB.glow.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, PB.glow.vbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, dg.subarray(0, ng * 9));
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.drawArrays(gl.POINTS, 0, ng);
      PB.glow.count = ng;
    }
    if (ns > 0) {
      gl.bindVertexArray(PB.soft.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, PB.soft.vbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, ds.subarray(0, ns * 9));
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.POINTS, 0, ns);
      PB.soft.count = ns;
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);
    gl.bindVertexArray(null);
    gl.activeTexture(gl.TEXTURE0);
  }
}

// Draw a list of {mesh, matrix} calls into a bound framebuffer with a program
function drawShadowCalls(gl, calls, vp, prog) {
  gl.useProgram(prog.p);
  gl.uniformMatrix4fv(prog.u.uLightVP, false, vp);
  const ident = IDENT;
  for (let i = 0; i < calls.length; i++) {
    const c = calls[i];
    if (!c.mesh || !c.mesh.count) continue;
    gl.uniformMatrix4fv(prog.u.uModel, false, c.matrix || ident);
    gl.bindVertexArray(c.mesh.vao);
    gl.drawElements(gl.TRIANGLES, c.mesh.count, gl.UNSIGNED_INT, 0);
  }
  gl.bindVertexArray(null);
}

function renderShadowMap(target, vp, calls) {
  const gl = R.gl;
  gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
  gl.viewport(0, 0, target.size, target.size);
  gl.clearDepth(1.0);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.depthMask(true);
  gl.enable(gl.CULL_FACE);
  gl.cullFace(gl.BACK);
  gl.disable(gl.BLEND);
  gl.activeTexture(gl.TEXTURE0);
  drawShadowCalls(gl, calls, vp, R.progs.shadow);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

function drawMainCalls(gl, calls) {
  const ident = IDENT;
  for (let i = 0; i < calls.length; i++) {
    const c = calls[i];
    if (!c.mesh || !c.mesh.count) continue;
    gl.uniformMatrix4fv(R.progs.main.u.uModel, false, c.matrix || ident);
    gl.uniform1f(R.progs.main.u.uStipple, c.fade === undefined ? 1 : c.fade);
    gl.uniform1f(R.progs.main.u.uCutOn, c.cut ? 1 : 0);
    gl.bindVertexArray(c.mesh.vao);
    gl.drawElements(gl.TRIANGLES, c.mesh.count, gl.UNSIGNED_INT, 0);
  }
  gl.bindVertexArray(null);
}
