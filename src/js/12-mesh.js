// ---------------------------------------------------------------------------
// MeshBuilder: procedural geometry accumulation
// Vertex layout: pos3 nor3 uv2 col3 tile1 emit1 (13 floats)
// ---------------------------------------------------------------------------
const ICO = (() => {
  const t = (1 + Math.sqrt(5)) / 2;
  const vs = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]]
    .map(v => V3.norm(v));
  const fs = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const verts = vs.slice(); const faces = []; const mid = new Map();
  const getMid = (a, b) => {
    const k = a < b ? a + '_' + b : b + '_' + a;
    if (mid.has(k)) return mid.get(k);
    const v = V3.norm(V3.lerp(verts[a], verts[b], 0.5));
    verts.push(v); mid.set(k, verts.length - 1); return verts.length - 1;
  };
  for (const f of fs) {
    const ab = getMid(f[0], f[1]), bc = getMid(f[1], f[2]), ca = getMid(f[2], f[0]);
    faces.push([f[0], ab, ca], [f[1], bc, ab], [f[2], ca, bc], [ab, bc, ca]);
  }
  return { verts, faces };
})();
// Unit icosahedron (20 faces) for cheap foliage blobs
const ICO20 = {
  verts: [[-1, 1.618, 0], [1, 1.618, 0], [-1, -1.618, 0], [1, -1.618, 0], [0, -1, 1.618], [0, 1, 1.618], [0, -1, -1.618], [0, 1, -1.618], [1.618, 0, -1], [1.618, 0, 1], [-1.618, 0, -1], [-1.618, 0, 1]].map(v => V3.norm(v)),
  faces: [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]
};

function m4basis(mid, xA, yA, zA) {
  const o = new Float32Array(16);
  o[0] = xA[0]; o[1] = xA[1]; o[2] = xA[2];
  o[4] = yA[0]; o[5] = yA[1]; o[6] = yA[2];
  o[8] = zA[0]; o[9] = zA[1]; o[10] = zA[2];
  o[12] = mid[0]; o[13] = mid[1]; o[14] = mid[2]; o[15] = 1;
  return o;
}

class MeshBuilder {
  constructor() {
    this.P = []; this.N = []; this.U = []; this.C = []; this.T = []; this.E = []; this.I = [];
    this.n = 0; this.M = m4id(); this.NM = m3normalMat(this.M); this.stack = [];
  }
  push(m) { this.stack.push([this.M, this.NM]); this.M = m4mul(this.M, m); this.NM = m3normalMat(this.M); return this; }
  pop() { const s = this.stack.pop(); this.M = s[0]; this.NM = s[1]; return this; }
  reset() {
    this.P.length = 0; this.N.length = 0; this.U.length = 0; this.C.length = 0; this.T.length = 0; this.E.length = 0; this.I.length = 0;
    this.n = 0; this.M = m4id(); this.NM = m3normalMat(this.M); this.stack.length = 0;
  }
  _raw(px, py, pz, nx, ny, nz, u, w, c, tile, emit) {
    const M = this.M, NM = this.NM;
    this.P.push(M[0] * px + M[4] * py + M[8] * pz + M[12], M[1] * px + M[5] * py + M[9] * pz + M[13], M[2] * px + M[6] * py + M[10] * pz + M[14]);
    const a = NM[0] * nx + NM[3] * ny + NM[6] * nz;
    const b = NM[1] * nx + NM[4] * ny + NM[7] * nz;
    const cc = NM[2] * nx + NM[5] * ny + NM[8] * nz;
    const l = Math.hypot(a, b, cc) || 1;
    this.N.push(a / l, b / l, cc / l);
    this.U.push(u, w);
    this.C.push(c[0], c[1], c[2]);
    this.T.push(tile); this.E.push(emit || 0);
    return this.n++;
  }
  vert(p, n, u, w, c, tile, emit) { return this._raw(p[0], p[1], p[2], n[0], n[1], n[2], u, w, c, tile, emit); }
  tri(a, b, c, col, tile, opts) {
    opts = opts || {};
    let n = V3.cross(V3.sub(b, a), V3.sub(c, a));
    if (V3.len(n) < 1e-9) return;
    n = V3.norm(n);
    const s = opts.uvScale || 2, off = opts.uvOff || [0, 0], em = opts.emit || 0;
    const e1 = V3.sub(b, a), e2 = V3.sub(c, a);
    const l1 = V3.len(e1) || 1;
    const u1 = V3.norm(e1), w1 = V3.cross(n, u1);
    const uvs = [[off[0], off[1]], [off[0] + l1 / s, off[1]], [off[0] + V3.dot(e2, u1) / s, off[1] + V3.dot(e2, w1) / s]];
    const i0 = this.vert(a, n, uvs[0][0], uvs[0][1], col, tile, em);
    const i1 = this.vert(b, n, uvs[1][0], uvs[1][1], col, tile, em);
    const i2 = this.vert(c, n, uvs[2][0], uvs[2][1], col, tile, em);
    this.I.push(i0, i1, i2);
    if (opts.doubleSided) {
      const nn = [-n[0], -n[1], -n[2]];
      const j0 = this.vert(a, nn, uvs[0][0], uvs[0][1], col, tile, em);
      const j1 = this.vert(b, nn, uvs[1][0], uvs[1][1], col, tile, em);
      const j2 = this.vert(c, nn, uvs[2][0], uvs[2][1], col, tile, em);
      this.I.push(j0, j2, j1);
    }
  }
  quad(p0, p1, p2, p3, col, tile, opts) {
    opts = opts || {};
    const e1 = V3.sub(p1, p0), e2 = V3.sub(p3, p0);
    let n = V3.cross(e1, e2);
    if (V3.len(n) < 1e-9) return;
    n = V3.norm(n);
    const s = opts.uvScale || 2, off = opts.uvOff || [0, 0], em = opts.emit || 0;
    const w1 = V3.len(e1) / s, w2 = V3.len(e2) / s;
    const uvs = opts.uv || [[off[0], off[1]], [off[0] + w1, off[1]], [off[0] + w1, off[1] + w2], [off[0], off[1] + w2]];
    const cols = opts.cols || [col, col, col, col];
    const i0 = this.vert(p0, n, uvs[0][0], uvs[0][1], cols[0], tile, em);
    const i1 = this.vert(p1, n, uvs[1][0], uvs[1][1], cols[1], tile, em);
    const i2 = this.vert(p2, n, uvs[2][0], uvs[2][1], cols[2], tile, em);
    const i3 = this.vert(p3, n, uvs[3][0], uvs[3][1], cols[3], tile, em);
    this.I.push(i0, i1, i2, i0, i2, i3);
    if (opts.doubleSided) {
      const nn = [-n[0], -n[1], -n[2]];
      const e0 = this.vert(p0, nn, uvs[0][0], uvs[0][1], cols[0], tile, em);
      const e3 = this.vert(p1, nn, uvs[1][0], uvs[1][1], cols[1], tile, em);
      const e4 = this.vert(p2, nn, uvs[2][0], uvs[2][1], cols[2], tile, em);
      const e5 = this.vert(p3, nn, uvs[3][0], uvs[3][1], cols[3], tile, em);
      this.I.push(e0, e4, e3, e0, e5, e4);
    }
  }
  box(cx, cy, cz, sx, sy, sz, tile, col, opts) {
    opts = opts || {};
    const rotX = opts.rotX || 0, rotY = opts.rotY || 0, rotZ = opts.rotZ || 0;
    let bm = m4translate(cx, cy, cz);
    if (rotY) bm = m4mul(bm, m4rotY(rotY));
    if (rotX) bm = m4mul(bm, m4rotX(rotX));
    if (rotZ) bm = m4mul(bm, m4rotZ(rotZ));
    this.push(bm);
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const s = opts.uvScale || 2.5, off = opts.uvOff || [0, 0], em = opts.emit || 0;
    const shade = opts.shade !== false;
    const faces = opts.faces || 'all';
    const doF = (name) => faces === 'all' || faces.indexOf(name) >= 0;
    const addFace = (p0, p1, p2, p3, n, w, h, ftile, fcol, fem) => {
      const i0 = this.vert(p0, n, off[0], off[1], fcol, ftile, fem);
      const i1 = this.vert(p1, n, off[0] + w / s, off[1], fcol, ftile, fem);
      const i2 = this.vert(p2, n, off[0] + w / s, off[1] + h / s, fcol, ftile, fem);
      const i3 = this.vert(p3, n, off[0], off[1] + h / s, fcol, ftile, fem);
      this.I.push(i0, i1, i2, i0, i2, i3);
    };
    const sideC = shade ? tint(col, 0.93) : col;
    const botC = shade ? tint(col, 0.74) : col;
    const topTile = opts.topTile !== undefined ? opts.topTile : tile;
    const topCol = opts.topCol || col;
    if (doF('+x')) addFace([hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz], [1, 0, 0], sz, sy, tile, sideC, em);
    if (doF('-x')) addFace([-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz], [-1, 0, 0], sz, sy, tile, sideC, em);
    if (doF('-y')) addFace([-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz], [0, -1, 0], sx, sz, tile, botC, em);
    if (doF('+y')) addFace([-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz], [0, 1, 0], sx, sz, topTile, topCol, em);
    if (doF('+z')) addFace([-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz], [0, 0, 1], sx, sy, tile, sideC, em);
    if (doF('-z')) addFace([hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz], [0, 0, -1], sx, sy, tile, shade ? tint(col, 0.86) : col, em);
    this.pop();
    return this;
  }
  lathe(cx, cy, cz, profile, segs, tile, col, opts) {
    opts = opts || {};
    const s = opts.uvScale || 2.5, em = opts.emit || 0;
    const a0 = opts.a0 || 0, arc = opts.arc === undefined ? TAU : opts.arc;
    const nb = profile.length;
    const rMax = Math.max(...profile.map(p => p[0]));
    const segN = [];
    for (let i = 0; i < nb - 1; i++) {
      const dr = profile[i + 1][0] - profile[i][0], dy = profile[i + 1][1] - profile[i][1];
      const l = Math.hypot(dr, dy) || 1;
      segN.push([dy / l, -dr / l]);
    }
    const ringN = [];
    for (let i = 0; i < nb; i++) {
      const a = segN[Math.max(0, i - 1)], b = segN[Math.min(nb - 2, i)];
      const nx = (a ? a[0] : 0) + (b ? b[0] : 0), ny = (a ? a[1] : 0) + (b ? b[1] : 0);
      const l = Math.hypot(nx, ny) || 1;
      ringN.push([nx / l, ny / l]);
    }
    const vAt = [0];
    for (let i = 1; i < nb; i++) vAt.push(vAt[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
    const uOff = opts.uOff || 0, vOff = opts.vOff || 0;
    const uTotal = (rMax * arc / s);
    for (let i = 0; i < nb - 1; i++) {
      for (let j = 0; j < segs; j++) {
        const t0 = a0 + arc * j / segs, t1 = a0 + arc * (j + 1) / segs;
        const c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
        const r0 = profile[i][0], y0 = profile[i][1], r1 = profile[i + 1][0], y1 = profile[i + 1][1];
        const u0 = (t0 - a0) / arc * uTotal + uOff, u1 = (t1 - a0) / arc * uTotal + uOff;
        const v0 = vAt[i] / s + vOff, v1 = vAt[i + 1] / s + vOff;
        const P = [[cx + r0 * c0, cy + y0, cz + r0 * s0], [cx + r1 * c0, cy + y1, cz + r1 * s0], [cx + r1 * c1, cy + y1, cz + r1 * s1], [cx + r0 * c1, cy + y0, cz + r0 * s1]];
        const NN = [[ringN[i][0] * c0, ringN[i][1], ringN[i][0] * s0], [ringN[i + 1][0] * c0, ringN[i + 1][1], ringN[i + 1][0] * s0], [ringN[i + 1][0] * c1, ringN[i + 1][1], ringN[i + 1][0] * s1], [ringN[i][0] * c1, ringN[i][1], ringN[i][0] * s1]];
        const cc = opts.colFn ? opts.colFn(i, j, col) : col;
        const i0 = this.vert(P[0], NN[0], u0, v0, cc, tile, em);
        const i1 = this.vert(P[1], NN[1], u0, v1, cc, tile, em);
        const i2 = this.vert(P[2], NN[2], u1, v1, cc, tile, em);
        const i3 = this.vert(P[3], NN[3], u1, v0, cc, tile, em);
        this.I.push(i0, i1, i2, i0, i2, i3);
      }
    }
    if (opts.caps) {
      this._cap(cx, cy, cz, profile[nb - 1][0], profile[nb - 1][1], segs, a0, arc, 1, tile, opts.capCol || (opts.colFn ? opts.colFn(nb - 2, 0, col) : col), s, em, true, opts);
      this._cap(cx, cy, cz, profile[0][0], profile[0][1], segs, a0, arc, -1, tile, opts.capCol || (opts.colFn ? opts.colFn(0, 0, col) : col), s, em, false, opts);
    }
    return this;
  }
  _cap(cx, cy, cz, r, y, segs, a0, arc, dir, tile, col, s, em, top, opts) {
    if (r < 1e-5) return;
    const sy = cy + y;
    const off = (opts && opts.uvOff) || [0, 0];
    const uvp = (p) => [off[0] + (p[0] - cx) / s, off[1] + (p[2] - cz) / s];
    const n = [0, dir, 0];
    for (let j = 0; j < segs; j++) {
      const t0 = a0 + arc * j / segs, t1 = a0 + arc * (j + 1) / segs;
      const pC = [cx, sy, cz], pA = [cx + r * Math.cos(t0), sy, cz + r * Math.sin(t0)], pB = [cx + r * Math.cos(t1), sy, cz + r * Math.sin(t1)];
      const pushT = (p0, p1, p2) => {
        const a = uvp(p0), b = uvp(p1), c = uvp(p2);
        const i0 = this.vert(p0, n, a[0], a[1], col, tile, em);
        const i1 = this.vert(p1, n, b[0], b[1], col, tile, em);
        const i2 = this.vert(p2, n, c[0], c[1], col, tile, em);
        this.I.push(i0, i1, i2);
      };
      if (top) pushT(pC, pB, pA); else pushT(pC, pA, pB);
    }
  }
  cyl(cx, cy, cz, rBot, rTop, h, segs, tile, col, opts) {
    opts = opts || {};
    const prof = [[rBot, 0], [rTop, h]];
    if (opts.mid) for (const m of opts.mid) prof.splice(prof.length - 1, 0, m);
    return this.lathe(cx, cy, cz, prof, segs, tile, col, opts);
  }
  cone(cx, cy, cz, r, h, segs, tile, col, opts) {
    return this.lathe(cx, cy, cz, [[r, 0], [r * 0.97, h * 0.05], [r * 0.52, h * 0.42], [r * 0.18, h * 0.78], [0.001, h]], segs, tile, col, opts || {});
  }
  sphere(cx, cy, cz, rx, ry, rz, segs, rings, tile, col, opts) {
    opts = opts || {};
    const s = opts.uvScale || 2.5, em = opts.emit || 0;
    const avg = (rx + ry + rz) / 3;
    const off = opts.uvOff || [0, 0];
    this.push(m4mul(m4translate(cx, cy, cz), m4scale(rx, ry, rz)));
    const uWrap = Math.max(1, Math.round(TAU * avg / s));
    const pt = (i, j) => {
      const phi = -PI / 2 + PI * i / rings, th = TAU * j / segs;
      return [Math.cos(phi) * Math.cos(th), Math.sin(phi), Math.cos(phi) * Math.sin(th)];
    };
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < segs; j++) {
        const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
        const u0 = off[0] + j / segs * uWrap, u1 = off[0] + (j + 1) / segs * uWrap;
        const v0 = off[1] + i / rings * (PI * avg / s), v1 = off[1] + (i + 1) / rings * (PI * avg / s);
        const cc = opts.colFn ? opts.colFn(i, j, col) : col;
        const i0 = this.vert(a, a, u0, v0, cc, tile, em);
        const i1 = this.vert(b, b, u0, v1, cc, tile, em);
        const i2 = this.vert(c, c, u1, v1, cc, tile, em);
        const i3 = this.vert(d, d, u1, v0, cc, tile, em);
        if (i !== 0) this.I.push(i0, i1, i2);
        if (i !== rings - 1) this.I.push(i0, i2, i3);
      }
    }
    this.pop();
    return this;
  }
  // Low-poly foliage / boulder blob (20 flat-shaded faces, jittered)
  blob(cx, cy, cz, rx, ry, rz, seed, tile, col, opts) {
    opts = opts || {};
    const jit = opts.jitter === undefined ? 0.28 : opts.jitter;
    const s = opts.uvScale || 1.9, em = opts.emit || 0;
    const off = opts.uvOff || [0, 0];
    const verts = ICO20.verts, faces = ICO20.faces;
    const dp = (v) => {
      const n = noise3(v[0] * 1.7 + seed * 0.37, v[1] * 1.7 + seed * 0.11, v[2] * 1.7, seed) - 0.5;
      const n2 = noise3(v[0] * 3.9, v[1] * 3.9 + seed, v[2] * 3.9, seed + 5) - 0.5;
      const k = 1 + jit * (n * 1.8 + n2 * 0.5);
      return [cx + v[0] * rx * k, cy + v[1] * ry * k, cz + v[2] * rz * k];
    };
    for (let fi = 0; fi < faces.length; fi++) {
      const f = faces[fi];
      let p0 = dp(verts[f[0]]), p1 = dp(verts[f[1]]), p2 = dp(verts[f[2]]);
      let n = V3.cross(V3.sub(p1, p0), V3.sub(p2, p0));
      if (V3.len(n) < 1e-9) continue;
      n = V3.norm(n);
      const cen = [(p0[0] + p1[0] + p2[0]) / 3 - cx, (p0[1] + p1[1] + p2[1]) / 3 - cy, (p0[2] + p1[2] + p2[2]) / 3 - cz];
      if (V3.dot(n, cen) < 0) { const tmp = p1; p1 = p2; p2 = tmp; n = [-n[0], -n[1], -n[2]]; }
      const shade = opts.flatCol ? 1 : (0.84 + 0.3 * hashN(fi, seed, 3, 7));
      const c = tint(col, shade);
      const top = opts.snow ? smoothstep(-0.15, 0.55, n[1] + 0.25 * (hashN(fi, seed, 9, 3) - 0.5)) : 0;
      const cc = opts.snow ? mixCol(c, opts.snow, top) : c;
      const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
      const uvOf = (p) => {
        if (ax >= ay && ax >= az) return [off[0] + (p[2] - cz) / s, off[1] + (p[1] - cy) / s];
        if (ay >= az) return [off[0] + (p[0] - cx) / s, off[1] + (p[2] - cz) / s];
        return [off[0] + (p[0] - cx) / s, off[1] + (p[1] - cy) / s];
      };
      const a = uvOf(p0), b = uvOf(p1), c2 = uvOf(p2);
      const i0 = this.vert(p0, n, a[0], a[1], cc, tile, em);
      const i1 = this.vert(p1, n, b[0], b[1], cc, tile, em);
      const i2 = this.vert(p2, n, c2[0], c2[1], cc, tile, em);
      this.I.push(i0, i1, i2);
    }
    return this;
  }
  rock(cx, cy, cz, rx, ry, rz, seed, tile, col, opts) {
    opts = opts || {};
    const jit = opts.jitter === undefined ? 0.32 : opts.jitter;
    const s = opts.uvScale || 2.5, em = opts.emit || 0;
    const verts = ICO.verts, faces = ICO.faces;
    const dp = (v) => {
      const n = noise3(v[0] * 1.7 + seed * 0.37, v[1] * 1.7 + seed * 0.11, v[2] * 1.7, seed) - 0.5;
      const n2 = noise3(v[0] * 4.1, v[1] * 4.1 + seed, v[2] * 4.1, seed + 5) - 0.5;
      const k = 1 + jit * (n * 1.7 + n2 * 0.55);
      return [cx + v[0] * rx * k, cy + v[1] * ry * k, cz + v[2] * rz * k];
    };
    const off = opts.uvOff || [0, 0];
    for (let fi = 0; fi < faces.length; fi++) {
      const f = faces[fi];
      let p0 = dp(verts[f[0]]), p1 = dp(verts[f[1]]), p2 = dp(verts[f[2]]);
      let n = V3.cross(V3.sub(p1, p0), V3.sub(p2, p0));
      if (V3.len(n) < 1e-9) continue;
      n = V3.norm(n);
      const cen = [(p0[0] + p1[0] + p2[0]) / 3 - cx, (p0[1] + p1[1] + p2[1]) / 3 - cy, (p0[2] + p1[2] + p2[2]) / 3 - cz];
      if (V3.dot(n, cen) < 0) { const tmp = p1; p1 = p2; p2 = tmp; n = [-n[0], -n[1], -n[2]]; }
      const shade = opts.flatCol ? 1 : (0.86 + 0.28 * hashN(fi, seed, 3, 7));
      const c = tint(col, shade);
      const top = opts.moss ? smoothstep(0.25, 0.75, n[1] * 0.75 + 0.35 * (hashN(fi, seed, 9, 3) - 0.2)) : 0;
      const cc = opts.moss ? mixCol(c, opts.moss, top) : c;
      const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
      const uvOf = (p) => {
        if (ax >= ay && ax >= az) return [off[0] + (p[2] - cz) / s, off[1] + (p[1] - cy) / s];
        if (ay >= az) return [off[0] + (p[0] - cx) / s, off[1] + (p[2] - cz) / s];
        return [off[0] + (p[0] - cx) / s, off[1] + (p[1] - cy) / s];
      };
      const a = uvOf(p0), b = uvOf(p1), c2 = uvOf(p2);
      const i0 = this.vert(p0, n, a[0], a[1], cc, tile, em);
      const i1 = this.vert(p1, n, b[0], b[1], cc, tile, em);
      const i2 = this.vert(p2, n, c2[0], c2[1], cc, tile, em);
      this.I.push(i0, i1, i2);
    }
    return this;
  }
  // Gable roof, ridge along local Z, base at cy
  gable(cx, cy, cz, w, d, rise, overhang, tile, col, opts) {
    opts = opts || {};
    const rotY = opts.rotY || 0, th = opts.thick || 0.2;
    const hw = w / 2 + overhang, dd = d + 2 * overhang;
    const ang = Math.atan2(rise, hw), L = Math.hypot(hw, rise);
    const em = opts.emit || 0, scale = opts.uvScale || 2.5;
    const base = m4mul(m4translate(cx, cy, cz), rotY ? m4rotY(rotY) : m4id());
    this.push(m4mul(base, m4mul(m4translate(hw / 2, rise / 2, 0), m4rotZ(-ang))));
    this.box(0, 0, 0, L + 0.08, th, dd, tile, col, { uvScale: scale, emit: em, shade: false });
    this.pop();
    this.push(m4mul(base, m4mul(m4translate(-hw / 2, rise / 2, 0), m4rotZ(ang))));
    this.box(0, 0, 0, L + 0.08, th, dd, tile, tint(col, 0.92), { uvScale: scale, emit: em, shade: false });
    this.pop();
    this.push(base);
    this.box(0, rise + 0.05, 0, 0.32, 0.22, dd + 0.05, tile, tint(col, 1.08), { emit: em, shade: false });
    if (opts.gable !== false) {
      const gc = opts.gableCol || col, gt = opts.gableTile !== undefined ? opts.gableTile : TILE.WOOD;
      const zf = d / 2 - 0.02, zb = -d / 2 + 0.02;
      this.tri([-w / 2, 0, zf], [w / 2, 0, zf], [0, rise, zf], gc, gt, { uvScale: scale });
      this.tri([w / 2, 0, zb], [-w / 2, 0, zb], [0, rise, zb], gc, gt, { uvScale: scale });
    }
    this.pop();
    return this;
  }
}

// Box-beam from point a to b (square-ish cross section w x d)
function beam3(mb, a, b, w, d, tile, col, opts) {
  opts = opts || {};
  const dir = V3.sub(b, a), len = V3.len(dir);
  if (len < 1e-5) return;
  const yA = V3.scale(dir, 1 / len);
  let ref = Math.abs(yA[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  const xA = V3.norm(V3.cross(ref, yA));
  const zA = V3.cross(xA, yA);
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const M = m4mul(mb.M, m4basis(mid, xA, yA, zA));
  mb.push(m4basis(mid, xA, yA, zA));
  mb.box(0, 0, 0, w, len, d === undefined ? w : d, tile, col, opts);
  mb.pop();
  return M;
}

// ------------------------------- GPU upload --------------------------------
function _meshArrays(mb) {
  const vertexCount = mb.n;
  const data = new Float32Array(vertexCount * 13);
  for (let i = 0; i < vertexCount; i++) {
    const o = i * 13;
    data[o] = mb.P[i * 3]; data[o + 1] = mb.P[i * 3 + 1]; data[o + 2] = mb.P[i * 3 + 2];
    data[o + 3] = mb.N[i * 3]; data[o + 4] = mb.N[i * 3 + 1]; data[o + 5] = mb.N[i * 3 + 2];
    data[o + 6] = mb.U[i * 2]; data[o + 7] = mb.U[i * 2 + 1];
    data[o + 8] = mb.C[i * 3]; data[o + 9] = mb.C[i * 3 + 1]; data[o + 10] = mb.C[i * 3 + 2];
    data[o + 11] = mb.T[i]; data[o + 12] = mb.E[i];
  }
  return { data, indices: new Uint32Array(mb.I), vertexCount };
}
function _bindAttribs(stride) {
  const gl = R.gl;
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, stride, 24);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, stride, 32);
  gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 1, gl.FLOAT, false, stride, 44);
  gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 1, gl.FLOAT, false, stride, 48);
}
function uploadMesh(mb, opts) {
  const gl = R.gl; opts = opts || {};
  const { data, indices } = _meshArrays(mb);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, data, opts.dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
  _bindAttribs(13 * 4);
  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, vbo, ibo, count: indices.length, verts: mb.n, dynamic: !!opts.dynamic };
}
function makeDynamicMesh(capVerts, capIdx) {
  const gl = R.gl;
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, Math.max(1, capVerts) * 13 * 4, gl.DYNAMIC_DRAW);
  _bindAttribs(13 * 4);
  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, Math.max(1, capIdx) * 4, gl.DYNAMIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, vbo, ibo, count: 0, verts: 0, capVerts, capIdx, dynamic: true };
}
function uploadDynamicMesh(mb, mesh) {
  const gl = R.gl;
  if (mb.n === 0) { mesh.count = 0; mesh.verts = 0; return; }
  const { data, indices } = _meshArrays(mb);
  gl.bindVertexArray(mesh.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vbo);
  if (mesh.capVerts < mb.n) {
    gl.bufferData(gl.ARRAY_BUFFER, mb.n * 13 * 4 * 1.5, gl.DYNAMIC_DRAW);
    mesh.capVerts = Math.floor(mb.n * 1.5);
  }
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ibo);
  if (mesh.capIdx < indices.length) {
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices.length * 4 * 1.5, gl.DYNAMIC_DRAW);
    mesh.capIdx = Math.floor(indices.length * 1.5);
  }
  gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, indices);
  gl.bindVertexArray(null);
  mesh.count = indices.length;
  mesh.verts = mb.n;
}
function disposeMesh(m) {
  if (!m) return;
  const gl = R.gl;
  if (m.vao) gl.deleteVertexArray(m.vao);
  if (m.vbo) gl.deleteBuffer(m.vbo);
  if (m.ibo) gl.deleteBuffer(m.ibo);
}
