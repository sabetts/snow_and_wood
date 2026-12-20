// ---------------------------------------------------------------------------
// GLSL ES 3.00 shader sources
// ---------------------------------------------------------------------------
const SHADERS = {};

SHADERS.mainVS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec2 aUV;
layout(location=3) in vec3 aCol;
layout(location=4) in float aTile;
layout(location=5) in float aEmit;
uniform mat4 uVP;
uniform mat4 uModel;
flat out float vTile;
out vec3 vPos; out vec3 vNor; out vec2 vUV; out vec3 vCol; out float vEmit;
void main(){
  vec4 wp = uModel * vec4(aPos, 1.0);
  vPos = wp.xyz;
  vNor = mat3(uModel) * aNor;
  vUV = aUV; vCol = aCol; vTile = aTile; vEmit = aEmit;
  gl_Position = uVP * wp;
}`;

SHADERS.mainFS = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
flat in float vTile;
in vec3 vPos; in vec3 vNor; in vec2 vUV; in vec3 vCol; in float vEmit;
uniform sampler2D uAtlas;
uniform sampler2D uDetail;
uniform sampler2DShadow uShadow;
uniform sampler2DShadow uShadowDyn;
uniform mat4 uShadowMat;
uniform mat4 uShadowDynMat;
uniform vec3 uCamPos, uSunDir, uSunCol, uSkyCol, uGndCol, uFogCol;
uniform float uFogDens, uTime, uEmissiveBoost, uShadowOn, uShadowDynSize, uShadowSize;
uniform vec4 uLPos[4];
uniform vec3 uLCol[4];
uniform vec3 uCutPos;   // hero chest world position
uniform vec3 uCutInfo;  // xy = hero screen pixel, z = window radius in pixels
uniform float uCutOn;   // 1 for world shells that may occlude the hero
uniform float uStipple; // < 1 dithered fade for the hero rig when the camera is squeezed in
out vec4 outColor;

float ignNoise(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

float shadowAt(sampler2DShadow sm, mat4 mat, vec3 p, vec3 n, float ndl, float texel){
  vec4 sc = mat * vec4(p + n * 0.10, 1.0);
  vec3 proj = sc.xyz / sc.w * 0.5 + 0.5;
  if(proj.x < 0.0 || proj.x > 1.0 || proj.y < 0.0 || proj.y > 1.0 || proj.z > 1.0) return 1.0;
  float bias = 0.0008 + 0.0030 * (1.0 - ndl);
  float s = 0.0;
  for(int x=-1;x<=1;x++){
    for(int y=-1;y<=1;y++){
      vec2 off = vec2(float(x), float(y)) * texel;
      s += texture(sm, vec3(proj.xy + off, proj.z - bias));
    }
  }
  return s / 9.0;
}

void main(){
  if(uStipple < 0.995 && ignNoise(gl_FragCoord.xy + 7.0) > uStipple) discard;
  if(uCutOn > 0.5){
    vec2 q = (gl_FragCoord.xy - uCutInfo.xy) / max(uCutInfo.z, 1.0);
    float rr = length(q);
    if(rr < 1.0){
      // dissolve anything sitting between the camera and the hero inside a soft round window
      float dP = length(uCutPos - uCamPos), dF = length(vPos - uCamPos);
      if(dF < dP - 0.5){
        float cov = smoothstep(1.0, 0.42, rr);
        if(ignNoise(gl_FragCoord.xy) < cov) discard;
      }
    }
  }
  vec3 N = normalize(vNor);
  if(!gl_FrontFacing) N = -N;
  vec3 base;
  float tv = floor(vTile + 0.5);
  if(tv < -0.5){
    // terrain / vertex-painted geometry: colour * tiling gray detail.
    // vEmit carries snow cover (0..1) for terrain, softening grain and adding glints.
    float snowK = clamp(vEmit, 0.0, 1.0);
    float d1 = texture(uDetail, vUV * 0.21).r;
    float d2 = texture(uDetail, vUV * 0.67).r;
    float d3 = texture(uDetail, vUV * 1.9).r;
    float kBase = 0.74 + 0.36 * d1 + 0.18 * d2 + 0.12 * (d3 - 0.5);
    float kSnow = 0.86 + 0.17 * d1 + 0.07 * (d2 - 0.5);
    base = vCol * mix(kBase, kSnow, snowK);
    if(snowK > 0.05){
      vec2 cell = floor(vPos.xz * 26.0);
      float h = fract(sin(dot(cell, vec2(12.9898, 78.233)) + floor(uTime * 2.2) * 1.7) * 43758.5453);
      base += vec3(0.36, 0.4, 0.46) * step(0.994, h) * snowK * snowK;
    }
  } else {
    float colI = mod(tv, 4.0);
    float rowI = floor(tv / 4.0);
    vec2 f = clamp(fract(vUV), 0.012, 0.988);
    vec2 auv = (vec2(colI, rowI) + f) * 0.25;
    vec3 tex = textureGrad(uAtlas, auv, dFdx(vUV) * 0.25, dFdy(vUV) * 0.25).rgb;
    base = tex * vCol;
  }
  float ndl = max(dot(N, uSunDir), 0.0);
  float sh = 1.0;
  if(uShadowOn > 0.5){
    float s1 = shadowAt(uShadow, uShadowMat, vPos, N, ndl, 1.0 / uShadowSize * 1.35);
    float s2 = shadowAt(uShadowDyn, uShadowDynMat, vPos, N, ndl, 1.0 / uShadowDynSize * 1.15);
    sh = min(s1, s2);
  }
  vec3 hemi = mix(uGndCol, uSkyCol, N.y * 0.5 + 0.5);
  // snow / high-altitude cool bounce
  vec3 lit = base * (hemi + uSunCol * ndl * (0.22 + 0.78 * sh));
  // subtle warm rim from the sun side
  float rim = pow(1.0 - max(dot(N, normalize(uCamPos - vPos)), 0.0), 3.0) * max(dot(N, uSunDir) + 0.3, 0.0);
  lit += base * uSunCol * rim * 0.10;
  for(int i=0;i<4;i++){
    vec3 d = uLPos[i].xyz - vPos;
    float dist = length(d);
    float rad = max(uLPos[i].w, 0.01);
    float att = clamp(1.0 - dist / rad, 0.0, 1.0);
    att *= att;
    float nl = max(dot(N, d / max(dist, 0.001)) * 0.7 + 0.3, 0.0);
    lit += base * uLCol[i] * (nl * att);
  }
  if(tv > -0.5) lit += base * vEmit * (1.15 + uEmissiveBoost) + vCol * vEmit * 0.18;
  float dcam = length(vPos - uCamPos);
  float fog = 1.0 - exp(-max(dcam - 34.0, 0.0) * uFogDens);
  fog = clamp(fog, 0.0, 0.93);
  vec3 col = mix(lit, uFogCol, fog);
  col = col / (1.0 + col * 0.10);
  col = pow(max(col, 0.0), vec3(0.96));
  outColor = vec4(col, 1.0);
}`;

SHADERS.shadowVS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
uniform mat4 uLightVP;
uniform mat4 uModel;
void main(){ gl_Position = uLightVP * uModel * vec4(aPos, 1.0); }`;

SHADERS.shadowFS = `#version 300 es
precision highp float;
void main(){}`;

SHADERS.skyVS = `#version 300 es
precision highp float;
out vec2 vNdc;
void main(){
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0;
  vNdc = p; gl_Position = vec4(p, 1.0, 1.0);
}`;

SHADERS.skyFS = `#version 300 es
precision highp float;
in vec2 vNdc;
uniform mat4 uInvVP;
uniform vec3 uCamPos, uSunDir, uSunCol;
uniform float uTime;
out vec4 outColor;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), u.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float s = 0.0, a = 0.5;
  for(int i=0;i<5;i++){ s += a * vnoise(p); p = p * 2.03 + vec2(17.3, 9.1); a *= 0.5; }
  return s;
}
void main(){
  vec4 far = uInvVP * vec4(vNdc, 1.0, 1.0);
  vec3 dir = normalize(far.xyz / far.w - uCamPos);
  float y = dir.y;
  vec3 zenith = vec3(0.13, 0.30, 0.62);
  vec3 mid = vec3(0.36, 0.58, 0.86);
  vec3 horizon = vec3(0.89, 0.84, 0.78);
  float t = clamp(y, 0.0, 1.0);
  vec3 sky = mix(horizon, mid, smoothstep(0.0, 0.24, t));
  sky = mix(sky, zenith, smoothstep(0.18, 0.9, t));
  if(y < 0.0){
    vec3 below = mix(horizon, vec3(0.50, 0.62, 0.76), clamp(-y * 2.4, 0.0, 1.0));
    below = mix(below, vec3(0.30, 0.40, 0.56), smoothstep(0.25, 0.9, -y));
    sky = mix(horizon, below, smoothstep(0.0, 0.16, -y));
  }
  float sd = max(dot(dir, uSunDir), 0.0);
  sky += uSunCol * (pow(sd, 1100.0) * 3.2 + pow(sd, 48.0) * 0.34 + pow(sd, 5.0) * 0.15);
  if(y > 0.01){
    vec2 p = dir.xz / (dir.y + 0.12);
    float tm = uTime * 0.0055;
    float n = fbm(p * 0.44 + vec2(tm, tm * 0.35));
    float n2 = fbm(p * 1.18 - vec2(tm * 1.4, tm * 0.5) + 4.7);
    float c = smoothstep(0.50, 0.80, n * 0.72 + n2 * 0.38);
    float fade = smoothstep(0.01, 0.22, y);
    float lit = smoothstep(0.34, 0.86, n2);
    vec3 cloudCol = mix(vec3(0.72, 0.78, 0.88), vec3(1.0, 0.96, 0.90), lit);
    cloudCol += uSunCol * 0.13 * pow(sd, 3.0);
    sky = mix(sky, cloudCol, c * fade * 0.86);
  }
  float dth = (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;
  sky += dth;
  outColor = vec4(sky, 1.0);
}`;

SHADERS.waterVS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec2 aUV;
uniform mat4 uVP;
out vec3 vPos; out vec2 vUV;
void main(){ vPos = aPos; vUV = aUV; gl_Position = uVP * vec4(aPos, 1.0); }`;

SHADERS.waterFS = `#version 300 es
precision highp float;
in vec3 vPos; in vec2 vUV;
uniform vec3 uCamPos, uSunDir, uSunCol, uDeepCol, uShallowCol, uFogCol;
uniform float uTime, uFogDens;
out vec4 outColor;
void main(){
  vec2 wp = vPos.xz;
  float t = uTime;
  float warp = sin(wp.x * 0.9 + t * 0.8) * 0.5 + sin(wp.y * 1.2 - t * 0.6) * 0.5;
  float dx = cos(wp.x * 1.6 + warp + t * 1.1) * 0.10 + sin(wp.x * 3.7 - wp.y * 2.3 + t * 2.0) * 0.055;
  float dz = cos(wp.y * 2.0 + warp * 1.3 - t * 1.3) * 0.10 + cos(wp.x * 3.0 + wp.y * 3.2 + t * 1.6) * 0.055;
  vec3 N = normalize(vec3(dx, 1.0, dz));
  vec3 V = normalize(uCamPos - vPos);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  vec3 skyRef = mix(vec3(0.52, 0.72, 0.92), vec3(0.92, 0.88, 0.80), 0.42);
  float flow = 0.5 + 0.5 * sin(warp * 2.0 + length(vUV * 2.0 - 1.0) * 8.0 - t * 1.2);
  vec3 col = mix(uDeepCol, uShallowCol, flow * 0.55);
  col = mix(col, skyRef, fres * 0.62);
  vec3 H = normalize(V + uSunDir);
  float spec = pow(max(dot(N, H), 0.0), 140.0);
  col += uSunCol * spec * 0.9;
  float r = length(vUV * 2.0 - 1.0);
  float edge = smoothstep(1.0, 0.78, r);
  float ripple = 0.84 + 0.16 * sin(wp.x * 3.0 + wp.y * 2.4 + t * 2.0);
  float dcam = length(vPos - uCamPos);
  float fog = clamp(1.0 - exp(-max(dcam - 34.0, 0.0) * uFogDens), 0.0, 0.93);
  col = col / (1.0 + col * 0.10);
  col = mix(col, uFogCol, fog);
  outColor = vec4(col, 0.9 * ripple * edge);
}`;

SHADERS.partVS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec4 aCol;
layout(location=2) in float aSize;
layout(location=3) in float aSprite;
uniform mat4 uVP;
uniform float uViewH, uScale;
out vec4 vCol; out float vSprite;
void main(){
  vec4 clip = uVP * vec4(aPos, 1.0);
  gl_Position = clip;
  float d = max(clip.w, 0.1);
  gl_PointSize = clamp(aSize * uScale * uViewH / d, 0.0, 320.0);
  vCol = aCol; vSprite = aSprite;
}`;

SHADERS.partFS = `#version 300 es
precision highp float;
in vec4 vCol; in float vSprite;
uniform sampler2D uSprites;
out vec4 outColor;
void main(){
  float sx = mod(vSprite, 2.0);
  float sy = floor(vSprite / 2.0 + 0.001);
  vec2 cell = gl_PointCoord;
  cell.y = 1.0 - cell.y;
  vec2 uv = (vec2(sx, sy) + cell) * 0.5;
  float a = texture(uSprites, uv).r;
  float alpha = vCol.a * a;
  if(alpha < 0.003) discard;
  outColor = vec4(vCol.rgb, alpha);
}`;
