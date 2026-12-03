import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';

const T = (k) => (window.lolaT ? window.lolaT(k) : k);
const canvas = document.getElementById('cr-canvas');
const stage = canvas.parentElement;
const mobile = matchMedia('(max-width: 760px)').matches;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.6 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.setClearColor(0x0d0d0d, 1);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 1.2, 15);

function studio() {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x050505);
  const plane = new THREE.PlaneGeometry(1, 1);
  const panel = (w, h, pos, k) => {
    const m = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide }));
    m.scale.set(w, h, 1); m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(16, 4.5, [0, 9, 3], 3.2);
  panel(12, 4, [0, 1.5, 12], 1.6);
  panel(18, 7, [0, -4, 11], 2.0);
  panel(6, 10, [7, 0, 9], 1.2);
  panel(3, 8, [-6, 2, 9], 2.2);
  panel(10, 2, [0, 6, 8], 1.8);
  panel(2.2, 12, [-8, 1, 4], 1.8);
  panel(2.2, 12, [8, 1, 4], 1.8);
  panel(14, 1.2, [0, -5, 8], 1.0);
  panel(0.18, 9, [-2.5, 2, 10], 6);
  panel(0.12, 7, [3.5, 1, 10], 4);
  panel(3, 3, [5, 5, -9], 1.2);
  return s;
}
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(studio(), 0.01).texture;
const key = new THREE.DirectionalLight(0xffffff, 1.6);
key.position.set(2, 6, 8);
scene.add(key);
scene.add(new THREE.HemisphereLight(0xffffff, 0x222222, 0.9));

const plaster = new THREE.MeshStandardMaterial({ color: 0xd2cdc3, roughness: 0.9, metalness: 0, envMapIntensity: 0.45 });
const chromeBase = { color: 0xf2f3f6, metalness: 1, roughness: 0.12, clearcoat: 0.4, clearcoatRoughness: 0.04, envMapIntensity: 1.1 };

function tooth(w, h, d, kind, dir) {
  let g = new THREE.SphereGeometry(1, 44, 32);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const H = kind === 'fang' ? h * 1.45 : h;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const x = Math.sign(v.x) * Math.pow(Math.abs(v.x), 0.6);
    const y = Math.sign(v.y) * Math.pow(Math.abs(v.y), 0.72);
    const z = Math.sign(v.z) * Math.pow(Math.abs(v.z), 0.85);
    const t = (1 - y) / 2;
    let wf, df;
    if (kind === 'fang') { wf = Math.max(0.035, 1 - Math.pow(t, 1.45)); df = Math.max(0.06, 1 - Math.pow(t, 1.25) * 0.9); }
    else if (kind === 'canine') { wf = 1 - Math.pow(t, 2.2) * 0.55; df = 1 - t * t * 0.55; }
    else { wf = 0.84 + 0.16 * Math.sin(t * Math.PI * 0.62); df = 1 - t * t * 0.5; }
    const px = x * w * 0.5 * wf;
    const pz = z * d * 0.5 * df - x * x * d * 0.22;
    p.setXYZ(i, px, -t * H * dir, pz);
  }
  if (dir < 0) {
    const idx = g.index.array;
    for (let i = 0; i < idx.length; i += 3) { const s = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = s; }
  }
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g = mergeVertices(g, 1e-4);
  g.computeVertexNormals();
  return g;
}

function capMaterial(w, H, dir) {
  const m = new THREE.MeshPhysicalMaterial(Object.assign({}, chromeBase, { side: THREE.DoubleSide }));
  const u = { uMode: { value: 0 }, uW: { value: w }, uH: { value: H }, uDir: { value: dir } };
  m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vLoc; uniform int uMode; uniform float uW; uniform float uH; uniform float uDir;`).replace('void main() {', `void main() {
      vec2 q = vec2(vLoc.x / (uW * 0.5), ((-vLoc.y * uDir / uH) - 0.52) / 0.42);
      bool front = vLoc.z > 0.0;
      float rim = 0.0;
      float eo = q.x * q.x / 0.26 + q.y * q.y / 0.5;
      if (uMode == 1 && front && eo < 1.0) discard;
      if (uMode == 1 && front && eo < 1.32) rim = 1.0;
      if (uMode == 2 && front) {
        float r = length(q * vec2(1.0, 0.85));
        float a = atan(q.x, -q.y);
        float m = 6.2831853 / 5.0;
        float an = abs(mod(a + m * 0.5, m) - m * 0.5) / (m * 0.5);
        float lim = mix(0.66, 0.28, pow(an, 0.8));
        if (r < lim) discard;
        if (r < lim * 1.16 + 0.03) rim = 1.0;
      }
      if (uMode == 3 && front) {
        vec2 h = vec2(q.x / 0.5, -q.y / 0.5 + 0.25);
        float k = h.x * h.x + h.y * h.y - 1.0;
        if (k * k * k - h.x * h.x * h.y * h.y * h.y < 0.0) discard;
        vec2 h2 = h / 1.16;
        float k2 = h2.x * h2.x + h2.y * h2.y - 1.0;
        if (k2 * k2 * k2 - h2.x * h2.x * h2.y * h2.y * h2.y < 0.0) rim = 1.0;
      }
      `).replace('#include <map_fragment>', '#include <map_fragment>\n      if (!gl_FrontFacing) diffuseColor.rgb *= 0.45;\n      if (rim > 0.5) diffuseColor.rgb *= 0.28;');
  };
  m.customProgramCacheKey = () => 'cap';
  return m;
}

function phiAtLength(A, B, len) {
  let phi = 0, acc = 0;
  const step = 0.002;
  while (acc < len && phi < 2.6) { acc += Math.hypot(A * Math.cos(phi), B * Math.sin(phi)) * step; phi += step; }
  return phi;
}

const root = new THREE.Group();
root.rotation.x = 0.12;
scene.add(root);
const teeth = [];
const geoCache = new Map();
const getGeo = (w, h, d, kind, dir) => {
  const k = `${w}|${h}|${d}|${kind}|${dir}`;
  if (!geoCache.has(k)) geoCache.set(k, tooth(w, h, d, kind, dir));
  return geoCache.get(k);
};

const ARCHES = {
  U: { A: 3.05, B: 2.45, gap: 0.04, gum: 1.05, z: 0, dir: 1, teeth: [[0.86, 1.05, 0.56, 'inc'], [0.68, 0.92, 0.5, 'inc'], [0.7, 0.98, 0.58, 'canine'], [0.64, 0.82, 0.62, 'inc'], [0.62, 0.76, 0.7, 'inc']] },
  L: { A: 2.85, B: 2.3, gap: 0.035, gum: -1.55, z: -0.15, dir: -1, teeth: [[0.56, 0.86, 0.46, 'inc'], [0.6, 0.88, 0.48, 'inc'], [0.68, 0.94, 0.56, 'canine'], [0.66, 0.8, 0.62, 'inc'], [0.66, 0.74, 0.7, 'inc']] }
};

const archPts = { U: [], L: [] };
for (const [name, a] of Object.entries(ARCHES)) {
  const g = new THREE.Group();
  root.add(g);
  for (const side of [-1, 1]) {
    let len = 0;
    a.teeth.forEach(([w, h, d, kind], i) => {
      const center = len + w / 2;
      len += w + a.gap;
      const phi = phiAtLength(a.A, a.B, center);
      const x = a.A * Math.sin(phi) * side;
      const z = -a.B * (1 - Math.cos(phi)) + a.z;
      const rot = side * Math.atan2(a.B * Math.sin(phi), a.A * Math.cos(phi));
      const mat = plaster.clone();
      const mesh = new THREE.Mesh(getGeo(w, h, d, kind, a.dir), mat);
      mesh.position.set(x, a.gum, z);
      mesh.rotation.y = rot;
      g.add(mesh);
      const capMat = capMaterial(w * 1.07, h * 1.04, a.dir);
      const cap = new THREE.Mesh(getGeo(w * 1.07, h * 1.04, d * 1.12, kind, a.dir), capMat);
      cap.visible = false;
      mesh.add(cap);
      let fang = null;
      if (kind === 'canine') {
        fang = new THREE.Mesh(getGeo(w * 1.06, h * 1.03, d * 1.12, 'fang', a.dir), new THREE.MeshPhysicalMaterial(chromeBase));
        fang.visible = false;
        mesh.add(fang);
      }
      const quad = name === 'U' ? (side < 0 ? 1 : 2) : (side < 0 ? 4 : 3);
      const t = { key: `${name}${side < 0 ? 'R' : 'L'}${i}`, arch: name, i, side, h, w, d, dir: a.dir, letter: null, fdi: quad * 10 + i + 1, mesh, cap, capMat, fang, canine: kind === 'canine', style: null, ch: '' };
      mesh.userData.t = t;
      teeth.push(t);
      if (i <= 2) archPts[name].push({ side, i, p: new THREE.Vector3(x, a.gum - a.dir * 0.2, z + 0.32 * Math.cos(rot)) });
    });
  }
  const shape = new THREE.Shape();
  const outer = [], inner = [];
  for (let k = 0; k <= 40; k++) {
    const phi = -1.62 + (3.24 * k) / 40;
    outer.push([(a.A + 0.5) * Math.sin(phi), -(a.B + 0.5) * (1 - Math.cos(phi)) + a.z + 0.25]);
    inner.push([(a.A - 0.85) * Math.sin(phi), -(a.B - 0.85) * (1 - Math.cos(phi)) + a.z - 0.3]);
  }
  shape.moveTo(outer[0][0], outer[0][1]);
  outer.forEach(([x, y]) => shape.lineTo(x, y));
  inner.reverse().forEach(([x, y]) => shape.lineTo(x, y));
  shape.closePath();
  const block = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.75, bevelEnabled: true, bevelThickness: 0.22, bevelSize: 0.22, bevelSegments: 6, curveSegments: 40 }), plaster);
  block.rotation.x = Math.PI / 2;
  block.position.y = a.dir > 0 ? a.gum + 0.97 : a.gum - 0.2;
  g.add(block);
}

const bars = {};
for (const name of ['U', 'L']) {
  const a = ARCHES[name];
  const pts = [];
  for (let s = -1; s <= 1.0001; s += 0.05) {
    const len = Math.abs(s) * (a.teeth[0][0] + a.teeth[1][0] + a.teeth[2][0] * 0.5 + a.gap * 2);
    const phi = phiAtLength(a.A, a.B, len);
    pts.push(new THREE.Vector3(Math.sign(s) * (a.A + 0.2) * Math.sin(phi), a.gum - a.dir * 0.16, -(a.B) * (1 - Math.cos(phi)) + a.z + 0.3));
  }
  const bar = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.065, 10, false), new THREE.MeshPhysicalMaterial(chromeBase));
  bar.visible = false;
  root.add(bar);
  bars[name] = bar;
}

const state = { tool: 'full', ch: 'L', bar: { U: false, L: false }, gaps: false };
const letterMat = new THREE.MeshPhysicalMaterial(Object.assign({}, chromeBase, { roughness: 0.08 }));
let font = null;
new FontLoader().load('vendor/fonts/helvetiker_bold.typeface.json', (f) => { font = f; teeth.forEach(apply); scheduleShot(); });
const letterGeo = new Map();
function letterGeometry(ch) {
  if (!letterGeo.has(ch)) {
    const g = new TextGeometry(ch, { font, size: 1, depth: 0.32, curveSegments: 8, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 4 });
    g.computeBoundingBox();
    const b = g.boundingBox;
    g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z);
    g.computeBoundingBox();
    letterGeo.set(ch, g);
  }
  return letterGeo.get(ch);
}
const MODES = { full: 0, open: 1, star: 2, heart: 3, letter: 4 };

function apply(t) {
  t.cap.visible = false;
  if (t.fang) t.fang.visible = false;
  if (t.letter) { t.mesh.remove(t.letter); t.letter = null; }
  if (!t.style) return;
  if (t.style === 'vampire') { t.fang.visible = true; return; }
  if (t.style === 'letter') {
    if (!font) return;
    const g = letterGeometry(t.ch);
    const b = g.boundingBox;
    const k = Math.min((t.h * 0.56) / (b.max.y - b.min.y), (t.w * 0.78) / (b.max.x - b.min.x));
    const m = new THREE.Mesh(g, letterMat);
    m.scale.set(k, k, k * 0.9);
    m.position.set(0, -t.dir * t.h * 0.5, t.d * 0.36);
    t.mesh.add(m);
    t.letter = m;
    return;
  }
  t.capMat.userData.u.uMode.value = MODES[t.style];
  t.cap.visible = true;
}

function setTooth(t, tool) {
  if (tool === 'erase') t.style = null;
  else if (tool === 'vampire' && !t.canine) { window.lolaToast && window.lolaToast(T('cr.onlycanine')); return; }
  else if (t.style === tool && (tool !== 'letter' || t.ch === state.ch)) t.style = null;
  else { t.style = tool; t.ch = tool === 'letter' ? state.ch : ''; }
  apply(t);
  update();
}

const PRESETS = {
  top4: () => [['U', [0, 1]]],
  top6: () => [['U', [0, 1, 2]]],
  top8: () => [['U', [0, 1, 2, 3]]],
  full88: () => [['U', [0, 1, 2, 3]], ['L', [0, 1, 2, 3]]],
  vamp: () => null
};
function preset(name) {
  teeth.forEach((t) => { t.style = null; t.ch = ''; });
  state.bar.U = state.bar.L = false;
  if (name === 'vamp') {
    teeth.filter((t) => t.arch === 'L' && t.canine).forEach((t) => { t.style = 'vampire'; });
    state.bar.L = true;
  } else if (PRESETS[name]) {
    for (const [arch, idx] of PRESETS[name]()) teeth.filter((t) => t.arch === arch && idx.includes(t.i)).forEach((t) => { t.style = 'full'; });
  }
  teeth.forEach(apply);
  syncChecks();
  update();
}

function packCost(n) {
  const best = new Array(n + 1).fill(Infinity);
  best[0] = 0;
  const units = [[1, 60], [4, 200], [6, 300], [8, 350]];
  for (let k = 1; k <= n; k++) for (const [s, c] of units) if (k >= s) best[k] = Math.min(best[k], best[k - s] + c);
  return best[n];
}

const PRICE = { vampire: 70, bar: 200, gaps: 50 };
let current = { total: 0, lines: [], quote: false, summary: '', spec: [], img: '', sheet: '' };
const newRef = () => `LS${Date.now().toString(36).slice(-5).toUpperCase()}`;
let ref = newRef();
const FR = (k) => (window.I18N && window.I18N.fr[k]) || k;
const ORDER = (t) => (t.arch === 'U' ? 0 : 100) + (t.side < 0 ? 0 : 50) + t.i;
function toothName(t, tr) {
  return `${tr(t.arch === 'U' ? 'cr.top' : 'cr.bottom')} ${tr(t.side < 0 ? 'cr.right' : 'cr.left')}, ${tr(`cr.n${t.i}`)} (${t.fdi})`;
}
function styleName(t, tr) {
  return t.style === 'letter' ? `${tr('cr.t.letter')} « ${t.ch} »` : tr(`cr.t.${t.style}`);
}
function specLines(tr) {
  const out = teeth.filter((t) => t.style).sort((a, b) => ORDER(a) - ORDER(b)).map((t) => `${toothName(t, tr)} : ${styleName(t, tr)}`);
  if (state.bar.U) out.push(`${tr('cr.top')} : ${tr('cr.bar').toLowerCase()}`);
  if (state.bar.L) out.push(`${tr('cr.bottom')} : ${tr('cr.bar').toLowerCase()}`);
  if (state.gaps) out.push(tr('cr.gaps'));
  return out;
}

function update() {
  const lines = [];
  let total = 0, quote = false;
  const parts = [];
  for (const arch of ['U', 'L']) {
    const set = teeth.filter((t) => t.arch === arch && t.style && t.style !== 'vampire');
    const vamps = teeth.filter((t) => t.arch === arch && t.style === 'vampire');
    const label = T(arch === 'U' ? 'cr.top' : 'cr.bottom');
    if (set.length) {
      const c = packCost(set.length);
      total += c;
      const kinds = {};
      set.forEach((t) => { const k = t.style === 'letter' ? `${T('cr.t.letter')} ${t.ch}` : T(`cr.t.${t.style}`); kinds[k] = (kinds[k] || 0) + 1; });
      const detail = Object.entries(kinds).map(([k, n]) => `${n} ${k.toLowerCase()}`).join(', ');
      lines.push([`${label}, ${set.length} ${T(set.length > 1 ? 'cr.teeth' : 'cr.tooth')}`, `${c} €`, detail]);
      parts.push(`${label} : ${set.length} ${T(set.length > 1 ? 'cr.teeth' : 'cr.tooth')} (${detail})`);
      if (set.some((t) => ['star', 'heart', 'letter'].includes(t.style))) quote = true;
    }
    if (vamps.length) {
      const c = vamps.length * PRICE.vampire;
      total += c;
      lines.push([`${label}, ${vamps.length} ${T('cr.t.vampire').toLowerCase()}`, `${c} €`, '']);
      parts.push(`${label} : ${vamps.length} ${T('cr.t.vampire').toLowerCase()}`);
    }
    if (state.bar[arch]) {
      total += PRICE.bar;
      lines.push([`${label}, ${T('cr.bar').toLowerCase()}`, `${PRICE.bar} €`, '']);
      parts.push(`${label} : ${T('cr.bar').toLowerCase()}`);
    }
  }
  if (state.gaps && total) {
    total += PRICE.gaps;
    lines.push([T('cr.gaps'), `${PRICE.gaps} €`, '']);
    parts.push(T('cr.gaps'));
  }
  current = Object.assign(current, { total, lines, quote, summary: parts.join(' ; '), spec: specLines(T) });
  const ol = document.getElementById('cr-spec');
  ol.textContent = '';
  current.spec.forEach((line) => { const li = document.createElement('li'); li.textContent = line; ol.appendChild(li); });
  if (!current.spec.length) { const li = document.createElement('li'); li.className = 'empty'; li.textContent = T('cr.empty'); ol.appendChild(li); }
  document.getElementById('cr-ref').textContent = ref;
  scheduleShot();
  const ul = document.getElementById('cr-lines');
  ul.textContent = '';
  if (!lines.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = T('cr.empty');
    ul.appendChild(li);
  }
  for (const [a, b, c] of lines) {
    const li = document.createElement('li');
    const s = document.createElement('span'); s.textContent = a;
    if (c) { const sm = document.createElement('small'); sm.textContent = c; s.appendChild(sm); }
    const bb = document.createElement('b'); bb.textContent = b;
    li.append(s, bb);
    ul.appendChild(li);
  }
  document.getElementById('cr-total').textContent = `${total} €`;
  document.getElementById('cr-devis').textContent = quote ? T('cr.quote') : '';
  document.getElementById('cr-add').disabled = !total;
}

const tools = [...document.querySelectorAll('.cr-tools button')];
const letterBox = document.querySelector('.cr-letter');
tools.forEach((b) => b.addEventListener('click', () => {
  state.tool = b.dataset.tool;
  tools.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  letterBox.hidden = state.tool !== 'letter';
}));
const chInput = document.getElementById('cr-char');
chInput.addEventListener('input', () => {
  const v = chInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(-1);
  chInput.value = v;
  if (v) state.ch = v;
});
document.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => preset(b.dataset.preset)));
const chkU = document.getElementById('cr-bar-u'), chkL = document.getElementById('cr-bar-l'), chkG = document.getElementById('cr-gaps');
function syncChecks() {
  chkU.checked = state.bar.U; chkL.checked = state.bar.L; chkG.checked = state.gaps;
  bars.U.visible = state.bar.U; bars.L.visible = state.bar.L;
}
chkU.addEventListener('change', () => { state.bar.U = chkU.checked; syncChecks(); update(); });
chkL.addEventListener('change', () => { state.bar.L = chkL.checked; syncChecks(); update(); });
chkG.addEventListener('change', () => { state.gaps = chkG.checked; update(); });

const capCam = new THREE.PerspectiveCamera(23, 4 / 3, 0.1, 100);
capCam.position.set(0, 0.9, 17.5);
capCam.lookAt(0, -0.35, -0.6);
let shotTimer = 0;
function scheduleShot() { clearTimeout(shotTimer); shotTimer = setTimeout(shoot, 350); }
function shoot() {
  const W = 1200, H = 900;
  const prevHover = hover;
  if (hover) hover.mesh.material.emissive.setHex(0x000000);
  const pr = renderer.getPixelRatio();
  const size = renderer.getSize(new THREE.Vector2());
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.render(scene, capCam);
  const img = canvas.toDataURL('image/jpeg', 0.9);
  renderer.setPixelRatio(pr);
  renderer.setSize(size.x, size.y, false);
  renderer.render(scene, camera);
  if (prevHover) prevHover.mesh.material.emissive.setHex(0x3a3a3a);
  const marks = teeth.filter((t) => t.style).map((t) => {
    const p = (t.dir > 0 ? t.mesh.localToWorld(new THREE.Vector3(0, -t.h * 1.22, 0.2)) : t.mesh.localToWorld(new THREE.Vector3(0, -0.55, 0.9))).project(capCam);
    return { fdi: t.fdi, x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H, up: t.dir > 0 };
  });
  current.img = img;
  buildSheet(img, marks);
}
function buildSheet(img, marks) {
  const pic = new Image();
  pic.onload = () => {
    const lines = specLines(FR);
    const W = 1200, P = 60, top = 190, picH = 900;
    const H = top + picH + 120 + Math.max(1, lines.length) * 46 + 200;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d');
    x.fillStyle = '#f5f5f3'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#000';
    x.font = '600 56px "Inter Tight", Helvetica, Arial, sans-serif';
    x.fillText('LOLASHARK', P, 95);
    x.font = '500 24px "Inter Tight", Helvetica, Arial, sans-serif';
    x.fillText(`${FR('cr.sheettitle')}`, P, 140);
    x.textAlign = 'right';
    x.fillText(`${FR('cr.refl')} ${ref}`, W - P, 95);
    x.fillStyle = '#6d6d6a';
    x.fillText(new Date().toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }), W - P, 140);
    x.textAlign = 'left';
    x.drawImage(pic, 0, top, W, picH);
    x.font = '600 22px "Inter Tight", Helvetica, Arial, sans-serif';
    x.fillStyle = '#ffffff';
    x.fillText(`← ${FR('cr.clientright').toUpperCase()}`, 36, top + 50);
    x.textAlign = 'right';
    x.fillText(`${FR('cr.clientleft').toUpperCase()} →`, W - 36, top + 50);
    x.textAlign = 'center';
    marks.forEach((m) => {
      const yy = top + m.y + (m.up ? 26 : 0);
      x.fillStyle = m.up ? '#ffffff' : '#000000';
      x.beginPath(); x.arc(m.x, yy, 20, 0, Math.PI * 2); x.fill();
      x.fillStyle = m.up ? '#000000' : '#ffffff';
      x.font = '600 17px "Inter Tight", Helvetica, Arial, sans-serif';
      x.fillText(String(m.fdi), m.x, yy + 6);
    });
    x.textAlign = 'left';
    let y = top + picH + 70;
    x.fillStyle = '#000';
    x.font = '600 30px "Inter Tight", Helvetica, Arial, sans-serif';
    x.fillText(FR('cr.detail'), P, y);
    y += 50;
    x.font = '500 24px "Inter Tight", Helvetica, Arial, sans-serif';
    (lines.length ? lines : [FR('cr.empty')]).forEach((l) => { x.fillText(l, P, y); y += 46; });
    y += 30;
    x.fillRect(P, y, W - P * 2, 2);
    y += 60;
    x.font = '600 40px "Inter Tight", Helvetica, Arial, sans-serif';
    x.fillText(`${FR('cr.estimate')} : ${current.total} €`, P, y);
    if (current.quote) { x.font = '500 22px "Inter Tight", Helvetica, Arial, sans-serif'; x.fillStyle = '#6d6d6a'; x.fillText(FR('cr.quote'), P, y + 40); }
    current.sheet = c.toDataURL('image/jpeg', 0.85);
    const shot = document.getElementById('cr-shot');
    shot.src = current.sheet;
    const dl = document.getElementById('cr-dl');
    dl.href = current.sheet;
    dl.download = `fiche-${ref}.jpg`;
  };
  pic.src = img;
}

document.getElementById('cr-add').addEventListener('click', () => {
  if (!current.total || !window.lolaAddCustom) return;
  clearTimeout(shotTimer);
  shoot();
  setTimeout(() => {
    window.lolaAddCustom({ name: `${T('cr.itemname')} ${ref}`, price: current.total, ref, img: current.sheet, thumb: current.img, note: specLines(T).join(' ; ') + (current.quote ? ` ; ${T('cr.quote')}` : '') });
    ref = newRef();
    document.getElementById('cr-ref').textContent = ref;
    scheduleShot();
  }, 120);
});
document.getElementById('cr-quote').addEventListener('click', () => {
  const msg = document.querySelector('#form textarea[name=msg]');
  if (msg) msg.value = `${FR('cr.itemname')} ${ref}\n${specLines(FR).join('\n') || FR('cr.empty')}\n${FR('cr.estimate')} : ${current.total} €`;
});
window.addEventListener('lola:lang', update);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, -0.75, -0.6);
controls.enablePan = false;
controls.enableDamping = true;
controls.minDistance = 8;
controls.maxDistance = 20;
controls.minPolarAngle = Math.PI * 0.25;
controls.maxPolarAngle = Math.PI * 0.62;
controls.minAzimuthAngle = -Math.PI * 0.45;
controls.maxAzimuthAngle = Math.PI * 0.45;
controls.enableZoom = !mobile;

const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const meshes = teeth.map((t) => t.mesh);
let hover = null, down = null;
function pick(ev) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(meshes, true)[0];
  if (!hit) return null;
  let o = hit.object;
  while (o && !o.userData.t) o = o.parent;
  return o ? o.userData.t : null;
}
function setHover(t) {
  if (hover === t) return;
  if (hover) hover.mesh.material.emissive.setHex(0x000000);
  hover = t;
  if (hover) hover.mesh.material.emissive.setHex(0x3a3a3a);
  canvas.style.cursor = hover ? 'pointer' : 'grab';
}
const tip = document.getElementById('cr-tip');
function showTip(t, e, keep) {
  if (!t) { tip.hidden = true; return; }
  const r = stage.getBoundingClientRect();
  tip.textContent = t.style ? `${toothName(t, T)} : ${styleName(t, T)}` : toothName(t, T);
  tip.style.left = `${Math.min(e.clientX - r.left + 14, r.width - 220)}px`;
  tip.style.top = `${e.clientY - r.top + 14}px`;
  tip.hidden = false;
  clearTimeout(tip._t);
  if (keep) tip._t = setTimeout(() => { tip.hidden = true; }, 2200);
}
canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { const t = pick(e); setHover(t); showTip(t, e); } });
canvas.addEventListener('pointerleave', () => { setHover(null); tip.hidden = true; });
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down = null; return; }
  down = null;
  const t = pick(e);
  if (t) { setTooth(t, state.tool); showTip(t, e, true); }
});

function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.position.setLength(Math.max(13, 7.6 / (Math.tan(THREE.MathUtils.degToRad(15)) * Math.min(1, camera.aspect)) * 0.62));
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);
resize();

let visible = false;
function loop() {
  requestAnimationFrame(loop);
  const r = stage.getBoundingClientRect();
  visible = r.bottom > 0 && r.top < innerHeight;
  if (!visible) return;
  controls.update();
  renderer.render(scene, camera);
}
loop();
preset('top6');
stage.classList.add('ready');
