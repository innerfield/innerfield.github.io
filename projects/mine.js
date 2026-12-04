// Projects page: the cavern, the archway halves, the chest and the key on the pillar. The loot screen is loot.js.
(() => {
  const BW = 1670, BH = 941;           // the cavern image
  const HW = 835, FH = 941;            // each half of the archway
  const SH_A = 410, SH_P = 72;         // the repeatable stretch of each pillar's shaft (one carved diamond)
  const KP = { src: 'l', x: 175, y: 595, w: 60, h: 115, gem: [204, 641.5], tip: [204, 682] };   // the key inlaid in the pillar's upper diamond (frame px)
  const KEY_SIZE = 0.32 * 760 / 520;   // key-picture px per chest px: the loose key is about a third of the chest's width
  const CH = { w: 760, h: 577, hole: [380, 344], base: 567 };            // chest images: keyhole, and the base line
  const PILLAR = 245;                  // width of a pillar, sides included, in frame pixels
  // Phones held upright get their own archway: one tall frame (Gil's portrait picture) fitted to the window's width.
  // Its pillars are lengthened or shortened between rows P_A and P_B to match the window's height.
  const PW = 941, PH = 1672, P_A = 300, P_B = 1040, P_CX = 16, P_OV = 6;   // P_CX: rock cropped off each side; P_OV: overhang for the sway
  const P_FRONT = 1542;                // down to this row the lower frame stands in front of the chest (below it is floor)
  const PKP = { src: 'pk', x: 133.4, y: 288, w: 42, h: 97.7, gem: [154, 307.6], tip: [154, 385.3] };   // there the key hangs from the left lantern, clear of the screen's edge
  const q = new URLSearchParams(location.search);
  const FREEZE = q.has('freeze');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const img = src => { const i = new Image(); i.src = src; return i; };

  const A = {
    cavern: img('assets/cavern.webp'), crystals: img('assets/cavern-crystals.webp'), falls: img('assets/falls.png'),
    kp: img('assets/key-pillar.webp'), cc: img('assets/chest-closed.webp'), co: img('assets/chest-open.webp'), hd: img('assets/keyhole-disc.webp'),
    kh: img('assets/key-hang.webp'), kt: img('assets/key-drag.webp'), ksd: img('assets/key-lock.webp'), kl: img('assets/keyhole-light.webp'),
  };
  $('chestClosed').src = A.cc.src; $('chestOpen').src = A.co.src; $('keyHang').src = A.kh.src; $('keyTilt').src = A.kt.src; $('keySide').src = A.ksd.src; $('keyLight').src = A.kl.src; $('holeDisc').src = A.hd.src;
  $('cavern').src = A.cavern.src;
  // the archway's pictures are loaded for the shape the window has now; the other set only if the window changes shape
  const SETS = {
    land: { fl: 'frame-l', fr: 'frame-r', sl: 'shaft-l', sr: 'shaft-r', cl: 'crystals-l', cr: 'crystals-r', ffl: 'front-l', ffr: 'front-r' },
    port: { pf: 'frame-p', pc: 'crystals-p' },
  };
  const setReady = {};
  function loadSet(name) {
    if (!setReady[name]) { const ims = Object.entries(SETS[name]).map(([k, f]) => A[k] = img('assets/' + f + '.webp'));
      setReady[name] = Promise.all(ims.map(i => i.decode().catch(() => {}))).then(() => { setReady[name] = true; }); }
    return setReady[name];
  }
  // upright and narrow enough that the portrait frame fits without squeezing its pillars much
  const wantPort = () => innerWidth < innerHeight && innerWidth / innerHeight < 0.66;

  const cave = $('cave'), halves = [$('halfL'), $('halfR')], fronts = [$('frontL'), $('frontR')];
  const FRONT_TOP = 560;               // the front layers start at this frame row
  const OV = 22;   // the halves reach a little past the window edges, so the parallax never shows a gap

  // ---------- layout ----------
  // The two halves of the archway are scaled so a pillar takes at most about a fifth of the window's width.
  // On tall windows that leaves them short, so each pillar's shaft is lengthened by repeating a carved diamond
  // until the archway reaches the top. The cavern behind is scaled to fill whatever opening is left.
  let L = { fs: 1, n: 0, sb: 1, bx: 0, by: 0 }, K = KP;   // K: where the key hangs in the current archway
  const pY = y => y < P_A ? y : y < P_B ? P_A + (y - P_A) * L.k : y + L.ext;   // a row of the portrait frame, after its pillars are lengthened
  function layout() {
    const vw = innerWidth, vh = innerHeight, port = wantPort();
    if (ready && setReady[port ? 'port' : 'land'] !== true) { loadSet(port ? 'port' : 'land').then(layout); return; }
    const s = (vh + 10) / FH;
    let fs = Math.min(s, 0.21 * vw / PILLAR), n = 0;
    if (fs < s) { n = Math.ceil(((vh + 10) / fs - FH) / SH_P); fs = (vh + 10) / (FH + n * SH_P); }
    const fh = FH + n * SH_P;
    // the cavern must fill the opening between the pillars, and the window, with a margin for the parallax
    const open = port ? vw : vw - 2 * (186 * fs - OV);
    const sb = Math.max((vh + 30) / BH, (vw + 40) / BW, open / BW * 1.02, s);
    const focus = vw < vh ? 0.6 : 0.5;              // on phones, centre a little to the right, on the waterfalls
    const bx = clamp(vw / 2 - BW * sb * focus, vw + 20 - BW * sb, -20);
    const by = vh + 15 - BH * sb;                     // floor on the floor
    L = { fs, n, fh, sb, bx, by, vw, vh, port };
    K = port ? PKP : KP;
    if (port) {   // one frame across the whole window; the right-hand elements rest
      const ps = (vw + 2 * P_OV) / (PW - 2 * P_CX), ph = Math.round((vh + 14) / ps);
      Object.assign(L, { ps, ph, ext: ph - PH, k: 1 + (ph - PH) / (P_B - P_A), pl: -P_OV - P_CX * ps, pt: vh + 10 - ph * ps });
    }
    [...halves, ...fronts].forEach((h, j) => { const i = j % 2;
      h.style.display = port && i ? 'none' : '';
      h.style.width = (port ? PW * L.ps : HW * fs) + 'px'; h.style.height = (port ? L.ph * L.ps : fh * fs) + 'px';
      h.style.left = i ? 'auto' : (port ? L.pl : -OV) + 'px'; h.style.right = i ? -OV + 'px' : 'auto';
    });
    // the chest keeps its proportion to the archway around it (about one and two-thirds of a pillar's width), whatever
    // the window's shape; under the thin portrait archway it takes half the window's width
    const narrow = vw < 600;                          // on phones it sits above the Back to Home button
    const wide = 1 + 0.4 * clamp((vw / vh - 1.9) / 1.1);   // on very wide, short windows it would look lost: up to 40% larger
    const cw = port ? Math.min(0.5 * vw, 0.4 * vh) : Math.min(410 * fs * wide, 0.66 * vw, 0.62 * vh, 620);
    const cbase = port ? vh - 60 : narrow ? vh - 80 : vh * 0.965;
    document.documentElement.classList.toggle('port', port);
    L.cw = cw; L.cbase = cbase;
    for (const k of ['keyHang', 'keyTilt', 'keySide']) $(k).style.width = SPR_W[k] + 'px';
    buildHalves();
  }

  // draw each half at its native resolution with the shaft lengthened by n repeats
  // the portrait frame (or a picture of it at another size, such as the half-size crystals) drawn with its pillars lengthened
  function drawPortrait(c, im, s) {
    const r = im.width / PW, cut = [0, P_A, P_B, PH];
    for (let i = 0; i < 3; i++) { const a = cut[i], b = cut[i + 1], ya = pY(a), yb = i === 2 ? L.ph : pY(b);
      c.drawImage(im, 0, a * r, im.width, (b - a) * r, 0, ya * s, PW * s, (yb - ya) * s); }
  }
  function buildPortrait() {
    const { ph } = L, base = halves[0].querySelector('.base'), fb = fronts[0].querySelector('.base');
    for (const cv of [base, fb]) if (cv.width !== PW || cv.height !== ph) { cv.width = PW; cv.height = ph; }
    const c = base.getContext('2d'); c.clearRect(0, 0, PW, ph); drawPortrait(c, A.pf, 1);
    // in front of the chest: the pedestals, rocks and crystals, down to where the floor begins
    const f = fb.getContext('2d'); f.clearRect(0, 0, PW, ph);
    f.save(); f.beginPath(); f.rect(0, pY(P_B), PW, pY(P_FRONT) - pY(P_B)); f.clip(); drawPortrait(f, A.pf, 1); f.restore();
    if (keyState.home) for (const g of [c, f]) g.drawImage(A.kh, PKP.x, PKP.y, PKP.w, PKP.h);
    const g = fronts[0].querySelector('.glow'); g.width = Math.ceil(PW / 2); g.height = Math.ceil(ph / 2);
  }
  function buildHalves() {
    if (!ready) return;
    if (L.port) return buildPortrait();
    const { n, fh } = L;
    [[A.fl, A.sl, A.cl], [A.fr, A.sr, A.cr]].forEach(([fi, si, ci], k) => {
      const base = halves[k].querySelector('.base');
      if (base.height !== fh || base.width !== HW) { base.width = HW; base.height = fh; }
      const c = base.getContext('2d'); c.clearRect(0, 0, HW, fh);
      c.drawImage(fi, 0, 0, HW, SH_A, 0, 0, HW, SH_A);
      for (let i = 0; i < n; i++) c.drawImage(si, 0, SH_A + i * SH_P);
      c.drawImage(fi, 0, SH_A, HW, FH - SH_A, 0, SH_A + n * SH_P, HW, FH - SH_A);
      if (k === 0) {                                                       // the key inlaid in the upper diamond
        if (keyState.home) c.drawImage(A.kp, KP.x, KP.y + n * SH_P, KP.w, KP.h);
      }
      const fb = fronts[k].querySelector('.base');
      if (fb.height !== fh || fb.width !== HW) { fb.width = HW; fb.height = fh; }
      const fc2 = fb.getContext('2d'); fc2.clearRect(0, 0, HW, fh); fc2.drawImage(k ? A.ffr : A.ffl, 0, FRONT_TOP + n * SH_P);
      if (k === 0 && keyState.home) fc2.drawImage(A.kp, KP.x, KP.y + n * SH_P, KP.w, KP.h);   // the pillar's key belongs to the front too
      const g = fronts[k].querySelector('.glow'); g.width = HW / 2; g.height = Math.ceil(fh / 2);
      fronts[k].glowShift = n * SH_P / 2;   // how far the lower half of the frame moved down
    });
  }

  // ---------- the cavern's lights: lanterns and candles along the bridges ----------
  const LR = [479,57,2,1165,153,8,1150,155,16,1162,155,2,1135,159,28,1120,166,2,1122,167,4,1094,173,3,1096,177,2,853,192,2,913,192,6,960,198,5,682,218,18,729,227,4,262,232,16,685,231,2,805,233,19,1423,236,34,255,240,7,262,240,16,1416,242,2,250,245,2,1436,245,3,263,247,3,837,247,6,1432,247,2,834,249,2,836,251,4,1436,251,3,1184,282,40,1204,280,10,1225,281,2,1224,283,2,1175,287,17,1184,285,7,1228,284,3,339,289,11,1167,289,33,364,299,24,245,299,3,264,305,2,1030,308,29,248,314,40,974,314,40,258,317,29,265,321,40,1037,312,2,1039,312,2,238,316,15,1001,315,4,1025,315,5,1428,323,40,927,317,4,925,320,8,950,319,3,961,320,4,250,321,2,917,321,2,979,323,2,1411,328,38,248,325,22,1446,326,9,264,330,12,1431,332,16,245,333,3,1329,355,40,347,358,40,1319,358,25,980,356,3,337,358,7,1342,359,3,1312,363,9,357,364,12,343,366,8,1328,366,8,245,379,40,260,381,40,1435,393,40,1416,391,40,1137,387,13,261,386,2,267,390,7,1093,391,31,1177,389,25,263,390,7,233,390,2,239,392,7,247,390,4,260,390,2,1106,396,32,234,398,11,247,396,2,1091,397,3,1115,397,3,1176,397,4,1180,396,5,1065,401,19,1112,399,3,1384,407,40,1106,404,13,1114,402,2,233,405,5,1098,404,2,1101,404,3,1110,405,4,1406,405,3,1445,411,11,339,424,40,1033,418,40,1042,414,4,1332,426,40,1398,415,22,1437,416,15,354,429,40,1318,429,40,1405,421,12,1445,418,4,1399,422,8,1007,427,23,1393,425,7,1350,427,3,1375,430,3,1399,430,6,1404,428,5,1393,432,2,326,434,2,343,434,3,330,436,2,389,442,40,1277,439,37,1375,437,3,343,441,3,1322,440,2,1337,442,9,347,443,4,1333,444,10,351,445,3,1326,446,9,1281,448,35,355,448,2,1298,449,2,351,451,3,381,451,6,1291,451,4,1295,450,2,1333,451,4,1306,453,4,1327,452,2,376,455,2,1281,457,7,1301,454,3,1291,457,2,1296,456,2,1255,459,6,1306,460,6,1300,461,3,1454,460,10,1296,462,2,1256,465,2,240,467,2,1224,475,4,285,487,2,253,489,7,277,489,3,259,498,40,285,501,40,1409,495,3,1429,505,40,276,502,40,1417,508,40,242,502,8,272,502,3,253,504,4,1406,505,6,1440,509,40,1401,511,36,252,508,3,1434,512,8,251,511,4,256,511,7,288,512,15,1409,512,14,1450,512,10,277,513,14,288,516,13,1405,514,2,252,516,2,1431,520,26,277,521,2,1398,520,3,289,523,2,1431,523,2,276,524,2,1404,524,4,1434,526,5,287,526,5,1297,527,2,1297,538,40,1434,529,5,376,532,12,1407,531,4,1283,540,40,1172,539,10,1176,539,17,392,540,5,381,541,12,1274,544,8,1200,544,2,1296,548,21,1284,549,5,1296,554,2,1483,568,40,1072,566,14,1478,570,9,1076,568,2,1492,569,3,1487,577,4,1434,592,40,1482,584,2,1452,588,8,1411,593,23,1466,591,2,1404,594,8,1461,592,4,1443,595,5,248,601,3,1446,602,5,1433,604,13,1440,603,8,333,611,40,1414,607,8,1420,606,2,1446,610,4,1323,611,4,1433,612,10,1440,611,8,310,613,2,1415,614,7,1323,614,2,1420,614,3,268,617,2,310,617,3,1297,618,4,320,619,17,459,621,21,290,621,5,295,621,2,345,622,19,380,628,40,285,626,13,315,625,9,341,632,40,1299,622,3,268,625,4,310,628,21,320,626,11,324,626,9,357,625,2,1300,630,40,290,628,4,460,627,7,345,628,3,296,631,10,320,632,38,371,631,4,375,631,5,426,630,3,460,630,13,396,634,2,475,635,4,372,638,12,461,639,11,367,638,3,399,640,10,1270,641,2,1274,651,40,386,642,2,283,644,2,445,646,2,1258,657,40,344,660,2,353,663,3,1186,668,29,1227,667,24,1266,667,4,1248,668,3,1207,671,3,1140,673,11,1184,680,40,1214,672,2,1251,674,4,1226,678,12,1241,676,4,1246,675,7,1250,681,27,1241,683,5,1192,685,2,388,693,40,375,692,40,454,700,12,1173,726,11,1147,740,40,1133,741,8,460,780,40,563,782,2,486,786,12,474,792,25,482,798,3,457,800,6,478,798,2,502,802,22,472,800,2,472,804,4,478,805,2,481,805,3,525,812,21,513,813,3,518,817,2];
  const lights = [];
  for (let i = 0; i < LR.length; i += 3) lights.push({ x: LR[i] / 2, y: LR[i + 1] / 2, s: 3 + Math.min(LR[i + 2], 30) / 6, ph: Math.random() * 6.28, sp: 4 + Math.random() * 6 });
  const spr = (c0, c1) => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, c0); r.addColorStop(0.35, c1); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 32, 32); return c; };
  const WARM = spr('rgba(255,236,190,1)', 'rgba(255,170,80,.4)');
  const PINK = spr('rgba(255,200,240,1)', 'rgba(255,60,200,.35)');

  // ---------- mist: a soft noise texture drifting low across the cavern ----------
  const mist = (() => {
    const W = 256, H = 64, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H);
    const rnd = []; for (let i = 0; i < 16 * 4; i++) rnd.push(Math.random());
    const val = (x, y) => { // a few octaves of smooth value noise that wraps in x
      let v = 0, a = 0.5;
      for (let o = 0; o < 4; o++) {
        const f = 4 << o, gx = x * f / W, gy = y * f / W, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy;
        const h = (i, j) => { const k = ((((i % f) + f) % f) * 7 + j * 13 + o * 31) % rnd.length; return rnd[k]; };
        const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
        v += a * ((h(ix, iy) * (1 - sx) + h(ix + 1, iy) * sx) * (1 - sy) + (h(ix, iy + 1) * (1 - sx) + h(ix + 1, iy + 1) * sx) * sy); a *= 0.5;
      }
      return v;
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = Math.max(0, val(x, y) - 0.35) * 1.6, i = (y * W + x) * 4, edge = Math.sin(Math.PI * y / (H - 1));
      im.data[i] = 205; im.data[i + 1] = 170; im.data[i + 2] = 235; im.data[i + 3] = 255 * Math.min(1, v) * edge;
    }
    g.putImageData(im, 0, 0); return c;
  })();

  // ---------- waterfalls: streaks scrolling down inside the falls ----------
  const FX0 = 1060, FY0 = 290, FW = 170, FHh = 440;
  const fallsC = $('falls'); fallsC.width = FW; fallsC.height = FHh;
  fallsC.style.left = FX0 + 'px'; fallsC.style.top = FY0 + 'px'; fallsC.style.width = FW + 'px'; fallsC.style.height = FHh + 'px';
  const fc = fallsC.getContext('2d');
  const streaks = (() => { const c = document.createElement('canvas'); c.width = FW; c.height = 96; const g = c.getContext('2d');
    for (let i = 0; i < 520; i++) { const x = Math.random() * FW, y = Math.random() * 96, l = 5 + Math.random() * 18;
      const gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(240,235,255,${0.3 + Math.random() * 0.5})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x, y, 0.8 + Math.random(), l); if (y + l > 96) g.fillRect(x, y - 96, 1, l); }
    return c; })();
  function paintFalls(t) {
    fc.globalCompositeOperation = 'source-over'; fc.clearRect(0, 0, FW, FHh);
    const off = (t * 55) % 96;
    fc.globalAlpha = 1;
    for (let y = -96 + off; y < FHh; y += 96) fc.drawImage(streaks, 0, y);
    fc.globalCompositeOperation = 'destination-in'; fc.drawImage(A.falls, FX0, FY0, FW, FHh, 0, 0, FW, FHh);
    fallsC.style.opacity = '0.45';   // a light touch: the painted falls already carry the shape
    fc.globalCompositeOperation = 'source-over';
  }

  // ---------- cavern effects: mist, the lights flickering, the crystals breathing ----------
  const fx = $('fx').getContext('2d');
  function paintFx(t) {
    fx.clearRect(0, 0, 835, 471);
    // mist: two layers drifting at different speeds through the valley floor and the middle distance
    fx.globalCompositeOperation = 'source-over';
    for (const [y, h, sp, a] of [[300, 150, 5, 0.32], [350, 120, -8, 0.28]]) {
      const off = ((t * sp) % 512 + 512) % 512;
      fx.globalAlpha = a;
      for (let x = -off; x < 835; x += 512) fx.drawImage(mist, x, y, 512, h);
    }
    fx.globalAlpha = 1;
    // crystals: the glow swells and ebbs in slow waves that roll across the cavern
    fx.globalCompositeOperation = 'lighter';
    const w1 = 0.5 + 0.5 * Math.sin(t * 0.5), w2 = 0.5 + 0.5 * Math.sin(t * 0.37 + 2);
    fx.globalAlpha = 0.06 + 0.14 * w1; fx.drawImage(A.crystals, 0, 0, 417, 471, 0, 0, 417, 471);
    fx.globalAlpha = 0.06 + 0.14 * w2; fx.drawImage(A.crystals, 417, 0, 418, 471, 417, 0, 418, 471);
    // lanterns and candles: each flickers on its own
    for (const l of lights) {
      const f = 0.55 + 0.25 * Math.sin(t * l.sp + l.ph) + 0.2 * Math.sin(t * l.sp * 2.3 + l.ph * 3);
      fx.globalAlpha = clamp(f) * 0.45; const s = l.s * (0.9 + 0.2 * f);
      fx.drawImage(WARM, l.x - s, l.y - s, s * 2, s * 2);
    }
    fx.globalAlpha = 1; fx.globalCompositeOperation = 'source-over';
  }

  // ---------- the archway: its two lanterns flicker, its crystals breathe ----------
  const LANTERNS = [[306, 187], [1374 - HW, 187]];
  const P_LANTERNS = [[153, 240], [787, 240]];
  function paintFrame(t) {
    if (L.port) {
      const g = fronts[0].querySelector('.glow').getContext('2d');
      g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.25 + 0.3 * (0.5 + 0.5 * Math.sin(t * 0.45)); drawPortrait(g, A.pc, 0.5);
      P_LANTERNS.forEach(([lx, ly], k) => {
        const f = 0.7 + 0.18 * Math.sin(t * 7.3 + k) + 0.12 * Math.sin(t * 17.1 + k * 3), s = 52 * (0.92 + 0.12 * f);
        g.globalAlpha = f * 0.55; g.drawImage(WARM, lx / 2 - s, pY(ly) / 2 - s, s * 2, s * 2);
      });
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; return;
    }
    fronts.forEach((h, k) => {
      const g = h.querySelector('.glow').getContext('2d'), sh = h.glowShift || 0, W = HW / 2;
      g.clearRect(0, 0, W, g.canvas.height);
      g.globalCompositeOperation = 'lighter';
      const w = 0.5 + 0.5 * Math.sin(t * 0.45 + k * 1.7);
      g.globalAlpha = 0.25 + 0.3 * w;
      g.drawImage(k ? A.cr : A.cl, 0, sh);                       // the crystals all sit low, below the shaft
      const [lx, ly] = LANTERNS[k];
      const f = 0.7 + 0.18 * Math.sin(t * 7.3 + k) + 0.12 * Math.sin(t * 17.1 + k * 3);
      g.globalAlpha = f * 0.55; const s = 46 * (0.92 + 0.12 * f);
      g.drawImage(WARM, lx / 2 - s, ly / 2 - s, s * 2, s * 2);
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    });
  }

  // ---------- motes: crystal dust and sparks drifting up through the air ----------
  const motesC = $('motes'), mc = motesC.getContext('2d');
  const motes = Array.from({ length: 70 }, () => newMote(true));
  function newMote(any) { return { x: Math.random(), y: any ? Math.random() : 1.05, vy: 0.008 + Math.random() * 0.02, sw: Math.random() * 6.28, r: 0.6 + Math.random() * 1.8, pink: Math.random() < 0.55, a: 0.3 + Math.random() * 0.6 }; }
  function paintMotes(dt, t) {
    const dpr = Math.min(2, devicePixelRatio || 1), w = L.vw, h = L.vh;
    if (motesC.width !== Math.round(w * dpr)) { motesC.width = Math.round(w * dpr); motesC.height = Math.round(h * dpr); }
    mc.setTransform(dpr, 0, 0, dpr, 0, 0); mc.clearRect(0, 0, w, h); mc.globalCompositeOperation = 'lighter';
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i]; m.y -= m.vy * dt; if (m.y < -0.05) motes[i] = newMote(false);
      const x = (m.x + 0.01 * Math.sin(t * 0.6 + m.sw)) * w, y = m.y * h, s = m.r * 6;
      mc.globalAlpha = m.a * (0.6 + 0.4 * Math.sin(t * 2 + m.sw)) * clamp(m.y * 3);
      mc.drawImage(m.pink ? PINK : WARM, x - s / 2, y - s / 2, s, s);
    }
    mc.globalAlpha = 1; mc.globalCompositeOperation = 'source-over';
  }

  // ---------- sparkles and sparks ----------
  // Points on the crystals glint now and then, a star of light that flares and fades.
  // Every few seconds a crystal in the foreground throws off a shower of sparks, as if struck by a pick.
  const FXP = {"crys_l":[128,698,17,679,136,623,17,660,47,647,319,790,147,677,20,694,147,619,76,737,315,776,380,827,142,774,2,556,106,754,129,781,293,888,60,527,375,822,52,508,119,754,352,863,39,696,306,787,356,808,73,537,39,692,126,635,59,546,56,534,309,883,16,680,103,648,325,748,114,648,47,517,45,657,66,542,145,804,76,637,20,655,381,826,99,656,91,735,82,754,37,522,15,570,317,884,26,688,52,717,64,514,71,730,96,657,22,681,101,764,96,750,32,690,392,833,17,678,367,811,25,554,97,717,5,681,39,523,73,568,52,735,0,695,6,637,32,687,39,535,72,731,149,771,78,731,69,544,25,708,16,561,3,653,79,721,84,734,53,635,34,529,318,778,59,743,373,823,79,692,72,758,24,572,39,519,133,743,397,819,387,833,27,699,301,787,114,637,63,680,29,661,115,635,58,536,72,554,32,681,323,789,65,720,66,572,79,747,81,567,151,626,77,543,38,529,95,653,5,691,30,530,387,837,127,769,5,647,158,768,83,714,400,836,5,683,39,715,103,838,92,719,472,835,106,834,371,799,23,563,213,920,138,788,144,619,72,570,145,677,399,814,377,823,39,699,69,645,84,760,223,929,305,758,43,526,55,565,104,772,71,568,271,820,49,717,21,555,44,659,125,658,4,698,38,688,78,630,21,559,136,795,75,721,130,634,344,772,73,742,58,572,0,559,110,656,62,678,46,805,312,912,61,729,322,788,16,712,55,549,101,656,298,798,4,644,104,762,396,832,42,665,135,812,125,781,90,575,75,737,53,505,45,730,136,787,132,784,44,657,12,574,90,728,128,750,6,635,71,758,44,680,77,636,56,618,67,722,83,716,18,571,363,820,409,821,14,688,59,731,94,716,20,546,54,622,128,654,12,688,129,745,81,622,66,520,16,678,344,766,64,567,39,677,57,614,24,709,59,732,137,803,33,526,119,640,58,557,117,636,389,827,390,840,69,540,51,501,377,825,74,635,312,796,136,742,71,728,38,728,116,642,114,633,145,770,401,834,327,762,323,757,22,564,100,710,75,733,46,666,123,663,53,687,372,802,52,658,45,672,29,552,32,522,327,756,55,742,84,561,146,626,28,679,35,721,20,667,91,646,55,547,26,525,117,708,305,797,128,776,3,566,88,599,67,565,70,544,297,780],"crys_r":[726,841,759,798,748,857,466,832,789,813,695,794,766,831,727,868,805,890,728,848,692,849,437,861,765,891,770,811,791,864,759,861,654,840,776,732,426,847,733,853,779,835,433,824,666,838,741,855,771,726,736,813,772,741,768,873,833,786,771,885,810,759,399,870,732,846,378,863,775,816,459,836,678,859,373,858,800,854,671,841,756,735,728,841,784,829,690,769,413,858,743,888,753,837,795,821,811,755,762,748,659,838,801,879,782,829,677,799,394,838,712,790,412,866,803,844,782,705,422,845,807,850,743,811,396,871,694,772,734,858,735,836,826,793,815,746,828,787,687,777,760,833,447,820,768,886,736,849,698,844,742,816,751,819,779,824,768,725,720,826,806,855,770,812,720,850,800,807,765,869,831,795,781,854,798,720,783,725,753,737,755,822,711,793,820,908,316,901,771,865,783,848,805,862,780,710,685,864,763,798,750,812,689,782,787,831,756,857,792,701,440,918,368,886,784,724,738,873,704,778,786,817,432,819,210,881,424,855,748,792,829,793,796,878,730,857,761,828,433,854,725,860,723,877,772,730,450,837,423,854,332,898,778,709,771,824,779,727,722,846,765,830,777,819,763,732,684,846,691,848,679,782,691,782,771,718,735,892,764,729,722,825,779,725,716,864,828,784,765,867,823,871,374,876,774,715,812,734,751,748,815,793,760,746,664,854,707,787,732,842,775,806,664,840,717,834,776,884,775,814,434,848,778,878,751,886,678,877,734,826,780,745,338,919,755,850,779,832,725,833,818,747,694,799,677,806,754,826,804,891,759,826,711,785,796,860,743,864,652,853,769,825,759,869,684,806,716,895,765,890,398,840,402,853,732,853,779,717,338,889,813,845,806,850,808,862,408,865,273,858,785,830,748,860,694,800,397,840,741,754,731,862,670,845,767,728,794,818,759,818,726,863,465,838,781,844,709,825,823,798,796,867,737,891,721,789,800,860,693,774,830,788,834,794,652,837,715,833,664,851,801,855,702,796,662,836,708,857,436,806,787,814,760,858,797,882,799,862,834,781,724,840,792,817,758,871,433,812,358,892,543,783,749,858,688,851,720,857,703,780,764,870,677,791,765,848,818,795,775,801,774,731,741,766,786,717,808,867,759,835,708,854,677,802,780,856,435,808,760,837,704,784,758,869,788,815,766,801,763,736],"crys_p":[717,1552,63,1468,88,1515,25,1349,52,1420,730,1526,887,1557,115,1527,919,449,105,1445,68,1338,11,1399,30,1216,907,1600,880,1571,844,1565,710,72,915,1541,67,1348,254,62,924,437,872,1593,734,1506,11,1439,926,1476,859,1557,921,1528,90,1485,900,1519,80,1469,844,1516,32,1481,122,1502,103,1454,116,1426,45,1236,175,1517,683,1600,84,1419,746,1491,920,1508,906,1556,49,1432,18,1234,79,1490,809,1563,4,435,379,40,887,1515,880,1525,89,1514,865,1557,175,1489,188,1495,94,1413,86,1495,7,1395,858,1603,754,1520,730,70,248,1549,851,1573,29,1410,117,1534,927,1603,71,1441,587,37,412,25,856,1563,847,1551,909,1553,113,1414,75,1477,34,1453,97,1404,831,1505,925,1524,921,460,901,1588,742,1532,85,1482,103,1493,20,443,50,1449,830,1511,730,1523,14,1438,912,459,105,1510,859,1550,723,1538,742,1523,703,1551,929,1519,411,22,928,446,92,1409,41,1326,756,1517,90,1493,64,1444,894,1510,66,1470,86,1468,837,1591,848,1593,898,1580,98,1502,905,1591,87,1513,855,1581,887,1577,845,1564,692,67,381,32,25,1420,913,1522,938,433,852,1536,8,1401,871,1566,22,1356,35,1241,106,1447,885,1493,732,1545,65,1487,21,1355,855,1559,898,1570,16,1229,884,1586,898,1527,914,1506,714,1518,52,1319,691,66,77,1490,838,1553,80,1468,701,1546,828,1508,897,1510,17,1445,932,1476,235,77,939,1567,708,74,28,1233,66,1331,82,1469,734,1515,703,1565,895,1597,915,1532,862,1530,924,1593,930,1583,254,1554,71,1452,41,1432,906,1548,928,437,60,1332,903,1444,88,1415,105,1504,81,1516,97,1514,62,1400],"crys_bg":[1364,573,761,210,1363,617,884,200,1061,777,200,569,1083,744,1010,578,188,363,1325,287,305,413,440,779,1517,369,315,618,495,748,755,214,1073,760,1172,152,905,280,926,230,394,45,1504,337,152,290,1484,382,1281,298,1311,286,198,372,1094,756,952,189,569,780,174,347,739,407,1367,594,916,226,1051,759,161,567,1367,573,906,277,931,192,449,511,757,405,746,210,1297,89,1050,762,898,328,1335,266,312,415,1528,356,1076,767,1024,178,1179,62,112,334,781,225,1371,588,398,59,1495,570,393,67,124,329,1306,281,1033,777,214,554,163,540,1055,770,759,194,432,787,922,230,1505,371,962,188,172,347,1029,163,1320,270,1335,280,1082,738,211,549,1536,556,628,44,195,550,1026,779,1512,359,902,197,169,349,1172,151,1498,579,921,192,1186,56,185,565,911,193,1553,338,1504,349,950,197,210,554,492,754,925,235,1056,775,139,329,293,402,1533,361,1270,289,765,398,1253,61,1003,778,1324,264,1527,367,739,418,1548,320,1350,275,125,336,1175,41,404,780,294,407,1142,386,535,772,280,402,767,227,1042,755,876,304,772,212,142,559,306,415,1497,571,1025,773,1292,92,858,328,1115,746,1289,285,1527,566,773,277,172,351,899,316,467,827,883,311,293,406,1052,749,1289,121,1074,769,193,361,178,330,1013,581,1317,275,165,570,1114,746,161,565,849,340,436,795,148,297,938,193,166,565,1516,361,1284,286,1117,737,1287,298,418,787,920,192,1195,282,1350,619,762,398,1523,568,855,330,442,812,881,197,159,350,1079,758,961,154,927,229,539,822,1005,571,112,319,939,190,873,303,1173,387,1288,297,1292,94,901,195,197,365,1030,181,1293,66,1094,751,1012,591,1508,359,1282,297,106,332,1089,754,1292,91,886,318,866,197,517,811,1363,581,1379,617,918,187,152,292,921,197,1016,582,780,225,1026,173,1036,758,1511,581,734,213,1081,730,933,193,432,786]};
  const star = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const core = g.createRadialGradient(32, 32, 0, 32, 32, 14); core.addColorStop(0, 'rgba(255,255,255,1)'); core.addColorStop(0.3, 'rgba(255,215,245,.6)'); core.addColorStop(1, 'rgba(255,120,220,0)');
    g.fillStyle = core; g.fillRect(0, 0, 64, 64);
    for (const [w, l, a] of [[1.6, 32, 1], [1, 18, 0.55]]) {                    // long cross, then a short diagonal one
      g.save(); g.translate(32, 32); if (a < 1) g.rotate(Math.PI / 4);
      for (let k = 0; k < 2; k++) {
        const gr = g.createLinearGradient(-l, 0, l, 0); gr.addColorStop(0, 'rgba(255,230,250,0)'); gr.addColorStop(0.5, `rgba(255,250,255,${a})`); gr.addColorStop(1, 'rgba(255,230,250,0)');
        g.fillStyle = gr; g.fillRect(-l, -w / 2, l * 2, w); g.rotate(Math.PI / 2);
      }
      g.restore();
    }
    return c; })();
  const sparksC = $('sparks'), sc = sparksC.getContext('2d');
  let view = { cx: 0, cy: 0, z: 1, ox: 0, oy: 0 };
  // where a point of the frame or the cavern is on screen right now
  function toScreen(src, x, y) {
    if (src === 'chest') return [chestX + x * chestS, chestY + y * chestS, chestS * 1.6];
    if (src === 'p' || src === 'pk') return [L.pl + x * L.ps + px * 16, L.pt + (src === 'p' ? pY(y) : y) * L.ps + py * 4, L.ps * 1.6];   // pk: the key's rows, above the lengthened part
    if (src === 'bg') { const { sb, bx, by } = L, { cx, cy, z, ox, oy } = view; return [cx + (bx - cx) * z + ox + x * sb * z, cy + (by - cy) * z + oy + y * sb * z, sb * z]; }
    const fs = L.fs, yy = y >= SH_A ? y + L.n * SH_P : y, top = L.vh + 10 - L.fh * fs + py * 4;
    const sx = src === 'r' ? L.vw + OV - (HW - x) * fs : -OV + x * fs;
    return [sx + px * 16, top + yy * fs, fs];
  }
  const WANT = { crys_l: 9, crys_r: 9, crys_p: 14, crys_bg: 12, key: 1, gold: 3 };
  const offMode = k => L.port ? (k === 'crys_l' || k === 'crys_r') : k === 'crys_p';   // glints that belong to the other archway
  const glints = [], sparks = [];
  const SPR_W = { keyHang: 101, keyTilt: 467, keySide: 494 };
  if (q.has('debug')) window.__fx = { glints, sparks, toScreen };
  let nextBurst = 1.5;
  function spawnGlint(key, t) {
    if (key === 'key') { if (!keyState.home || Math.random() > 0.05) return;        // now and then the gem on the hanging key catches the light
      glints.push({ key, src: K.src, x: K.gem[0], y: K.gem[1], born: t, life: 0.9, size: 26, rot: 0 }); return; }
    if (key === 'gold') { if (!keyState.open) return;                                  // the treasure glitters once the lid is up
      glints.push({ key, src: 'chest', x: 110 + Math.random() * 540, y: 150 + Math.random() * 90, born: t, life: 0.5 + Math.random() * 0.8, size: 26 * (0.6 + Math.random() * 0.7), rot: (Math.random() - 0.5) * 0.5 }); return; }
    const pts = FXP[key], i = (Math.random() * pts.length / 2 | 0) * 2, src = key.split('_')[1];
    glints.push({ key, src, x: pts[i] + (src === 'r' ? 0 : 0), y: pts[i + 1], born: t, life: 0.5 + Math.random() * 0.9, size: (key === 'crys_bg' ? 22 : key === 'floor_bg' ? 20 : key.startsWith('crys') ? 44 : 30) * (0.6 + Math.random() * 0.7), rot: (Math.random() - 0.5) * 0.5 });
  }
  function burst(t) {
    const key = Math.random() < 0.5 ? 'crys_l' : 'crys_r', pts = FXP[key], i = (Math.random() * pts.length / 2 | 0) * 2, src = key.split('_')[1];
    const n = 22 + (Math.random() * 18 | 0), side = src === 'l' ? 1 : -1;
    glints.push({ key: 'flash', src, x: pts[i], y: pts[i + 1], born: t, life: 0.45, size: 120, rot: 0 });
    for (let k = 0; k < n; k++) {
      const ang = -Math.PI / 2 + side * (Math.random() * 1.3 - 0.35), sp = 90 + Math.random() * 260;   // up and in toward the opening
      sparks.push({ src, x: pts[i], y: pts[i + 1], vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, born: t, life: 0.6 + Math.random() * 0.9, w: 1.1 + Math.random() * 1.4 });
    }
  }
  function paintSparks(t, dt) {
    const dpr = Math.min(2, devicePixelRatio || 1), w = L.vw, h = L.vh;
    if (sparksC.width !== Math.round(w * dpr)) { sparksC.width = Math.round(w * dpr); sparksC.height = Math.round(h * dpr); }
    sc.setTransform(dpr, 0, 0, dpr, 0, 0); sc.clearRect(0, 0, w, h);
    if (reduce) return;
    for (const k in WANT) { if (offMode(k)) continue; const have = glints.filter(g => g.key === k).length; if (have < WANT[k] && Math.random() < 0.08) spawnGlint(k, t); }
    sc.globalCompositeOperation = 'lighter';
    for (let i = glints.length - 1; i >= 0; i--) {
      const g = glints[i], age = (t - g.born) / g.life;
      if (age >= 1 || age < 0 || (L.port ? g.src === 'l' || g.src === 'r' : g.src === 'p')) { glints.splice(i, 1); continue; }
      const [x, y, sc_] = toScreen(g.src, g.x, g.y), env = Math.pow(Math.sin(Math.PI * age), 2);
      const s = g.size * Math.max(0.5, Math.min(1.2, sc_)) * (0.5 + 0.5 * env);
      sc.globalAlpha = Math.min(1, env * 1.2);
      sc.save(); sc.translate(x, y); sc.rotate(g.rot + age * 0.4); sc.drawImage(star, -s / 2, -s / 2, s, s); sc.restore();
    }
    // sparks: fly, fall, cool from white to pink, and leave a short streak
    const G = 520;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i], age = (t - p.born) / p.life;
      if (age >= 1 || age < 0) { sparks.splice(i, 1); continue; }
      const x0 = p.x, y0 = p.y;
      p.vy += G * dt; p.vx *= 1 - 0.6 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const [ax, ay, f] = toScreen(p.src, x0, y0), [bx2, by2] = toScreen(p.src, p.x, p.y);
      const hot = 1 - age;
      sc.globalAlpha = Math.min(1, hot * 1.4);
      sc.strokeStyle = `rgb(255,${(150 + 100 * hot) | 0},${(225 + 30 * hot) | 0})`;
      sc.lineWidth = p.w * Math.max(0.7, Math.min(1.4, f * 1.2)); sc.lineCap = 'round';
      sc.beginPath(); sc.moveTo(ax, ay); sc.lineTo(bx2 + (bx2 - ax) * 1.5, by2 + (by2 - ay) * 1.5); sc.stroke();
      const hs = 10 * p.w * Math.max(0.7, f); sc.globalAlpha = hot * 0.6; sc.drawImage(PINK, bx2 - hs / 2, by2 - hs / 2, hs, hs);
    }
    sc.globalAlpha = 1; sc.globalCompositeOperation = 'source-over';
  }

  // ---------- the chest and its key ----------
  // The key is drawn by three pictures: set into the pillar's carved diamond, tilted in the hand, and turned side-on to go
  // into the lock. Its pose is just two points, its gem and its tip, plus how much of each picture shows. Every
  // picture is fitted to those two points, so as the pose eases from place to place the pictures cross-fade
  // in step, and the key seems to turn from one to the next. Near the chest it is drawn toward the keyhole and
  // turns side-on, and light shows through the keyhole. Let go there and it slides in, turns, and the lid lifts.
  // Let go anywhere else and it goes back into the pillar. Click the open chest to close it again.
  const SPR = {
    hang: { el: $('keyHang'), w: 101, tip: [49.5, 233.9], gem: [49.5, 47.1] },   // the very key in the diamond
    tilt: { el: $('keyTilt'), w: 467, tip: [36, 389.6], gem: [342.8, 100] },
    side: { el: $('keySide'), w: 494, tip: [3.2, 168.4], gem: [332.8, 198] },
  };
  for (const k in SPR) { const s = SPR[k]; s.v = [s.tip[0] - s.gem[0], s.tip[1] - s.gem[1]]; s.len = Math.hypot(...s.v); s.ang = Math.atan2(s.v[1], s.v[0]); }
  const A_TILT = SPR.tilt.ang, A_SIDE = SPR.side.ang + 2 * Math.PI;      // gem-to-tip directions, kept continuous
  const keyState = { home: true, drag: false, lock: false, open: false };
  const kHit = $('keyHit'), chestEl = $('chest'), cOpen = $('chestOpen'), cClosed = $('chestClosed'), cGlow = $('chestGlow'), kLight = $('keyLight');
  let touchDrag = false, chestX = 0, chestY = 0, chestS = 1, pointer = [0, 0], openAt = -1, near = 0, phase = 'home', phaseAt = 0, wasLock = false;
  const pose = { g: 0, x: 0, y: 0, a: 0, l: 1, hang: 1, tilt: 0, side: 0, ins: 0, sy: 1, o: 1 };   // gem on screen, gem-to-tip angle and length, picture weights
  let keyTurn = 0;
  const hole = () => [chestX + CH.hole[0] * chestS, chestY + CH.hole[1] * chestS];
  const ksz = () => KEY_SIZE * chestS;                                  // screen px per key-picture px, in the hand
  function pillarPose() {
    const [gx, gy] = toScreen(K.src, K.gem[0], K.gem[1]), [tx_, ty_] = toScreen(K.src, K.tip[0], K.tip[1]);
    return { x: gx, y: gy, a: Math.atan2(ty_ - gy, tx_ - gx), l: Math.hypot(tx_ - gx, ty_ - gy), hang: 1, tilt: 0, side: 0, ins: 0, sy: 1, o: 1 };
  }
  function lockPose(ins, turn = 0) {   // turn: radians the key has turned in the lock, about the keyhole
    const [hx, hy] = hole(), l = SPR.side.len * ksz() * 0.72, c = Math.cos(A_SIDE + turn), s = Math.sin(A_SIDE + turn);   // the side-on picture draws its key larger, so it is shown smaller
    return { x: hx - (l - ins) * c, y: hy - (l - ins) * s, a: A_SIDE + turn, l, hang: 0, tilt: 0, side: 1, ins, sy: 1, o: 1 };
  }
  function setHome(v) { keyState.home = v; buildHalves(); }

  function dragTarget() {
    // under a finger the key would be hidden: on touch it is held larger, and rides above the fingertip
    const big = touchDrag ? Math.max(1, 120 / (SPR.tilt.len * ksz())) : 1, [hx, hy] = hole(), cw = CH.w * chestS;
    const lt = SPR.tilt.len * ksz() * big, qx = pointer[0] + (touchDrag ? 14 : 0), qy = pointer[1] - (touchDrag ? 58 : 0);
    // How near the key is to the keyhole: the nearest point of the whole key, bow to tip, counts, and so does the
    // pointer itself. People carry the key by its bow, and bring whichever end comes naturally to the lock.
    const tx_ = lt * Math.cos(A_TILT), ty_ = lt * Math.sin(A_TILT), u = clamp(((hx - qx) * tx_ + (hy - qy) * ty_) / (lt * lt));
    const d = Math.min(Math.hypot(qx + u * tx_ - hx, qy + u * ty_ - hy), Math.hypot(pointer[0] - hx, pointer[1] - hy));
    const reach = Math.max(0.45 * cw, 120);                                          // never a fiddly target, however small the chest
    const b = 1 - clamp((d - 0.08 * cw) / reach), sb = b * b * (3 - 2 * b);   // 0 far away, 1 at the keyhole
    near = sb; keyState.lock = sb > (wasLock ? 0.3 : 0.45);                 // caught well before it arrives, and held until clearly pulled away
    if (keyState.lock && !wasLock) glints.push({ key: 'catch', src: 'chest', x: CH.hole[0], y: CH.hole[1], born: t, life: 0.5, size: 40, rot: 0 });
    wasLock = keyState.lock;
    const lp = lockPose(0), m = keyState.lock ? 1 : sb * 0.45, f = keyState.lock ? 1 : sb;
    return { x: qx + (lp.x - qx) * m, y: qy + (lp.y - qy) * m, a: A_TILT + (A_SIDE - A_TILT) * f, l: lt + (lp.l - lt) * f,
      hang: 0, tilt: keyState.lock ? 0 : 1, side: keyState.lock ? 1 : 0, ins: 0, sy: 1, o: 1 };   // the side-on key shows exactly when letting go would unlock
  }
  function drawKey(show) {
    for (const k in SPR) {
      const S = SPR[k], el = S.el, w = show ? pose[k] * pose.o : 0;
      if (w < 0.01) { el.style.display = 'none'; continue; }
      const sc = pose.l / S.len, r = pose.a - S.ang, sy = k === 'side' ? pose.sy : 1;
      el.style.display = 'block'; el.style.opacity = Math.min(1, w).toFixed(3);
      el.style.filter = pose.g > 0.01 ? `brightness(${(1 + 1.1 * pose.g).toFixed(3)}) saturate(${(1 - 0.3 * pose.g).toFixed(3)}) drop-shadow(0 0 ${(14 / (pose.l / S.len)).toFixed(0)}px rgba(255,206,120,${(0.9 * pose.g).toFixed(3)}))` : '';
      el.style.transform = `translate3d(${pose.x.toFixed(1)}px, ${pose.y.toFixed(1)}px, 0) rotate(${r.toFixed(4)}rad) scale(${sc.toFixed(4)}, ${(sc * sy).toFixed(4)}) translate(${-S.gem[0]}px, ${-S.gem[1]}px)`;
      let clip = 0;   // once it goes in, hide whatever has passed the keyhole
      if (k === 'side' && phase === 'insert' && pose.ins > 0.5) { const [hx, hy] = hole(), dx = hx - pose.x, dy = hy - pose.y;
        clip = (dx * Math.cos(-r) - dy * Math.sin(-r)) / sc + S.gem[0]; }
      el.style.clipPath = clip > 0.5 ? `inset(-40px -40px -40px ${clip.toFixed(1)}px)` : '';
    }
  }
  function paintLock(now) {   // light through the keyhole, stronger as the key nears, with a slow breath
    const p = keyState.open ? 0 : near;
    kLight.style.opacity = (p * (0.82 + 0.18 * Math.sin(now * 0.004))).toFixed(3);
  }
  function stepKey(now, dt) {
    if (phase === 'home' || phase === 'gone') { drawKey(false); near = Math.max(0, near - dt * 3); return paintLock(now); }
    const e = (now - phaseAt) / 1000;
    let T;
    if (phase === 'drag') T = dragTarget();
    else if (phase === 'back') { T = pillarPose(); near = Math.max(0, near - dt * 3); }
    else {   // insert: like a quest item being used up, the key flares, then dissolves into light that streams into the lock
      T = lockPose(0);
      const g = clamp((e - 0.05) / 0.4); pose.g = g * g * (3 - 2 * g);
      const d = clamp((e - 0.4) / 0.4); T.o = 1 - d * d * (3 - 2 * d);
      if (e > 0.3 && e < 0.8) spawnDust(now, dt, e);
      near = e < 0.85 ? 1 : Math.max(0, 1 - (e - 0.85) / 0.5);
      if (e > 0.95 && !keyState.open) openChest(now);
      if (e > 1.7) { phase = 'gone'; pose.g = 0; drawKey(false); return paintLock(now); }
    }
    const k = 1 - Math.exp(-(phase === 'drag' ? 20 : phase === 'insert' ? 16 : 9) * dt);
    for (const n of ['x', 'y', 'a', 'l', 'hang', 'tilt', 'side']) pose[n] += (T[n] - pose[n]) * k;
    pose.ins = T.ins; pose.sy = T.sy; pose.o = T.o;
    if (phase === 'back' && Math.hypot(pose.x - T.x, pose.y - T.y) < 1 && Math.abs(pose.a - T.a) < 0.02 && Math.abs(pose.l - T.l) / T.l < 0.03) {
      phase = 'home'; setHome(true); drawKey(false); return paintLock(now);
    }
    drawKey(true); paintLock(now);
  }
  // the key's light: motes rise off the key and are drawn, curving, into the keyhole
  const dustC = $('keyDust'), dctx = dustC.getContext('2d'), dust = [];
  const dot = document.createElement('canvas'); dot.width = dot.height = 32;
  { const c = dot.getContext('2d'), gr = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,250,225,1)'); gr.addColorStop(0.25, 'rgba(255,214,130,.85)'); gr.addColorStop(1, 'rgba(255,170,60,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 32, 32); }
  function spawnDust(now, dt, e) {
    const n = Math.round(dt * 380 * (1 - Math.abs(e - 0.55) / 0.3)) + 1, len = pose.l, c = Math.cos(pose.a), s = Math.sin(pose.a), sc = chestS;
    for (let i = 0; i < n; i++) {
      const f = Math.random() * 1.25 - 0.25, w = (Math.random() - 0.5) * len * (f < 0.15 ? 0.5 : 0.12);   // along the key, wider at the bow
      dust.push({ x: pose.x + c * f * len - s * w, y: pose.y + s * f * len + c * w, born: now, life: 420 + Math.random() * 380,
        bend: (Math.random() - 0.5) * 160 * sc, lift: (30 + Math.random() * 70) * sc, r: (6 + Math.random() * 11) * sc });
    }
  }
  function paintDust(now) {
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(L.vw * dpr), H = Math.round(L.vh * dpr);
    if (dustC.width !== W || dustC.height !== H) { dustC.width = W; dustC.height = H; }
    if (dustC._w !== L.vw || dustC._h !== L.vh) { dustC.style.width = (dustC._w = L.vw) + 'px'; dustC.style.height = (dustC._h = L.vh) + 'px'; }   // exactly the window, as the key's own positions are
    if (!dust.length && !dustC._dirty) return;
    dctx.setTransform(1, 0, 0, 1, 0, 0); dctx.clearRect(0, 0, W, H); dustC._dirty = dust.length > 0;
    dctx.setTransform(dpr, 0, 0, dpr, 0, 0); dctx.globalCompositeOperation = 'lighter';
    const [hx, hy] = hole();
    for (let i = dust.length - 1; i >= 0; i--) {
      const m = dust[i], u = (now - m.born) / m.life;
      if (u >= 1) { dust.splice(i, 1); continue; }
      const q = u * u * (3 - 2 * u), k = q * q;                       // drift up first, then rush into the keyhole
      const mx = (m.x + hx) / 2 + m.bend, my = Math.min(m.y, hy) - m.lift;
      const x = (1 - k) * (1 - k) * m.x + 2 * (1 - k) * k * mx + k * k * hx, y = (1 - k) * (1 - k) * m.y + 2 * (1 - k) * k * my + k * k * hy;
      const a = Math.min(1, u / 0.15) * (1 - Math.pow(u, 6)), r = m.r * (1 - 0.6 * k);
      dctx.globalAlpha = a; dctx.drawImage(dot, x - r, y - r, 2 * r, 2 * r);
    }
    dctx.globalAlpha = 1; dctx.globalCompositeOperation = 'source-over';
  }
  // a light behind the key on the pillar, as on the home page's crystal and column: a soft glow, shimmering rays and
  // twinkling glints. It comes up by itself if the key hasn't been noticed after a few seconds, and fully on hover.
  const kGlow = $('keyGlow'), kgx = kGlow.getContext('2d'), kSil = document.createElement('canvas');   // kSil: the key's silhouette
  const hsh = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const vnoise = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = hsh(ix, iy), b = hsh(ix + 1, iy), c = hsh(ix, iy + 1), d = hsh(ix + 1, iy + 1); return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy; };
  let kgAmt = 0, kgHover = false, kgSince = performance.now();
  kHit.addEventListener('pointerenter', () => { kgHover = true; });
  kHit.addEventListener('pointerleave', () => { kgHover = false; });
  function paintKeyGlow(now, dt) {
    const show = keyState.home && !keyState.open && phase === 'home';
    if (!show) kgSince = now;
    // untouched, it comes up now and then: a 4 s swell every 11 s, the first after 3.5 s (Gil: not too often)
    const ts = (now - kgSince - 3500) / 1000, u = ts < 0 ? -1 : ts % 11, sm = x => x * x * (3 - 2 * x);
    const idle = u < 0 || u > 4 ? 0 : sm(clamp(u / 1.2)) * (1 - sm(clamp((u - 2.4) / 1.6)));
    const want = show ? Math.max(kgHover ? 1 : 0, idle * 0.9) : 0;
    kgAmt += (want - kgAmt) * (1 - Math.exp(-(want > kgAmt ? 4 : 7) * dt));
    if (kgAmt < 0.01) { if (kGlow.style.opacity !== '0') kGlow.style.opacity = 0; return; }
    const P = pillarPose(), R = P.l * 0.78, box = R * 2.8;                           // R: the key's half-length, gem to tip
    const cx = P.x + Math.cos(P.a) * P.l * 0.25, cy = P.y + Math.sin(P.a) * P.l * 0.25;   // the middle of the key
    const dpr = Math.min(2, devicePixelRatio || 1), CW = Math.round(box * 2 * dpr), CHh = Math.round(box * 2 * 4 / 3 * dpr);
    if (kGlow.width !== CW || kGlow.height !== CHh) { kGlow.width = CW; kGlow.height = CHh; }
    kGlow.style.width = box * 2 + 'px'; kGlow.style.height = box * 8 / 3 + 'px';
    kGlow.style.transform = `translate3d(${(cx - box).toFixed(1)}px, ${(cy - box * 4 / 3).toFixed(1)}px, 0)`;
    // drawn straight at full resolution with smooth gradients (the old low-res noise field, added onto the stone,
    // showed up as blotches like JPEG artefacts): a soft warm aura, a few clean tapering rays and twinkling star glints
    const t = now / 1000, X0 = (cx - (cx - box)) * dpr, Y0 = (cy - (cy - box * 4 / 3)) * dpr, Rd = R * dpr;
    kgx.setTransform(1, 0, 0, 1, 0, 0); kgx.clearRect(0, 0, CW, CHh); kgx.globalCompositeOperation = 'lighter'; kgx.globalAlpha = 1;
    kgx.save(); kgx.translate(X0, Y0); kgx.scale(1 / 1.9, 1);                       // an ellipse fitted to the upright key
    let g = kgx.createRadialGradient(0, 0, 0, 0, 0, Rd * 1.9);
    g.addColorStop(0, 'rgba(255,226,160,.8)'); g.addColorStop(.35, 'rgba(255,206,120,.6)'); g.addColorStop(.62, 'rgba(255,180,90,.26)'); g.addColorStop(1, 'rgba(255,170,80,0)');
    kgx.fillStyle = g; kgx.beginPath(); kgx.arc(0, 0, Rd * 1.9, 0, 7); kgx.fill(); kgx.restore();
    kgx.save(); kgx.translate(X0, Y0);
    for (let i = 0; i < 10; i++) {                                                    // rays: slow drift, each breathing on its own
      const base = i / 10 * Math.PI * 2 + 0.31 * i % 0.4, ang = base + Math.sin(t * 0.13 + i * 1.7) * 0.06;
      const k = Math.pow(vnoise(i * 3.7 + 11, t * 0.45), 2) * 1.3, len = Rd * (1.5 + 0.9 * vnoise(i * 5.1, t * 0.3)), wdt = Rd * 0.07;
      if (k < 0.04) continue;
      const lx = Math.cos(ang), ly = Math.sin(ang) * 1.25;
      const rg = kgx.createLinearGradient(0, 0, lx * len, ly * len);
      rg.addColorStop(0, 'rgba(255,230,170,0)'); rg.addColorStop(.28, `rgba(255,228,165,${Math.min(0.75, 0.6 * k).toFixed(3)})`); rg.addColorStop(1, 'rgba(255,200,120,0)');
      kgx.fillStyle = rg; kgx.beginPath(); kgx.moveTo(-ly * wdt, lx * wdt); kgx.lineTo(lx * len, ly * len); kgx.lineTo(ly * wdt, -lx * wdt); kgx.closePath(); kgx.fill();
    }
    for (let i = 0; i < 5; i++) {                                                     // star glints near the edge of the light
      const ph = t * (0.35 + i * 0.07) + i * 2.3, cyc = ph % 1, tw = Math.pow(Math.max(0, Math.sin(cyc * Math.PI)), 6);
      if (tw < 0.02) continue;
      const seed = Math.floor(ph) * 7.13 + i * 3.1, an = hsh(seed, 1) * Math.PI * 2, rr = Rd * (0.75 + 0.5 * hsh(seed, 2));
      const gx = Math.cos(an) * rr * 0.62, gy = Math.sin(an) * rr * 1.1, sz = Rd * (0.16 + 0.1 * hsh(seed, 3)) * tw;
      const sg = kgx.createRadialGradient(gx, gy, 0, gx, gy, sz * 0.5);
      sg.addColorStop(0, `rgba(255,250,230,${(0.9 * tw).toFixed(3)})`); sg.addColorStop(1, 'rgba(255,220,150,0)');
      kgx.fillStyle = sg; kgx.beginPath(); kgx.arc(gx, gy, sz * 0.5, 0, 7); kgx.fill();
      kgx.fillStyle = `rgba(255,245,215,${(0.85 * tw).toFixed(3)})`;
      for (const [ux, uy] of [[1, 0], [0, 1]]) { kgx.beginPath();                    // a crisp four-point star
        kgx.moveTo(gx - ux * sz, gy - uy * sz); kgx.lineTo(gx + uy * sz * 0.06, gy - ux * sz * 0.06);
        kgx.lineTo(gx + ux * sz, gy + uy * sz); kgx.lineTo(gx - uy * sz * 0.06, gy + ux * sz * 0.06); kgx.closePath(); kgx.fill(); }
    }
    kgx.restore(); kgx.globalCompositeOperation = 'source-over';
    // keep the light behind the key: cut the key's own shape (the loose-key picture, fitted to the same gem and tip) out of it
    const H_ = SPR.hang, sc = P.l / H_.len * dpr, r = P.a - H_.ang, ox = (P.x - (cx - box)) * dpr, oy = (P.y - (cy - box * 4 / 3)) * dpr;
    kgx.save(); kgx.globalCompositeOperation = 'destination-out';
    kgx.setTransform(Math.cos(r) * sc, Math.sin(r) * sc, -Math.sin(r) * sc, Math.cos(r) * sc, ox, oy);
    kgx.drawImage(H_.el, -H_.gem[0], -H_.gem[1]); kgx.drawImage(H_.el, -H_.gem[0], -H_.gem[1]);
    kgx.restore();
    // the key's silhouette, for the keep-out below
    if (kSil.width !== CW || kSil.height !== CHh) { kSil.width = CW; kSil.height = CHh; }
    const sx = kSil.getContext('2d'), M6 = [Math.cos(r) * sc, Math.sin(r) * sc, -Math.sin(r) * sc, Math.cos(r) * sc, ox, oy];
    sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, CW, CHh); sx.globalCompositeOperation = 'source-over';
    sx.setTransform(...M6); sx.drawImage(H_.el, -H_.gem[0], -H_.gem[1]);
    sx.setTransform(1, 0, 0, 1, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#080306'; sx.fillRect(0, 0, CW, CHh);
    // no dark halo: the light simply thins out close to the key (a soft keep-out built from offset copies of its
    // outline), so the stone right around it stays its own shade and the gold keeps its contrast
    const rho = Math.max(2.5, P.l * 0.12) * dpr;
    kgx.save(); kgx.setTransform(1, 0, 0, 1, 0, 0); kgx.globalCompositeOperation = 'destination-out';
    for (const [k, rr, al] of [[12, 1.6, 0.07], [12, 1, 0.12], [8, 0.5, 0.2]]) for (let i = 0; i < k; i++) {
      const th = (i + (rr < 1 ? 0.5 : 0)) / k * Math.PI * 2; kgx.globalAlpha = al;
      kgx.drawImage(kSil, Math.cos(th) * rho * rr, Math.sin(th) * rho * rr); }
    kgx.restore();
    kGlow.style.opacity = Math.min(1, kgAmt).toFixed(3);
  }
  function openChest(now) {
    keyState.open = true; openAt = now; chestEl.classList.add('open');
    // once the lid is up, the loot screen: what came out of the chest
    if (window.LootBox && window.LOOT_HOARD) setTimeout(() => { if (keyState.open) LootBox.open(Object.assign({}, LOOT_HOARD, { onClose: closeChest })); }, 1100);
  }

  kHit.addEventListener('pointerdown', e => {
    if (!keyState.home || keyState.open) return;
    e.preventDefault(); kHit.setPointerCapture(e.pointerId);
    pointer = [e.clientX, e.clientY]; touchDrag = e.pointerType === 'touch' || e.pointerType === 'pen' || q.has('touch'); Object.assign(pose, pillarPose());
    keyState.drag = true; keyState.lock = wasLock = false; phase = 'drag'; phaseAt = performance.now();
    document.documentElement.classList.add('dragging');
    setHome(false);
  });
  kHit.addEventListener('pointermove', e => { if (keyState.drag) pointer = [e.clientX, e.clientY]; });
  const release = () => {
    if (!keyState.drag) return;
    keyState.drag = false; document.documentElement.classList.remove('dragging'); phaseAt = performance.now();
    if (keyState.lock) { phase = 'insert'; kHit.hidden = true; } else phase = 'back';
  };
  kHit.addEventListener('pointerup', release);
  kHit.addEventListener('pointercancel', () => { keyState.lock = false; release(); });
  kHit.addEventListener('keydown', e => {                                 // keyboard: Enter carries the key to the lock
    if ((e.key === 'Enter' || e.key === ' ') && keyState.home && !keyState.open) {
      e.preventDefault(); Object.assign(pose, pillarPose()); setHome(false);
      phase = 'insert'; phaseAt = performance.now() + 700; kHit.hidden = true;
    }
  });
  kHit.addEventListener('click', e => e.preventDefault());

  // the keyhole boss: touched without the key it rattles to and fro (a locked thing); on reset it sinks in and comes back
  const hDisc = $('holeDisc'), hShade = $('holeShade');
  let rattleAt = -1, pressAt = -1;   // (keyTurn: degrees the boss has turned with the key)
  $('holeHit').addEventListener('pointerenter', () => {
    if (keyState.open || phase !== 'home' || (rattleAt >= 0 && performance.now() - rattleAt < 1100)) return;
    rattleAt = performance.now();
  });
  function stepHole(now) {
    let ang = 0, p = 0;
    if (rattleAt >= 0) { const r = (now - rattleAt) / 1000;
      if (r > 1) rattleAt = -1;
      else ang = 11 * Math.sin(2 * Math.PI * 2.6 * r) * Math.pow(1 - r, 1.4) * clamp(r / 0.06); }
    if (pressAt >= 0) { const q = (now - pressAt) / 1000;
      if (q > 0.95) pressAt = -1;
      else { const d = clamp((q - 0.15) / 0.14), u = clamp((q - 0.5) / 0.4); p = d * d * (3 - 2 * d) * (1 - u * u * (3 - 2 * u)); } }
    ang += keyTurn;
    hDisc.style.transform = ang || p ? `rotate(${ang.toFixed(2)}deg) scale(${(1 - 0.05 * p).toFixed(4)})` : '';
    // (no darkening on the press: Gil disliked it; the boss only sinks in a little)
    hDisc.style.opacity = cClosed.style.opacity || 1;
  }
  function stepChest(now) {
    stepHole(now);
    if (openAt < 0) return;
    const a = (now - openAt) / 1000;
    if (keyState.open) {
      cOpen.style.opacity = clamp(a / 0.5).toFixed(3);
      cClosed.style.opacity = (1 - clamp((a - 0.2) / 0.35)).toFixed(3);   // the closed chest goes once the open one is in
      const pulse = 0.85 + 0.15 * Math.sin(a * 1.6);
      cGlow.style.opacity = (a < 0.9 ? clamp(a / 0.6) : 0.7 * pulse + 0.3 * clamp(1 - (a - 0.9) / 0.6)).toFixed(3);
    } else {
      cClosed.style.opacity = clamp(a / 0.2).toFixed(3);                  // the closed chest comes back first, then the open one goes
      cOpen.style.opacity = (1 - clamp((a - 0.1) / 0.25)).toFixed(3);
      cGlow.style.opacity = (0.7 * (1 - clamp(a / 0.3))).toFixed(3);
      if (a > 0.35) { cOpen.style.opacity = 0; cClosed.style.opacity = 1; cGlow.style.opacity = 0; openAt = -1; }
    }
  }
  chestEl.addEventListener('click', () => { if (keyState.open && (performance.now() - openAt) >= 900) closeChest(); });
  function closeChest() {   // also runs when the loot screen is closed
    if (!keyState.open) return;
    keyState.open = keyState.lock = false; openAt = pressAt = performance.now(); keyTurn = 0; chestEl.classList.remove('open');
    phase = 'home'; kHit.hidden = false; setHome(true);
  }
  // the chest sits on the foreground floor (the archway's floor), so it moves exactly as that floor does
  function placeChest() {
    chestS = L.cw / CH.w;
    chestX = L.vw / 2 - CH.w / 2 * chestS + px * 16; chestY = L.cbase - CH.base * chestS + py * 4;
    chestEl.style.transform = `translate3d(${chestX.toFixed(2)}px, ${chestY.toFixed(2)}px, 0) scale(${chestS.toFixed(5)})`;
    if (keyState.home && !keyState.open) {   // the hit area follows the key on the pillar; never smaller than a fingertip
      const [x0, y0] = toScreen(K.src, K.x, K.y), [x1, y1] = toScreen(K.src, K.x + K.w, K.y + K.h), w = Math.max(44, x1 - x0), h = Math.max(56, y1 - y0);
      kHit.style.transform = `translate3d(${((x0 + x1) / 2 - w / 2).toFixed(1)}px, ${((y0 + y1) / 2 - h / 2).toFixed(1)}px, 0)`; kHit.style.width = w + 'px'; kHit.style.height = h + 'px';
    }
  }

  // ---------- depth: the archway and the cavern drift against each other with the pointer ----------
  let px = 0, py = 0, tx = 0, ty = 0, vx = 0, vy = 0;
  if (matchMedia('(pointer: fine)').matches && !reduce) {
    addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; });
    document.addEventListener('pointerleave', () => { tx = ty = 0; });
  }
  const spring = (x, v, target, dt, w) => { const a = w * w * (target - x) - 2 * w * v; v += a * dt; return [x + v * dt, v]; };

  let ready = false, last = 0, t = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!FREEZE) t += reduce ? 0 : dt;
    const st = now / 1000, still = reduce || FREEZE;
    const swx = still ? 0 : 0.18 * Math.sin(st * 0.19) + 0.07 * Math.sin(st * 0.083 + 1.1);
    const swy = still ? 0 : 0.14 * Math.sin(st * 0.13 + 0.6);
    [px, vx] = spring(px, vx, clamp(tx + swx, -1, 1), dt, 3);
    [py, vy] = spring(py, vy, clamp(ty + swy, -1, 1), dt, 3);
    const { sb, bx, by } = L;
    const z = 1 + 0.012 * -py;                                      // a touch of push-in as the pointer rises
    const cx = L.vw / 2, cy = L.vh * 0.55;
    const ox = -px * 10, oy = -py * 5;
    view = { cx, cy, z, ox, oy };
    cave.style.transform = `translate3d(${(cx + (bx - cx) * z + ox).toFixed(2)}px, ${(cy + (by - cy) * z + oy).toFixed(2)}px, 0) scale(${(sb * z).toFixed(5)})`;
    [...halves, ...fronts].forEach(h => h.style.transform = `translate3d(${(px * 16).toFixed(2)}px, ${(py * 4).toFixed(2)}px, 0)`);
    placeChest(); stepKey(now, dt); stepChest(now); paintDust(now); paintKeyGlow(now, dt);
    paintFx(t); paintFalls(t); paintFrame(t); paintMotes(reduce ? 0 : dt, t); paintSparks(t, FREEZE ? 0 : dt);
    requestAnimationFrame(frame);
  }

  addEventListener('resize', layout);
  const fonts = document.fonts && document.fonts.load
    ? Promise.race([Promise.all(['400 1em "Cormorant Garamond"', '400 1em Inter'].map(f => document.fonts.load(f))).catch(() => {}), new Promise(r => setTimeout(r, 3000))])
    : Promise.resolve();
  Promise.all([...Object.values(A).map(i => i.decode().catch(() => {})), loadSet(wantPort() ? 'port' : 'land'), fonts]).then(() => {
    ready = true; layout(); kHit.hidden = false;
    document.documentElement.classList.add('ready');
    last = performance.now(); requestAnimationFrame(frame);
  });
})();
