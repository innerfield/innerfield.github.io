// Innerfield splash: a crackled four-faced head built from the original image, a depth map and a crack map,
// surrounded by an extruded block layer, drifting math symbols and a dark teal sky.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const { smoothstep, degToRad } = THREE.MathUtils;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const motion = reduceMotion ? 0.15 : 1;
const small = window.innerWidth < 700;

const HEAD_H = 4.2;     // head height in world units
const DEPTH = 1.55;     // how far the face stands out of the plane at full depth
const ROT_RANGE = 0.6;  // how far the head turns with the mouse (radians)

// ---------- Renderer ----------
const canvas = document.getElementById('scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  document.documentElement.classList.add('no-webgl'); // the static fallback image stays up
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
camera.position.set(0, 0, 9);

// Start the image downloads now; the background, dust and symbols are built while they arrive.
const loadImage = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
const images = Promise.all(['assets/head.webp', 'assets/head-depth.webp', 'assets/head-crack.webp'].map(loadImage));
// the two link objects (image, depth) load alongside, but nothing waits on them
const linkImages = Promise.all(['link-crystal', 'link-crystal-depth', 'link-column', 'link-column-depth'].map((n) => loadImage(`assets/${n}.webp`)));

// ---------- Background: dark teal sky, slow clouds, backlit glow and rays behind the head, heat lightning ----------
const bgMat = new THREE.ShaderMaterial({
  depthWrite: false,
  depthTest: false,
  uniforms: {
    uTime: { value: 0 }, uAspect: { value: 1 }, uMouse: { value: new THREE.Vector2() }, uHeadR: { value: 0.25 },
    uFlash: { value: 0 }, uFlashPos: { value: new THREE.Vector2(0.4, 0.2) },
    uPulse: { value: 0 }, uRing: { value: new THREE.Vector2() }, // intro: breathing glow, and a ring of light (radius, strength)
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: /* glsl */ `
    varying vec2 vUv;
    uniform float uTime, uAspect, uHeadR, uFlash, uPulse;
    uniform vec2 uRing;
    uniform vec2 uMouse, uFlashPos;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
    }
    float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
    void main() {
      vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
      float t = uTime;
      vec3 deep = vec3(0.004, 0.010, 0.011);
      vec3 teal = vec3(0.05, 0.30, 0.29);
      vec3 hiTeal = vec3(0.45, 0.95, 0.88);
      // very soft tonal drift, a broad gradient lifted toward the upper centre, and large slow dark clouds
      vec3 col = deep + teal * 0.035 * noise(p * 1.1 + vec2(t * 0.015, -t * 0.01));
      col += teal * 0.17 * smoothstep(1.1, 0.0, length((p - vec2(0.0, 0.12)) * vec2(0.75, 1.0)));
      float cloud = smoothstep(0.38, 0.78, fbm(p * 1.3 + vec2(t * 0.012, t * 0.006) + 0.6 * fbm(p * 0.8 - t * 0.008)));
      col += mix(vec3(0.02, 0.06, 0.062), vec3(0.06, 0.16, 0.16), cloud) * cloud * 0.9;
      // heat lightning: now and then a patch of cloud lights up from inside (no bolts)
      if (uFlash > 0.001) {
        float fd = length((p - uFlashPos) * vec2(0.8, 1.0));
        float body = fbm(p * 2.6 + uFlashPos * 3.0 + 7.0);
        float lit = exp(-fd * fd / 0.09) * (0.35 + 1.3 * smoothstep(0.35, 0.8, body + cloud * 0.4));
        col += vec3(0.42, 0.72, 0.74) * uFlash * (lit * 0.7 + exp(-fd * 1.6) * 0.05);
      }
      // glow from behind the head, like a backlit eclipse
      vec2 c = p - uMouse * 0.03;
      float d = length(c * vec2(1.0, 0.85));
      float R = uHeadR;
      col += teal * exp(-pow(max(d - R * 0.7, 0.0) / (R * 0.7), 1.4) * 2.6) * 0.3;
      // shimmering rays from behind the silhouette, with twinkling glints along them
      float ang = atan(c.y, c.x);
      float rays = pow(noise(vec2(ang * 9.0, t * 0.35)), 3.0) * 0.8 + pow(noise(vec2(ang * 23.0 + 4.0, t * 0.9)), 6.0) * 1.4;
      float fall = smoothstep(R * 0.75, R * 1.05, d) * exp(-(d - R) / (R * 0.6));
      col += mix(teal, hiTeal, 0.3) * rays * fall * 0.15 * (1.0 + uRing.y * 1.5);
      // intro: the glow that breathes behind the placeholder (matched in the page's CSS), then a ring of light
      // spreading out from behind the head as the scene builds in
      col += vec3(0.063, 0.157, 0.151) * exp(-pow(d / (R * 1.3), 2.0)) * uPulse;
      col += vec3(0.10, 0.17, 0.17) * exp(-pow((d - uRing.x * R) / (R * 0.5), 2.0)) * uRing.y;
      vec2 g = vec2(ang * 40.0, d * 60.0);
      float cell = hash(floor(g));
      float tw = pow(max(0.0, sin(t * (1.5 + cell * 3.0) + cell * 40.0)), 24.0);
      col += hiTeal * smoothstep(0.35, 0.0, length(fract(g) - 0.5)) * step(0.9, cell) * tw * fall * rays * 1.6;
      // vignette + grain
      col *= smoothstep(1.25, 0.25, length(p * vec2(0.85, 1.0)));
      col += (hash(vUv * 1000.0 + fract(uTime)) - 0.5) * 0.012;
      // authored in sRGB; the composer works in linear
      gl_FragColor = vec4(pow(max(col, 0.0), vec3(2.2)), 1.0);
      #include <colorspace_fragment>
    }`,
});
const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
bg.frustumCulled = false;
bg.renderOrder = -10;
scene.add(bg);

// Heat lightning: every 10-25 s a soft double flicker inside the clouds. Two pulses per strike keeps it well under
// three flashes a second, and it's off for reduced-motion users.
let nextStrike = 6 + Math.random() * 8, strike = null;
const pulse = (x, w) => (x < 0 ? 0 : Math.exp(-x / w) * Math.min(1, x / 0.025));
function lightning(t) {
  if (reduceMotion) return 0;
  if (!strike && t >= nextStrike) {
    const ang = Math.random() * Math.PI * 2, r = 0.38 + Math.random() * 0.3;
    bgMat.uniforms.uFlashPos.value.set(Math.cos(ang) * r * 1.3, Math.sin(ang) * r * 0.8);
    strike = { t0: t, a: 0.7 + Math.random() * 0.3, b: 0.35 + Math.random() * 0.4, gap: 0.14 + Math.random() * 0.18 };
  }
  if (!strike) return 0;
  const dt = t - strike.t0;
  if (dt > strike.gap + 1.2) { strike = null; nextStrike = t + 10 + Math.random() * 15; return 0; }
  return strike.a * pulse(dt, 0.09) + strike.b * pulse(dt - strike.gap, 0.16);
}

// ---------- Dust ----------
const DUST = 600;
const dustPos = new Float32Array(DUST * 3);
for (let i = 0; i < DUST; i++) dustPos.set([(Math.random() - 0.5) * 14, (Math.random() - 0.5) * 9, -6 + Math.random() * 9], i * 3);
const dust = new THREE.Points(
  new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dustPos, 3)),
  new THREE.PointsMaterial({ color: 0x7fc9c0, size: 0.016, transparent: true, opacity: 0.55, depthWrite: false })
);
scene.add(dust);

// ---------- Math symbols drifting toward the viewer ----------
// The original site's stats set plus core machine-learning symbols:
// ∇ gradient, ∂ partial derivative, θ parameters, λ regularisation, η learning rate, ε error, μ mean, ∫ integral
const SYMBOLS = ['∑', 'Δ', 'π', 'σ', 'α', 'β', 'ŷ', '∇', '∂', 'θ', 'λ', 'η', 'ε', 'μ', '∫'];
const symTextures = SYMBOLS.map((ch) => {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  g.font = '900 92px "Times New Roman", Times, "STIX Two Math", "Cambria Math", Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fff';
  g.fillText(ch, 64, 70);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
});
const Z_FAR = -14, Z_NEAR = 7;
const symColors = [new THREE.Color(0.55, 0.62, 0.64), new THREE.Color(0.35, 0.62, 0.6), new THREE.Color(0.7, 0.72, 0.74)];
const symbols = [];
function placeSymbol(o, anywhere) {
  let x, y; // keep them out of the column directly in front of the face
  do { x = (Math.random() - 0.5) * 16; y = (Math.random() - 0.5) * 10; } while (Math.abs(x) < 2.2 && Math.abs(y) < 2.6);
  o.sprite.position.set(x, y, anywhere ? Z_FAR + Math.random() * (Z_NEAR - Z_FAR) : Z_FAR);
  o.sprite.scale.setScalar(0.28 + Math.random() * 0.4);
  o.speed = 1.6 + Math.random() * 1.8;
  o.spin = (Math.random() - 0.5) * 0.2;
  // peak opacity 12.5-37.5% as the eye sees it; blending is in linear light, so convert
  o.peak = Math.pow(0.125 + Math.random() * 0.25, 2.2);
}
for (let i = 0; i < (small ? 22 : 36); i++) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: symTextures[(Math.random() * SYMBOLS.length) | 0],
    color: symColors[i % symColors.length],
    transparent: true,
    depthWrite: false,
    opacity: 0,
  }));
  const o = { sprite };
  placeSymbol(o, true);
  symbols.push(o);
  scene.add(sprite);
}
function updateSymbols(dt, fade) {
  for (const o of symbols) {
    const sp = o.sprite;
    sp.position.z += o.speed * dt;
    if (sp.position.z > Z_NEAR) placeSymbol(o, false);
    const k = (sp.position.z - Z_FAR) / (Z_NEAR - Z_FAR); // 0 far .. 1 near
    sp.material.opacity = Math.min(1, k * 3) * Math.min(1, (1 - k) * 4) * o.peak * fade; // fade in from the depths, out near the camera
    sp.material.rotation += o.spin * dt;
  }
}

// ---------- Head ----------
// head.webp: colour + alpha. head-depth.webp: 12-bit depth (R = high byte, G = low bits), half resolution.
// head-crack.webp: R = crack lines, G = brightness around each crack, B = distance in from the outline.
const [colorImg, depthImg, crackImg] = await images;
const aspect = colorImg.width / colorImg.height;
const HEAD_W = HEAD_H * aspect;

const rig = new THREE.Group(); // head, bars and glints turn together
scene.add(rig);

const colorTex = new THREE.Texture(colorImg);
colorTex.colorSpace = THREE.SRGBColorSpace;
colorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
colorTex.needsUpdate = true;
const crackTex = new THREE.Texture(crackImg);
// no mipmaps: on small screens they average the hairline cracks away and the violet glow all but disappears
crackTex.generateMipmaps = false;
crackTex.minFilter = THREE.LinearFilter;
crackTex.needsUpdate = true;

// Pixels on the CPU: the full depth map (decoded to a half-float texture so the lighting has no banding),
// and small copies of all three images to place and colour the bars.
function pixels(img, w = img.width, h = img.height) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(img, 0, 0, w, h);
  return cx.getImageData(0, 0, w, h).data;
}
const depthTex = (() => {
  const { width: w, height: h } = depthImg, px = pixels(depthImg), data = new Uint16Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; // flip rows: DataTexture rows start at the bottom
    data[(h - 1 - y) * w + x] = THREE.DataUtils.toHalfFloat((px[i] + px[i + 1] / 255) / 255);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RedFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
})();
const SW = 256, SH = Math.round(256 / aspect);
const depthData = pixels(depthImg, SW, SH), colorData = pixels(colorImg, SW, SH), crackData = pixels(crackImg, SW, SH);

// block grid shared by the bars and the head's top/bottom dissolve
const CELLS_Y = small ? 46 : 62;
const CELLS_X = Math.round(CELLS_Y * aspect);
const EDGE = 0.6; // width of the top/bottom dissolve band, as a fraction of the 80px distance stored in the crack map

const headMat = new THREE.ShaderMaterial({
  uniforms: {
    uColor: { value: colorTex },
    uDepth: { value: depthTex },
    uCrack: { value: crackTex },
    uDepthScale: { value: DEPTH },
    uTexel: { value: new THREE.Vector2(1 / depthImg.width, 1 / depthImg.height) },
    uCrackTexel: { value: new THREE.Vector2(1 / crackImg.width, 1 / crackImg.height) },
    uSize: { value: new THREE.Vector2(HEAD_W, HEAD_H) },
    uRot: { value: new THREE.Matrix3() },
    uCells: { value: new THREE.Vector2(CELLS_X, CELLS_Y) },
    uEdge: { value: EDGE },
    uTime: { value: 0 },
    uFlash: { value: 0 },
    uLit: { value: 0 }, // intro: 0 = the flat photo, 1 = fully lit
    uDis: { value: 0 }, // intro: top/bottom dissolve amount
    uGlow: { value: 0 }, // intro: crack glow amount
    uRippleA: { value: new THREE.Vector3(0.3, 0.6, -2) },
    uRippleB: { value: new THREE.Vector3(0.7, 0.4, 4) },
  },
  vertexShader: /* glsl */ `
    uniform sampler2D uDepth;
    uniform float uDepthScale;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vec3 p = position + vec3(0.0, 0.0, texture2D(uDepth, uv).r * uDepthScale);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D uColor, uDepth, uCrack;
    uniform vec2 uTexel, uCrackTexel, uSize, uCells;
    uniform float uDepthScale, uEdge, uTime, uFlash, uLit, uDis, uGlow;
    uniform vec3 uRippleA, uRippleB;
    uniform mat3 uRot;
    varying vec2 vUv;
    float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vnoise(vec2 p) {
      vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y);
    }
    void main() {
      vec4 c = texture2D(uColor, vUv);
      if (c.a < 0.5) discard;
      // top and bottom of the head break up into the block grid (the side profiles stay crisp)
      vec2 cell = floor(vec2(vUv.x, 1.0 - vUv.y) * uCells);
      vec2 cuv = (cell + 0.5) / uCells; cuv.y = 1.0 - cuv.y;
      float edge = (1.0 - smoothstep(0.0, uEdge, texture2D(uCrack, cuv).b)) * smoothstep(0.24, 0.36, abs(cuv.y - 0.5)) * uDis;
      // each cell's threshold wanders slowly at its own pace, so blocks drift in and out over time
      float hv = 0.5 + 0.5 * sin(uTime * (0.25 + 0.5 * h21(cell + 5.0)) + h21(cell + 9.0) * 6.283);
      if (mix(h21(cell + 17.0), hv, 0.65) < edge * 0.7) discard;
      c.rgb *= 1.0 - 0.35 * edge;
      // surface normal from the depth map, turned with the head, so the lighting shifts as it turns
      const float K = 1.5; // tap distance in depth texels
      float dx = (texture2D(uDepth, vUv + vec2(uTexel.x * K, 0.0)).r - texture2D(uDepth, vUv - vec2(uTexel.x * K, 0.0)).r) * uDepthScale;
      float dy = (texture2D(uDepth, vUv + vec2(0.0, uTexel.y * K)).r - texture2D(uDepth, vUv - vec2(0.0, uTexel.y * K)).r) * uDepthScale;
      vec3 nw = normalize(uRot * normalize(vec3(-dx / (uSize.x * uTexel.x * 2.0 * K), -dy / (uSize.y * uTexel.y * 2.0 * K), 1.0)));
      float lambert = clamp(dot(nw, normalize(vec3(-0.35, 0.45, 0.85))), 0.0, 1.0);
      float rim = pow(1.0 - clamp(nw.z, 0.0, 1.0), 2.5);
      vec3 col = min(c.rgb * (0.55 + 0.45 * lambert) + vec3(0.75, 0.8, 0.82) * rim * 0.1, vec3(0.78));
      col = mix(c.rgb, col, uLit); // the intro starts from the photo exactly as the placeholder shows it
      // violet light seeping through the crackle in slow waves, strongest where the surface around it is lit
      vec2 ct = uCrackTexel * 1.2;
      float crack = max(max(texture2D(uCrack, vUv).r, texture2D(uCrack, vUv + vec2(ct.x, 0.0)).r), max(texture2D(uCrack, vUv - vec2(0.0, ct.y)).r, texture2D(uCrack, vUv + ct).r));
      crack = smoothstep(0.2, 0.75, crack);
      // two ripples, each spreading out from its own random point; a new point is picked every time one finishes
      vec2 asp = vec2(uSize.x / uSize.y, 1.0);
      float warp = (vnoise(vUv * 3.0 + uTime * 0.05) - 0.5) * 0.25;
      float band = 0.0;
      for (int i = 0; i < 2; i++) {
        vec3 o = i == 0 ? uRippleA : uRippleB; // xy = origin (uv), z = start time
        float r = (uTime - o.z) * 0.12;
        float d = length((vUv - o.xy) * asp) + warp;
        band = max(band, smoothstep(0.12, 0.0, abs(d - r)) * smoothstep(0.0, 0.12, r) * smoothstep(1.5, 1.1, r));
      }
      float flick = 0.7 + 0.3 * vnoise(vUv * 40.0 + uTime * 0.8);
      float lit = smoothstep(0.08, 0.7, texture2D(uCrack, vUv).g * (0.55 + 0.45 * lambert));
      col += vec3(0.6, 0.38, 1.0) * crack * band * 1.8 * flick * lit * uGlow;
      col += vec3(0.6, 0.85, 0.88) * (rim * 0.55 + 0.03) * uFlash; // lightning catches the edges of the head
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
});
const head = new THREE.Mesh(new THREE.PlaneGeometry(HEAD_W, HEAD_H, 320, Math.round(320 / aspect)), headMat);
rig.add(head);

// Crack-glow ripples: when one has spread across the head (r = 1.5 after 12.5 s), restart it from a new random point.
// The two are staggered so one is always on its way.
function updateRipples(t) {
  for (const u of [headMat.uniforms.uRippleA.value, headMat.uniforms.uRippleB.value]) {
    if ((t - u.z) * 0.12 > 1.5) u.set(0.2 + Math.random() * 0.6, 0.2 + Math.random() * 0.6, t);
  }
}

// ---------- Extruded block layer: the head image as a grid of square bars ----------
// Like the Photoshop extrude layer: each cell of the head becomes a bar in that cell's colour, fanning out from a
// vanishing point behind the head. A random handful keeps sliding out and springing back.
const cellW = HEAD_W / CELLS_X, cellH = HEAD_H / CELLS_Y;
const VANISH = 3.2; // distance of the vanishing point behind the head; smaller = wider fan
const zAxis = new THREE.Vector3(0, 0, 1);
const bars = [];
for (let cy = 0; cy < CELLS_Y; cy++) {
  for (let cx = 0; cx < CELLS_X; cx++) {
    // average colour, alpha, depth and outline distance over the cell
    const x0 = Math.floor((cx / CELLS_X) * SW), x1 = Math.max(x0 + 1, Math.floor(((cx + 1) / CELLS_X) * SW));
    const y0 = Math.floor((cy / CELLS_Y) * SH), y1 = Math.max(y0 + 1, Math.floor(((cy + 1) / CELLS_Y) * SH));
    let r = 0, a = 0, d = 0, ed = 0, n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = (y * SW + x) * 4;
      r += colorData[i]; a += colorData[i + 3]; d += depthData[i]; ed += crackData[i + 2]; n++;
    }
    if (a / n < 140) continue;
    const x = ((cx + 0.5) / CELLS_X - 0.5) * HEAD_W, y = (0.5 - (cy + 0.5) / CELLS_Y) * HEAD_H;
    const lum = r / n / 255, depth = d / n / 255;
    const rimness = 1 - depth; // 0 at the face centre, 1 at the silhouette
    // same band as the shader's top/bottom dissolve: bars there sit further forward to fill in
    const edgeBand = (1 - smoothstep(ed / n / 255, 0, EDGE)) * smoothstep(Math.abs(y / HEAD_H), 0.24, 0.36);
    const dir = new THREE.Vector3(x, y, VANISH).normalize();
    bars.push({
      x, y, dir,
      quat: new THREE.Quaternion().setFromUnitVectors(zAxis, dir),
      rest: depth * DEPTH * 0.5 + Math.pow(rimness, 5) * 0.16 + edgeBand * DEPTH * 0.12, // tip rests just inside the surface
      kick: 0.2 + Math.pow(rimness, 2), // face bars barely move, rim bars move the most
      len: 1.4 + rimness * 0.9,
      amp: 0.08 + Math.random() * 0.18,
      speed: 0.6 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      appear: 0.45 + Math.random() * 0.8, // intro: when this bar slides out of the surface
      burst: 0, // current shimmer push, springs back to 0
      burstVel: 0,
      // the head's tone curve (sRGB -> linear, x0.8), a small lift for the darkest cells, per-bar jitter like the PSD
      color: new THREE.Color().setScalar(Math.pow(lum + 0.22 * (1 - smoothstep(lum, 0, 0.38)), 2.2) * 0.8 * (0.55 + Math.random() * 0.8)),
    });
  }
}

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
boxGeo.translate(0, 0, -0.5); // the bar extends back from its tip, toward the vanishing point
{
  // front face full brightness, sides shaded, so each bar reads as a block
  const nrm = boxGeo.attributes.normal, cols = [];
  for (let i = 0; i < nrm.count; i++) {
    const nx = nrm.getX(i), ny = nrm.getY(i), nz = nrm.getZ(i);
    const k = nz > 0.5 ? 1.0 : ny > 0.5 ? 0.72 : nx < -0.5 ? 0.6 : nx > 0.5 ? 0.48 : ny < -0.5 ? 0.4 : 0.34;
    cols.push(k, k, k);
  }
  boxGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
}
const cubes = new THREE.InstancedMesh(boxGeo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), bars.length);
cubes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
bars.forEach((b, i) => cubes.setColorAt(i, b.color)); // creates the colour buffer before the first frame
rig.add(cubes);

const m4 = new THREE.Matrix4(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), c3 = new THREE.Color();
function updateCubes(t, dt, it, inflate) {
  // kick a random handful of bars out every frame; they spring back on their own
  const kicks = Math.max(1, Math.round(bars.length * 0.016 * motion));
  for (let k = 0; k < kicks; k++) {
    const b = bars[(Math.random() * bars.length) | 0];
    if (it > b.appear + 0.45) b.burstVel += (1.6 + Math.random() * 2.4) * b.kick;
  }
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    const grow = smoothstep(it, b.appear, b.appear + 0.45);
    if (grow === 0) { cubes.setMatrixAt(i, m4.makeScale(0, 0, 0)); continue; }
    b.burstVel += (-b.burst * 18 - b.burstVel * 4.5) * dt; // damped spring
    b.burst += b.burstVel * dt;
    const breathe = Math.sin(t * b.speed + b.phase) * b.amp;
    const out = (b.rest + breathe) * inflate + b.burst;
    p3.set(b.x, b.y, 0).addScaledVector(b.dir, out);
    const w = (1 + out / VANISH) * 0.98; // bars widen slightly as they come forward
    m4.compose(p3, b.quat, s3.set(cellW * w * grow, cellH * w * grow, b.len * grow));
    cubes.setMatrixAt(i, m4);
    cubes.setColorAt(i, c3.copy(b.color).multiplyScalar(1 + Math.max(0, b.burst) * 2.6 + Math.max(0, breathe) * 0.6)); // glow when pushed out
  }
  cubes.instanceMatrix.needsUpdate = true;
  cubes.instanceColor.needsUpdate = true;
}

// ---------- Glints: star sparkles at the tips of rim bars as they shoot out ----------
const GLINTS = 48;
const glintPos = new Float32Array(GLINTS * 3);
const glintAmt = new Float32Array(GLINTS);
const glintGeo = new THREE.BufferGeometry();
glintGeo.setAttribute('position', new THREE.BufferAttribute(glintPos, 3).setUsage(THREE.DynamicDrawUsage));
glintGeo.setAttribute('aAmt', new THREE.BufferAttribute(glintAmt, 1).setUsage(THREE.DynamicDrawUsage));
glintGeo.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(GLINTS).map(Math.random), 1));
const glintMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: { uTime: { value: 0 }, uScale: { value: 1 } },
  vertexShader: /* glsl */ `
    attribute float aAmt, aSeed;
    uniform float uScale;
    varying float vAmt, vSeed;
    void main() {
      vAmt = aAmt; vSeed = aSeed;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = uScale * (0.35 + aAmt) / -mv.z;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */ `
    uniform float uTime;
    varying float vAmt, vSeed;
    void main() {
      vec2 q = gl_PointCoord - 0.5;
      float rot = vSeed * 6.28 + uTime * 0.6;
      vec2 r = mat2(cos(rot), -sin(rot), sin(rot), cos(rot)) * q;
      float core = exp(-dot(q, q) * 160.0);
      float star = exp(-abs(r.x) * 90.0) * exp(-abs(r.y) * 7.0) + exp(-abs(r.y) * 90.0) * exp(-abs(r.x) * 7.0);
      float twinkle = 0.65 + 0.35 * sin(uTime * 14.0 + vSeed * 50.0);
      float a = (core * 1.4 + star * 0.8) * vAmt * twinkle;
      gl_FragColor = vec4(mix(vec3(0.82, 0.84, 0.86), vec3(1.0), core) * a, a);
    }`,
});
const glints = new THREE.Points(glintGeo, glintMat);
glints.frustumCulled = false;
rig.add(glints);
function updateGlints(t) {
  let n = 0;
  for (let i = 0; i < bars.length && n < GLINTS; i++) {
    const b = bars[i];
    if (b.burst < 0.12 || b.kick < 0.6) continue;
    p3.set(b.x, b.y, 0).addScaledVector(b.dir, b.rest + b.burst);
    glintPos.set([p3.x, p3.y, p3.z + 0.02], n * 3);
    glintAmt[n++] = Math.min(1, (b.burst - 0.12) * 2.2);
  }
  glintAmt.fill(0, n);
  glintGeo.attributes.position.needsUpdate = true;
  glintGeo.attributes.aAmt.needsUpdate = true;
  glintMat.uniforms.uTime.value = t;
}

// ---------- Links: Projects (a crystal cluster) and Consulting (a column) ----------
// Each is the generated image, raised into relief by a depth map baked from its 3D model, and lit like the head.
// The real <a> elements sit over them (positioned every frame), so they work with a keyboard and screen readers.
const LINK_DEFS = [
  { id: 'projects', relief: 0.57, h: 1.75,
    tint: new THREE.Color(1.0, 0.25, 0.85), sparkles: 26, sparkleCol: new THREE.Color(1.0, 0.75, 0.97), sat: 0.85, frags: 110, wireGain: 1, cells: 34, band: 0.85 },
  { id: 'consulting', relief: 0.17, h: 2.05,
    tint: new THREE.Color(1.0, 0.78, 0.45), sparkles: 8, sparkleCol: new THREE.Color(1.0, 0.9, 0.7), sat: 0.6, frags: 50, wireGain: 0.6, cells: 30, band: 0.85, hex: true }, // its outline breaks into hexagons rather than squares
];
const links = [];
const linkMat = (colorTex, depthTex, edgeTex, def, aspect) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: {
    uColor: { value: colorTex }, uDepth: { value: depthTex }, uRelief: { value: def.relief * def.h },
    uTexel: { value: new THREE.Vector2(1 / depthTex.image.width, 1 / depthTex.image.height) },
    uSize: { value: new THREE.Vector2() }, uRot: { value: new THREE.Matrix3() },
    uHover: { value: 0 }, uShow: { value: 0 }, uSat: { value: def.sat }, uTint: { value: def.tint }, uFlash: { value: 0 },
    uEdge: { value: edgeTex }, uCells: { value: new THREE.Vector2(Math.round(def.cells * aspect), def.cells) }, uBand: { value: def.band }, uMode: { value: def.hex ? 1 : 0 }, uTime: { value: 0 },
    uScan: { value: 1.2 }, uDir: { value: 1 }, // dematerialising: solid below this height (0..1), gone above it; uDir -1 flips it
  },
  vertexShader: /* glsl */ `
    uniform sampler2D uDepth;
    uniform float uRelief;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vec3 p = position + vec3(0.0, 0.0, texture2D(uDepth, uv).r * uRelief);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D uColor, uDepth, uEdge;
    uniform vec2 uTexel, uSize, uCells;
    uniform float uRelief, uHover, uShow, uSat, uFlash, uTime, uScan, uDir, uBand, uMode;
    uniform vec3 uTint;
    uniform mat3 uRot;
    varying vec2 vUv;
    float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main() {
      vec4 c = texture2D(uColor, vUv);
      if (c.a < 0.5) discard;
      // the outline breaks up into blocks, like the top and bottom of the head; each block comes and goes on its own
      vec2 cell = floor(vUv * uCells);
      if (uMode < 0.5) {
        float edge = 1.0 - smoothstep(0.0, uBand, texture2D(uEdge, (cell + 0.5) / uCells).b);
        float hv = 0.5 + 0.5 * sin(uTime * (0.25 + 0.5 * h21(cell + 5.0)) + h21(cell + 9.0) * 6.283);
        if (mix(h21(cell + 17.0), hv, 0.65) < edge * 0.8 * (1.0 - uHover)) discard; // selected: whole again, every block back in place
        c.rgb *= 1.0 - 0.3 * edge * (1.0 - uHover);
      } else {
        // hexagons: the same coming and going, on a honeycomb that suits the column's curves better than squares
        vec2 p = vUv * uCells;
        vec2 r = vec2(1.0, 1.732), hh = r * 0.5;
        vec2 ga = mod(p, r) - hh, gb = mod(p - hh, r) - hh;
        vec2 gv = dot(ga, ga) < dot(gb, gb) ? ga : gb;
        vec2 hc = p - gv; // the hexagon's centre
        vec2 huv = hc / uCells;
        float edge = 1.0 - smoothstep(0.0, uBand, texture2D(uEdge, huv).b);
        float hv = 0.5 + 0.5 * sin(uTime * (0.25 + 0.5 * h21(hc + 5.0)) + h21(hc + 9.0) * 6.283);
        if (mix(h21(hc + 17.0), hv, 0.65) < edge * 0.8 * (1.0 - uHover)) discard;
        // a fine dark seam between neighbouring hexagons near the edge makes the honeycomb read
        vec2 aq = abs(gv);
        float hd = max(aq.x, dot(aq, vec2(0.5, 0.866)));
        c.rgb *= 1.0 - (0.3 * edge + 0.35 * edge * smoothstep(0.42, 0.5, hd)) * (1.0 - uHover);
        cell = floor(huv * uCells);
      }
      // the dematerialise line: a ragged row of blocks, lit in the object's colour just below it
      float yy = (cell.y + 0.5) / uCells.y;
      float above = (uDir > 0.0 ? yy : 1.0 - yy) + (h21(cell + 31.0) - 0.5) * 0.07 - uScan;
      if (above > 0.0) discard;
      float seam = smoothstep(-0.07, 0.0, above) * step(uScan, 1.05);
      float dx = texture2D(uDepth, vUv + vec2(uTexel.x, 0.0)).r - texture2D(uDepth, vUv - vec2(uTexel.x, 0.0)).r;
      float dy = texture2D(uDepth, vUv + vec2(0.0, uTexel.y)).r - texture2D(uDepth, vUv - vec2(0.0, uTexel.y)).r;
      vec3 n = normalize(uRot * normalize(vec3(-dx * uRelief / (uSize.x * uTexel.x * 2.0), -dy * uRelief / (uSize.y * uTexel.y * 2.0), 1.0)));
      float lambert = clamp(dot(n, normalize(vec3(-0.35, 0.45, 0.85))), 0.0, 1.0);
      float rim = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.5);
      vec3 col = c.rgb * (0.5 + 0.5 * lambert);
      // at rest a little muted, so the head stays the focus; on hover the colour comes up and the edges catch its light
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, mix(uSat, 1.0, uHover)) * (0.62 + 0.28 * uHover);
      col += uTint * rim * (0.08 + 0.3 * uHover) + vec3(0.6, 0.85, 0.88) * (rim * 0.55 + 0.03) * uFlash;
      col += uTint * seam * 0.6;
      gl_FragColor = vec4(col, uShow);
      #include <colorspace_fragment>
    }`,
});
// sparkles: four-pointed stars that flare and fade at random points on the object, more of them on hover
const sparkleMat = (col) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uTime: { value: 0 }, uScale: { value: 1 }, uHover: { value: 0 }, uShow: { value: 0 }, uCol: { value: col } },
  vertexShader: /* glsl */ `
    attribute float aSeed;
    uniform float uScale, uTime, uHover;
    varying float vAmt, vSeed;
    void main() {
      vSeed = aSeed;
      // each one flares briefly on its own beat; hovering makes them come more often
      float ph = fract(uTime * (0.08 + 0.1 * aSeed) * (1.0 + 2.0 * uHover) + aSeed * 7.31);
      vAmt = smoothstep(0.0, 0.08, ph) * smoothstep(0.3, 0.08, ph);
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = uScale * (0.5 + 0.7 * aSeed) * vAmt / -mv.z;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */ `
    uniform float uTime, uShow;
    uniform vec3 uCol;
    varying float vAmt, vSeed;
    void main() {
      vec2 q = gl_PointCoord - 0.5;
      float rot = vSeed * 6.28 + uTime * 0.4;
      vec2 r = mat2(cos(rot), -sin(rot), sin(rot), cos(rot)) * q;
      float core = exp(-dot(q, q) * 160.0);
      float star = exp(-abs(r.x) * 90.0) * exp(-abs(r.y) * 7.0) + exp(-abs(r.y) * 90.0) * exp(-abs(r.x) * 7.0);
      float a = (core * 1.4 + star * 0.9) * vAmt * uShow;
      gl_FragColor = vec4(mix(uCol, vec3(1.0), core) * a, a);
    }`,
});
// the wireframe the objects dematerialise into: a clean low-poly model of the object, edges and vertex dots like a modelling program, glowing in the object's colour, shown above
// the dematerialise line (in the model's own height, before it spins)
const wireMat = (tint, dots) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uCol: { value: tint.clone().lerp(new THREE.Color(1, 1, 1), dots ? 0.7 : 0.35) }, uWire: { value: 0 }, uScan: { value: 1.2 }, uDir: { value: 1 }, uTime: { value: 0 }, uPx: { value: 1 } },
  vertexShader: /* glsl */ `
    attribute float aY; // 0 at the bottom of the model, 1 at the top
    uniform float uPx;
    varying float vY;
    void main() { vY = aY; gl_PointSize = 2.5 * uPx; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uCol;
    uniform float uWire, uScan, uDir, uTime;
    varying float vY;
    void main() {
      float d = (uDir > 0.0 ? vY : 1.0 - vY) - uScan;
      float a = smoothstep(-0.03, 0.02, d) * (0.5 + 1.4 * exp(-d * d / 0.002)); // brightest right at the line
      a *= 0.85 + 0.15 * sin(vY * 140.0 - uTime * 3.0); // faint travelling scanlines
      gl_FragColor = vec4(uCol * a * uWire, 1.0);
    }`,
});
// fragments: small square chips that flake off the outline and drift out into space, fading as they go
const fragMat = (hex) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  defines: hex ? { HEX: 1 } : {},
  uniforms: { uTime: { value: 0 }, uScale: { value: 1 }, uHover: { value: 0 }, uShow: { value: 0 }, uReach: { value: 0.4 }, uBurst: { value: 0 } },
  vertexShader: /* glsl */ `
    attribute vec3 aDir, aCol;
    attribute vec2 aSeed; // x: phase, y: size
    uniform float uScale, uTime, uHover, uReach, uBurst;
    varying vec3 vCol;
    varying float vA;
    void main() {
      float ph = fract(uTime * (0.05 + 0.06 * aSeed.y) + aSeed.x);
      vec3 p = position + aDir * ph * uReach * (1.0 + 0.6 * uHover + 1.5 * uBurst) + vec3(0.0, 0.0, ph * 0.12);
      vA = smoothstep(0.0, 0.08, ph) * pow(1.0 - ph, 1.6) * (0.7 + 0.8 * uBurst);
      vCol = aCol;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_PointSize = uScale * (0.45 + 0.55 * aSeed.y) * (1.0 - 0.4 * ph) / -mv.z;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */ `
    uniform float uHover, uShow;
    varying vec3 vCol;
    varying float vA;
    void main() {
      // a square chip, its top edge a touch brighter like the head's bars
      float k = gl_PointCoord.y < 0.25 ? 1.15 : 0.9;
      #ifdef HEX
        vec2 q = abs(gl_PointCoord - 0.5) * 2.0; // a hexagon chip, flat top and bottom
        if (max(q.x * 0.866 + q.y * 0.5, q.y) > 0.92) discard;
      #endif
      gl_FragColor = vec4(vCol * k * (0.62 + 0.45 * uHover), vA * uShow);
      #include <colorspace_fragment>
    }`,
});
function decodeDepth(img) {
  const { width: w, height: h } = img, px = pixels(img), data = new Uint16Array(w * h), cpu = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, v = (px[i] + px[i + 1] / 255) / 255;
    cpu[y * w + x] = v;
    data[(h - 1 - y) * w + x] = THREE.DataUtils.toHalfFloat(v);
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RedFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return { t, cpu, w, h };
}
const linkEls = Object.fromEntries([...document.querySelectorAll('.links a')].map((a) => [a.dataset.link, a]));
async function buildLinks() {
  const imgs = await linkImages; // in LINK_DEFS order: image, depth, image, depth
  const wires = await Promise.all(['crystal', 'column'].map((n) => fetch(`assets/link-${n}-wire.json`).then((r) => r.json())));
  for (const [k, def] of LINK_DEFS.entries()) {
    const img = imgs[k * 2], dimg = imgs[k * 2 + 1];
    const tex = new THREE.Texture(img);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); tex.needsUpdate = true;
    const dep = decodeDepth(dimg);
    const w = def.h * img.width / img.height;
    const group = new THREE.Group();
    const edgeTex = new THREE.Texture(dimg);
    edgeTex.generateMipmaps = false; edgeTex.minFilter = THREE.LinearFilter; edgeTex.needsUpdate = true;
    const mat = linkMat(tex, dep.t, edgeTex, def, img.width / img.height);
    mat.uniforms.uSize.value.set(w, def.h);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, def.h, 128, Math.round(128 * def.h / w)), mat);
    group.add(mesh);
    // sparkle spots: bright, coloured pixels of the image, placed on the relief surface
    const px = pixels(img), spots = [];
    for (let tries = 0; spots.length < def.sparkles && tries < 20000; tries++) {
      const x = (Math.random() * img.width) | 0, y = (Math.random() * img.height) | 0, i = (y * img.width + x) * 4;
      const [r, g, b, a] = [px[i], px[i + 1], px[i + 2], px[i + 3]];
      if (a < 250 || r + g + b < 420) continue;
      const d = dep.cpu[Math.min(dep.h - 1, (y * dep.h / img.height) | 0) * dep.w + Math.min(dep.w - 1, (x * dep.w / img.width) | 0)];
      spots.push((x / img.width - 0.5) * w, (0.5 - y / img.height) * def.h, d * def.relief * def.h + 0.03);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
    sg.setAttribute('aSeed', new THREE.Float32BufferAttribute(Array.from({ length: spots.length / 3 }, Math.random), 1));
    const sm = sparkleMat(def.sparkleCol);
    const sparkles = new THREE.Points(sg, sm);
    sparkles.frustumCulled = false;
    group.add(sparkles);
    // fragment sources: points just inside the outline, each with its outward direction and the image's colour there
    const dpx = pixels(dimg), DW = dimg.width, DH = dimg.height;
    const B = (x, y) => dpx[(Math.min(DH - 1, Math.max(0, y)) * DW + Math.min(DW - 1, Math.max(0, x))) * 4 + 2];
    const fp = [], fd = [], fc = [], fs = [];
    const NF = def.frags, cellW = def.h / def.cells;
    for (let tries = 0; fs.length < NF * 2 && tries < 40000; tries++) {
      const x = 1 + ((Math.random() * (DW - 2)) | 0), y = 1 + ((Math.random() * (DH - 2)) | 0), b = B(x, y);
      if (b === 0 || b > 70) continue;
      let gx = B(x + 1, y) - B(x - 1, y), gy = B(x, y + 1) - B(x, y - 1);
      const gl = Math.hypot(gx, gy); if (gl < 1) continue;
      gx /= gl; gy /= gl; // points inward; the chips go the other way
      const ix = Math.min(img.width - 1, (x / DW * img.width) | 0), iy = Math.min(img.height - 1, (y / DH * img.height) | 0), i = (iy * img.width + ix) * 4;
      if (px[i + 3] < 250) continue; // skip the soft fringe, whose colours are off
      const d = dep.cpu[y * dep.w + x];
      fp.push((x / DW - 0.5) * w, (0.5 - y / DH) * def.h, d * def.relief * def.h + 0.01);
      fd.push(-gx * (0.6 + Math.random() * 0.8), gy * (0.6 + Math.random() * 0.8), 0);
      c3.setRGB(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255, THREE.SRGBColorSpace);
      fc.push(c3.r, c3.g, c3.b);
      fs.push(Math.random(), Math.random());
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
    fg.setAttribute('aDir', new THREE.Float32BufferAttribute(fd, 3));
    fg.setAttribute('aCol', new THREE.Float32BufferAttribute(fc, 3));
    fg.setAttribute('aSeed', new THREE.Float32BufferAttribute(fs, 2));
    const fm = fragMat(def.hex);
    fm.cellW = cellW;
    const frags = new THREE.Points(fg, fm);
    frags.frustumCulled = false;
    group.add(frags);
    // hover: the head's extruded block layer in miniature. Each cell of the picture becomes a bar in its colour,
    // fanning back from the surface toward a vanishing point behind, so blocks stand out around the outline;
    // square bars for the crystal, hexagonal ones for the column
    const BC = 26, bnx = Math.round(BC * img.width / img.height), bcw = w / bnx, bch = def.h / BC, lb = [];
    for (let by = 0; by < BC; by++) for (let bx = 0; bx < bnx; bx++) {
      let r = 0, g = 0, bl = 0, a = 0, n = 0;
      const x0 = Math.floor(bx / bnx * img.width), x1 = Math.max(x0 + 1, Math.floor((bx + 1) / bnx * img.width));
      const y0 = Math.floor(by / BC * img.height), y1 = Math.max(y0 + 1, Math.floor((by + 1) / BC * img.height));
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * img.width + x) * 4; r += px[i]; g += px[i + 1]; bl += px[i + 2]; a += px[i + 3]; n++; }
      if (a / n < 90) continue;
      const cx = (bx + 0.5) / bnx, cyy = (by + 0.5) / BC;
      const rim = 1 - B((cx * DW) | 0, (cyy * DH) | 0) / 255; // 1 at the outline, 0 from 20 px in
      if (rim < 0.05) continue; // only the outline's blocks, like the head's rim
      const d = dep.cpu[Math.min(dep.h - 1, (cyy * dep.h) | 0) * dep.w + Math.min(dep.w - 1, (cx * dep.w) | 0)];
      const x = (cx - 0.5) * w, y = (0.5 - cyy) * def.h;
      const dir = new THREE.Vector3(-x, -y, def.h * 1.1).normalize(); // bars run back and outward, so they flare out around the outline
      const col = new THREE.Color().setRGB(r / n / 255, g / n / 255, bl / n / 255, THREE.SRGBColorSpace).multiplyScalar(0.55 + Math.random() * 0.5);
      lb.push({ x, y, z: d * def.relief * def.h - 0.02, dir, quat: new THREE.Quaternion().setFromUnitVectors(zAxis, dir),
        len: def.h * (0.12 + 0.22 * Math.random()), amp: 0.25 + Math.random() * 0.3, burst: 0, vel: 0, speed: 0.8 + Math.random() * 1.6, phase: Math.random() * 6.28, col });
    }
    let bgeo;
    if (def.hex) { bgeo = new THREE.CylinderGeometry(0.58, 0.58, 1, 6); bgeo.rotateX(Math.PI / 2); bgeo.translate(0, 0, -0.5); }
    else bgeo = boxGeo;
    if (def.hex) {
      const nrm = bgeo.attributes.normal, cols = [];
      for (let i = 0; i < nrm.count; i++) { const nx = nrm.getX(i), ny = nrm.getY(i), nz = nrm.getZ(i); const k = nz > 0.5 ? 1.0 : 0.62 + 0.25 * ny - 0.12 * nx; cols.push(k, k, k); }
      bgeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    }
    const blocks = new THREE.InstancedMesh(bgeo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), lb.length);
    blocks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    lb.forEach((b, i) => blocks.setColorAt(i, b.col));
    blocks.frustumCulled = false; blocks.visible = false; blocks.renderOrder = 0;
    blocks.userData = { lb, bcw, bch };
    group.add(blocks);
    // wireframe: segments quantised to int16 over the model's height, centred; fitted to the image's outline box
    const wd = wires[k], q = new Int16Array(Uint8Array.from(atob(wd.p), (ch) => ch.charCodeAt(0)).buffer);
    const oh = def.h * (1 - 12 / 512), sx = w * (1 - 12 / 512 * img.height / img.width) / wd.w, zc = def.relief * def.h * 0.5;
    const wp = new Float32Array(q.length), wy = new Float32Array(q.length / 3);
    for (let i = 0, j = 0; i < q.length; i += 3, j++) {
      wp[i] = q[i] / 32767 * sx; wp[i + 1] = q[i + 1] / 32767 * oh; wp[i + 2] = q[i + 2] / 32767 * oh;
      wy[j] = q[i + 1] / 32767 + 0.5;
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.BufferAttribute(wp, 3));
    wg.setAttribute('aY', new THREE.BufferAttribute(wy, 1));
    const wm = wireMat(def.tint);
    const wire = new THREE.LineSegments(wg, wm);
    wire.frustumCulled = false;
    const pq = new Int16Array(Uint8Array.from(atob(wd.pt), (ch) => ch.charCodeAt(0)).buffer);
    const pp = new Float32Array(pq.length), py = new Float32Array(pq.length / 3);
    for (let i = 0, j = 0; i < pq.length; i += 3, j++) {
      pp[i] = pq[i] / 32767 * sx; pp[i + 1] = pq[i + 1] / 32767 * oh; pp[i + 2] = pq[i + 2] / 32767 * oh;
      py[j] = pq[i + 1] / 32767 + 0.5;
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    dg.setAttribute('aY', new THREE.BufferAttribute(py, 1));
    const dm = wireMat(def.tint, true);
    const dots = new THREE.Points(dg, dm);
    dots.frustumCulled = false;
    // the model's own surface, drawn into depth only, hides the lines behind it so the wireframe reads cleanly
    const vq = new Int16Array(Uint8Array.from(atob(wd.v), (ch) => ch.charCodeAt(0)).buffer);
    const vp = new Float32Array(vq.length);
    for (let i = 0; i < vq.length; i += 3) { vp[i] = vq[i] / 32767 * sx; vp[i + 1] = vq[i + 1] / 32767 * oh; vp[i + 2] = vq[i + 2] / 32767 * oh; }
    const og = new THREE.BufferGeometry();
    og.setAttribute('position', new THREE.BufferAttribute(vp, 3));
    og.setIndex(new THREE.BufferAttribute(new Uint16Array(Uint8Array.from(atob(wd.i), (ch) => ch.charCodeAt(0)).buffer), 1));
    const occluder = new THREE.Mesh(og, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }));
    // drawn after the relief (so it never cuts into it) and before the lines
    mesh.renderOrder = 1; occluder.renderOrder = 2; wire.renderOrder = 3; dots.renderOrder = 3; frags.renderOrder = 4; sparkles.renderOrder = 4;
    occluder.frustumCulled = false;
    const wireSpin = new THREE.Group();
    wireSpin.position.z = zc;
    wireSpin.add(occluder, wire, dots);
    group.add(wireSpin);
    scene.add(group);
    const el = linkEls[def.id];
    const L = { idx: k, blocks, def, group, mesh, mat, sm, fm, wm, dm, wireSpin, cycle: { state: 'solid', t: 3 + Math.random() * 5, scan: 1.2, to: 0.5, dir: 1 }, el, w, hover: 0, hoverTarget: 0, show: 0, phase: Math.random() * 6.28 };
    if (el) {
      const on = () => { L.hoverTarget = 1; }, off = () => { L.hoverTarget = 0; };
      el.addEventListener('pointerenter', on); el.addEventListener('pointerleave', off);
      el.addEventListener('focus', on); el.addEventListener('blur', off);
    }
    links.push(L);
  }
  layoutLinks();
  await renderer.compileAsync(scene, camera).catch(() => {});
  links.ready = true;
  document.documentElement.classList.add('placed');
}
const linksBuilt = buildLinks().catch((e) => console.warn('links', e));

// Beside the head on wide and squarish screens, below it on tall ones. The camera steps back on narrower screens to
// make room (see viewHeight), and index.html sizes the placeholder head to match.
const LINK_SIDE_MIN_ASPECT = 0.85;
const viewHeight = (aspect) => (aspect >= 1.25 ? 6.6 : aspect >= LINK_SIDE_MIN_ASPECT ? 8.2 : Math.max(9.4, 4.4 / aspect));
function layoutLinks() {
  const tanHalf = Math.tan(degToRad(camera.fov) / 2), hh = camera.position.z * tanHalf, hw = hh * camera.aspect;
  const side = camera.aspect >= LINK_SIDE_MIN_ASPECT;
  const free = hw - HEAD_W / 2 - 0.35; // room beside the head and its bars
  // one scale for both, so the crystal and column keep their relative size
  const s = 0.72 * (side ? Math.min(1, (free - 0.15) / 1.5) : Math.min(1, (hh - HEAD_H / 2 - 0.4 - 0.35) / 2.05));
  for (const [k, L] of links.entries()) {
    const dir = k === 0 ? -1 : 1;
    L.scale = s;
    L.group.scale.setScalar(s);
    L.home = side
      ? new THREE.Vector3(dir * (HEAD_W / 2 + 0.35 + free / 2), -hh + 0.75 + 0.75, 0.2) // low in the free space either side
      : new THREE.Vector3(dir * Math.min(hw * 0.48, 1.6), -hh + 0.45 + 1.0 * s, 0.2);
  }
}
const v3 = new THREE.Vector3();
function updateLinks(t, dt, it, flash) {
  if (!links.ready) return;
  dt /= motion; // hover and fade-in run at full speed even with reduced motion
  const k = 1 - Math.exp(-dt * 8);
  const W = window.innerWidth, H = window.innerHeight;
  for (const L of links) {
    L.hover += (L.hoverTarget - L.hover) * k;
    L.show = Math.min(1, L.show + dt / 1.2 * (it > 1.2 ? 1 : 0));
    const show = L.show * L.show * (3 - 2 * L.show);
    // floating: a slow drift and tumble on a few unrelated rhythms
    const ph = L.phase;
    L.group.position.copy(L.home);
    L.group.position.x += Math.sin(t * 0.13 + ph * 2) * 0.06;
    L.group.position.y += Math.sin(t * 0.37 + ph) * 0.06;
    L.group.position.z += L.hover * 0.25;
    // they turn against the head, so whichever one the head turns to look at turns to face it
    L.group.rotation.set(
      current.y * 0.1 + Math.sin(t * 0.29 + ph) * 0.12, // kept small enough that the relief never shows a side the picture lacks
      -current.x * 0.35 + Math.sin(t * 0.21 + ph * 3) * 0.15,
      Math.sin(t * 0.17 + ph * 5) * 0.14);
    L.group.updateMatrixWorld();
    // dematerialise: every so often a line sweeps part of the way across (from the top or the bottom), leaving the
    // glowing wireframe behind it, holds a moment, and sweeps back. Hovering or focusing brings the solid object back.
    const cy = L.cycle;
    if (!reduceMotion && show >= 1) {
      cy.t -= dt;
      if (cy.state === 'solid') {
        if (!L.hoverTarget && cy.t <= 0) { cy.state = 'out'; cy.to = -0.12; cy.dir = Math.random() < 0.5 ? 1 : -1; }
      } else if (L.hoverTarget && cy.state !== 'in') cy.state = 'in';
      if (cy.state === 'out') { cy.scan -= dt * 1.32 / 0.9; if (cy.scan <= cy.to) { cy.scan = cy.to; cy.state = 'hold'; cy.t = 0.25; } }
      else if (cy.state === 'hold') { if (cy.t <= 0) cy.state = 'in'; }
      else if (cy.state === 'in') {
        cy.scan += dt * 1.32 / (L.hoverTarget ? 0.5 : 0.9);
        if (cy.scan >= 1.2) { cy.scan = 1.2; cy.state = 'solid'; cy.t = 8 + Math.random() * 7; }
      }
    }
    const moving = cy.state !== 'solid';
    // selection trace: starts at the bottom each time the pointer arrives, and climbs to the top in 0.6 s
    L.wireSpin.visible = moving;
    // hovered: the block layer slides out from behind the object, each bar breathing in and out on its own
    const bk = L.hover * show * smoothstep(cy.scan, 0.9, 1.2);
    L.blocks.visible = bk > 0.01;
    if (L.blocks.visible) {
      const { lb, bcw, bch } = L.blocks.userData;
      // like the head, a random few get kicked forward out of the surface every frame and spring back
      for (let k = 0; k < 2; k++) lb[(Math.random() * lb.length) | 0].vel += 1.5 + Math.random() * 2.5;
      const kd = Math.min(dt, 0.05);
      for (let i = 0; i < lb.length; i++) {
        const b = lb[i];
        b.vel += (-90 * b.burst - 9 * b.vel) * kd; b.burst += b.vel * kd;
        const len = b.len * bk * (1 + b.amp * Math.sin(t * b.speed + b.phase)), fwd = (b.burst * 0.06 - 0.06 * (1 - bk)) * L.def.h;
        p3.set(b.x, b.y, b.z).addScaledVector(b.dir, fwd);
        m4.compose(p3, b.quat, s3.set(bcw * 0.98, bch * 0.98, len));
        L.blocks.setMatrixAt(i, m4);
      }
      L.blocks.instanceMatrix.needsUpdate = true;
    }
    L.wm.uniforms.uScan.value = cy.scan; L.wm.uniforms.uDir.value = cy.dir; L.wm.uniforms.uTime.value = t;
    L.wm.uniforms.uWire.value = show * L.def.wireGain;
        for (const k of ['uScan', 'uDir', 'uTime', 'uWire']) L.dm.uniforms[k].value = L.wm.uniforms[k].value;
    L.dm.uniforms.uPx.value = renderer.getPixelRatio();
    const sweeping = (cy.state === 'out' || cy.state === 'in') && cy.scan < 1.1;
    L.burst = (L.burst || 0) + ((sweeping ? 1 : 0) - (L.burst || 0)) * (1 - Math.exp(-dt * 5));
    L.fm.uniforms.uBurst.value = L.burst;
    const u = L.mat.uniforms;
    u.uScan.value = cy.scan; u.uDir.value = cy.dir;
    u.uHover.value = L.hover; u.uShow.value = show; u.uFlash.value = flash;
    u.uRot.value.setFromMatrix4(L.mesh.matrixWorld);
    L.sm.uniforms.uTime.value = t; L.sm.uniforms.uHover.value = L.hover; L.sm.uniforms.uShow.value = show * smoothstep(cy.scan, 0.6, 1.1);
    L.sm.uniforms.uScale.value = renderer.getPixelRatio() * H * 0.5 * L.scale;
    u.uTime.value = t;
    const fu = L.fm.uniforms;
    fu.uTime.value = t; fu.uHover.value = L.hover; fu.uShow.value = show * (1 - 0.85 * L.hover); // selected: whole, so hardly any chips
    // chip size: one block of the edge grid, in pixels at this distance
    fu.uScale.value = renderer.getPixelRatio() * H / (2 * Math.tan(degToRad(camera.fov) / 2)) * L.fm.cellW * L.scale;
    // keep the real link over the object: its box on screen, plus room underneath for the label
    if (L.el) {
      const hw2 = L.w * L.scale / 2, hh2 = L.def.h * L.scale / 2;
      v3.set(L.home.x - hw2, L.home.y + hh2, L.home.z).project(camera);
      const x0 = (v3.x + 1) / 2 * W, y0 = (1 - v3.y) / 2 * H;
      v3.set(L.home.x + hw2, L.home.y - hh2, L.home.z).project(camera);
      const x1 = (v3.x + 1) / 2 * W, y1 = (1 - v3.y) / 2 * H;
      const st = L.el.style;
      st.transform = `translate(${x0.toFixed(1)}px, ${y0.toFixed(1)}px)`;
      st.width = `${(x1 - x0).toFixed(1)}px`; st.height = `${(y1 - y0).toFixed(1)}px`;
    }
  }
  if (it > 1.8) document.documentElement.classList.add('links-in');
}

// ---------- Post-processing glow ----------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.65, 0.5, 0.85);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------- Input ----------
const target = new THREE.Vector2(), current = new THREE.Vector2();
let lastInput = -1e9;
function onPointer(x, y) {
  target.set((x / window.innerWidth) * 2 - 1, -((y / window.innerHeight) * 2 - 1));
  lastInput = performance.now();
}
window.addEventListener('pointermove', (e) => onPointer(e.clientX, e.clientY), { passive: true });
window.addEventListener('touchmove', (e) => onPointer(e.touches[0].clientX, e.touches[0].clientY), { passive: true });

// ---------- Layout ----------
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  bloom.resolution.set(w, h);
  camera.aspect = w / h;
  // keep the head and its bars inside the frame on narrow screens
  const tanHalf = Math.tan(degToRad(camera.fov) / 2);
  // wide screens: the head fills 64% of the height with the links beside it; narrower ones step back to leave room
  // for the links underneath (index.html sizes the placeholder head to match)
  camera.position.z = viewHeight(camera.aspect) / 2 / tanHalf;
  camera.updateProjectionMatrix();
  bgMat.uniforms.uAspect.value = camera.aspect;
  bgMat.uniforms.uHeadR.value = HEAD_H / 2 / (camera.position.z * tanHalf) / 2; // head radius in screen units
  glintMat.uniforms.uScale.value = renderer.getPixelRatio() * h * 0.05;
  layoutLinks();
}
window.addEventListener('resize', resize);
resize();

// ---------- Loop ----------
// Intro: the page first shows a placeholder (the sky and a small copy of the head, sized to match the camera).
// The first frame here is that same picture, so the swap is invisible; then the head fills out into its depth,
// the bars slide out, the top and bottom break up, and the symbols, dust and violet glow fade up.
// The flat head starts 6% larger, the size the filled-out head appears to the eye once its centre comes forward,
// so the head doesn't seem to grow as it fills out. The placeholder in index.html uses the same factor.
const START_SCALE = 0.06;
const ease = (a, b, x) => { const k = smoothstep(x, a, b); return k * k * (3 - 2 * k); };
// same curve as the CSS: 1.6 s ease-in-out, alternating, between 35% and 100%
const glowWave = (s) => { const x = (s / 1.6) % 2, tri = x < 1 ? x : 2 - x; return 0.35 + 0.65 * tri * tri * (3 - 2 * tri); };
const seed = Math.random() * 100;
const swayDir = Math.random() < 0.5 ? -1 : 1; // each visit starts the bob and dust drift at a different point
let t0 = 0, lastT = 0;
function frame() {
  const now = performance.now();
  const it = reduceMotion ? 99 : (now - t0) / 1000; // intro clock, seconds since the scene appeared
  const t = ((now - t0) / 1000) * motion;
  const dt = Math.min(0.05, t - lastT);
  lastT = t;
  const inflate = ease(0.1, 1.6, it);
  // drift gently on its own when nobody is moving the mouse
  // it eases in over the first few seconds and sets off left or right at random, so the start is never a lurch
  if (now - lastInput > 3500) {
    const a = swayDir * smoothstep(t, 0, 7);
    target.set(Math.sin(t * 0.35) * 0.55 * a, Math.sin(t * 0.21) * 0.15 * a);
  }
  current.lerp(target, 0.045);
  // the flat head would turn like a paper cut-out, so turning only comes in as it fills out
  rig.rotation.set(-current.y * 0.14 * inflate, current.x * ROT_RANGE * inflate, 0);
  rig.position.y = (Math.sin(t * 0.6) * 0.75 + Math.sin(t * 0.23 + seed) * 0.25) * 0.04 * inflate;
  rig.scale.setScalar(1 + START_SCALE * (1 - inflate));
  rig.updateMatrixWorld();

  const flash = lightning(t);
  bgMat.uniforms.uTime.value = t;
  bgMat.uniforms.uFlash.value = flash;
  bgMat.uniforms.uMouse.value.copy(current).multiplyScalar(inflate);
  bgMat.uniforms.uPulse.value = (reduceMotion ? 0.6 : glowWave(pulse0 + it)) * (1 - ease(0.9, 2.3, it));
  const ring = smoothstep(it, 0.1, 1.9); // the ring sets off as the head starts to fill out
  bgMat.uniforms.uRing.value.set(1.25 + ring * 3.2, Math.sin(Math.PI * ring) * (1 - ring * 0.5));
  const hu = headMat.uniforms;
  hu.uTime.value = t;
  hu.uFlash.value = flash;
  hu.uDepthScale.value = DEPTH * inflate;
  hu.uLit.value = inflate;
  hu.uDis.value = ease(0.9, 2.2, it);
  hu.uGlow.value = ease(1.6, 3.0, it) * (small ? 1.4 : 1); // thinner lines on phones need a little more
  updateRipples(t);
  hu.uRot.value.setFromMatrix4(head.matrixWorld);
  const fade = ease(0.5, 2.4, it);
  dust.material.opacity = 0.55 * fade;
  dust.rotation.y = t * 0.01 + current.x * 0.05;
  dust.position.y = Math.sin(t * 0.02 + seed) * 0.5; // slow rise and fall, no jump back
  updateCubes(t, dt, it, inflate);
  updateGlints(t);
  updateSymbols(dt, fade);
  updateLinks(t, dt, it, flash);
  composer.render();
  requestAnimationFrame(frame);
}
// Compile the shaders off the main thread where the browser allows it, draw the first frame while the canvas is
// still hidden, and only then swap it in, so the hand-off never stutters.
[colorTex, depthTex, crackTex, ...symTextures].forEach((tx) => renderer.initTexture(tx)); // upload now, not mid-intro
await renderer.compileAsync(scene, camera).catch(() => {});
// pick up the placeholder glow's breathing exactly where the CSS animation is
const cssPulse = document.querySelector('.pulse')?.getAnimations?.()[0];
const pulse0 = cssPulse && cssPulse.currentTime != null ? cssPulse.currentTime / 1000 : 0;
t0 = performance.now();
frame();
requestAnimationFrame(() => document.documentElement.classList.add('ready'));
