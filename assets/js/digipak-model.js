// A Quiet Collapse – digipak geometry & materials (shared by the page viewer and the merch render)
// Units: millimetres. Lies on the XZ plane, thickness along +Y.
import * as THREE from 'three';

export const W = 140, H = 127;   // panel
export const T = 1.6;            // board thickness
export const S = 9.5;            // spine width
const BK = 118;                  // booklet width

// ---------- shapes ----------
function rrect(w, h, r, P = THREE.Shape) {
  const s = new P(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
// extrude a shape upward: occupies y in [y0, y0+depth] (bevel included), shape "up" -> -Z
function slabFrom(shape, depth, y0, bevel = 0, seg = 2, curve = 16) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, depth - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: seg, curveSegments: curve });
  g.rotateX(-Math.PI / 2); g.translate(0, y0 + bevel, 0);
  return g;
}
// flat printed face with rounded corners; image up -> u, facing n (never mirrored)
function printGeo(w, h, r, n, u) {
  const g = new THREE.ShapeGeometry(rrect(w, h, r), 12);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  const rr = new THREE.Vector3().crossVectors(u, n);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(rr, u, n));
  return g;
}
const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0), FAR = new THREE.Vector3(0, 0, -1), LEFT = new THREE.Vector3(-1, 0, 0);

// ---------- materials ----------
// glossy laminated print: paper underneath, lacquer on top
const gloss = (map) => new THREE.MeshPhysicalMaterial({ map, roughness: 0.5, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.85 });
function clearPlastic() {   // crystal polystyrene
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.02, transmission: 1, thickness: 2.2, ior: 1.59,
    attenuationColor: new THREE.Color(0xbfdcd2), attenuationDistance: 3.5, specularIntensity: 1, specularColor: 0xffffff,
    envMapIntensity: 1.5, side: THREE.FrontSide });
}

// ---------- page-edge texture for the booklet ----------
function pageEdges() {
  const c = document.createElement('canvas'); c.width = 8; c.height = 64; const x = c.getContext('2d');
  for (let i = 0; i < 64; i++) { const v = 214 + ((i * 37) % 23); x.fillStyle = `rgb(${v},${v - 3},${v - 9})`; x.fillRect(0, i, 8, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- CD label ----------
// texture spans the full 120 mm disc; real artwork stops at the clear hub (r ≈ 11.5 mm)
export function makeLabel(base = 'assets/') {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const x = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  x.fillStyle = '#0c0c0d'; x.fillRect(0, 0, 1024, 1024);
  const art = new Image(); art.onload = () => { x.drawImage(art, 0, 0, 1024, 1024); t.needsUpdate = true; t.dispatchEvent({ type: 'loaded' }); };
  art.src = base + 'digipak/cd.jpg';
  return t;
}

// ---------- the model ----------
// tex(file) -> THREE.Texture (relative to assets/digipak/)
export function buildDigipak({ tex, label }) {
  const P = {};
  const edgeMat = new THREE.MeshPhysicalMaterial({ color: 0x19191b, roughness: 0.55, clearcoat: 0.7, clearcoatRoughness: 0.15 });
  const shadowy = (m) => { m.castShadow = m.receiveShadow = true; return m; };
  const R = 1.6;     // corner radius of the boards

  const body = new THREE.Group(); P.body = body;

  // ---- base panel (right): x in [0, W]
  const base = new THREE.Group(); body.add(base); P.base = base;
  const baseShape = rrect(W, H, R);
  const baseBoard = shadowy(new THREE.Mesh(slabFrom(baseShape, T, -T, 0.25), edgeMat));
  baseBoard.position.x = W / 2; base.add(baseBoard);
  const inR = shadowy(new THREE.Mesh(printGeo(W - 0.6, H - 0.6, R, UP, FAR), gloss(tex('inside-right.jpg'))));
  inR.position.set(W / 2, 0.05, 0); base.add(inR);
  P.backFace = shadowy(new THREE.Mesh(printGeo(W - 0.6, H - 0.6, R, DOWN, FAR), gloss(tex('back.jpg'))));
  P.backFace.position.set(W / 2, -T - 0.05, 0); base.add(P.backFace);

  // ---- clear tray
  const plastic = clearPlastic();
  const TW = 134, TH = 124, TR = 3.2;
  const tray = new THREE.Group(); tray.position.set(W / 2 + 1.5, 0.1, 0); base.add(tray); P.tray = tray;
  const FLOOR = 0.7;
  tray.add(shadowy(new THREE.Mesh(slabFrom(rrect(TW, TH, TR), FLOOR, 0, 0.15), plastic)));
  // raised platform with the disc well and two thumb notches (left/right)
  const plat = rrect(TW, TH, TR);
  const well = new THREE.Path(), N = 240, RW = 60.9, NOTCH = 4.2, NW = 0.24;
  for (let i = 0; i <= N; i++) {
    const a = -(i / N) * Math.PI * 2;                       // clockwise for a hole
    const d = Math.min(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))));
    const r = RW + (d < NW ? NOTCH * 0.5 * (1 + Math.cos(Math.PI * d / NW)) : 0);
    i ? well.lineTo(Math.cos(a) * r, Math.sin(a) * r) : well.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  plat.holes.push(well);
  const PH = 3.0;
  tray.add(shadowy(new THREE.Mesh(slabFrom(plat, PH, FLOOR, 0.45, 3, 24), plastic)));
  // centre hub: shoulder ring the disc rests on + rosette of flexible petals + push button
  const HUBY = FLOOR;
  const shoulder = new THREE.Shape(); shoulder.absarc(0, 0, 13.5, 0, Math.PI * 2, false);
  const sh = new THREE.Path(); sh.absarc(0, 0, 7.9, 0, Math.PI * 2, true); shoulder.holes.push(sh);
  tray.add(new THREE.Mesh(slabFrom(shoulder, 0.9, HUBY, 0.2, 2, 48), plastic));
  const petals = 12;
  for (let i = 0; i < petals; i++) {
    const a0 = (i / petals) * Math.PI * 2 + 0.06, a1 = ((i + 1) / petals) * Math.PI * 2 - 0.06;
    const s = new THREE.Shape(); s.absarc(0, 0, 7.4, a0, a1, false); s.absarc(0, 0, 4.6, a1, a0, true);
    tray.add(new THREE.Mesh(slabFrom(s, 3.4, HUBY, 0.35, 2, 8), plastic));
  }
  const btn = new THREE.Shape(); btn.absarc(0, 0, 3.6, 0, Math.PI * 2, false);
  tray.add(new THREE.Mesh(slabFrom(btn, 2.0, HUBY, 0.5, 3, 32), plastic));

  // ---- CD: printed area r 11.5–60, clear polycarbonate hub r 7.5–11.5 with stacking ring, silver data side underneath
  const CD_T = 1.2, CDY = HUBY + 0.9;
  const ring = (r0, r1) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0, r0, 0, Math.PI * 2, true); s.holes.push(h); return s; };
  const cdGeo = slabFrom(ring(11.5, 60), CD_T, 0, 0, 1, 128);
  label.repeat.set(1 / 120, 1 / 120); label.offset.set(0.5, 0.5);
  const cdTop = new THREE.MeshPhysicalMaterial({ map: label, roughness: 0.38, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.9 });
  const cdEdge = new THREE.MeshStandardMaterial({ color: 0xd9dde0, metalness: 1, roughness: 0.15 });
  const cd = shadowy(new THREE.Mesh(cdGeo, [cdTop, cdEdge])); P.cd = cd;
  const hubClear = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transmission: 1, thickness: 1.2, ior: 1.58,
    attenuationColor: new THREE.Color(0xe4eef2), attenuationDistance: 14, envMapIntensity: 1.5 });
  cd.add(new THREE.Mesh(slabFrom(ring(7.5, 11.6), CD_T, 0, 0, 1, 96), hubClear));
  const stack = new THREE.Mesh(new THREE.TorusGeometry(10.2, 0.28, 8, 96), hubClear); stack.rotation.x = Math.PI / 2; stack.position.y = CD_T; cd.add(stack);
  const under = new THREE.Mesh(new THREE.RingGeometry(11.6, 59.6, 128), new THREE.MeshPhysicalMaterial({
    color: 0xeef1f3, metalness: 1, roughness: 0.06, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 900], side: THREE.DoubleSide }));
  under.rotation.x = Math.PI / 2; under.position.y = 0.02; cd.add(under);
  const cdHolder = new THREE.Group(); cdHolder.position.set(W / 2 + 1.5, CDY + 0.1, 0); base.add(cdHolder); cdHolder.add(cd);
  P.cdHolder = cdHolder; P.cdRestY = CDY + 0.1;

  // ---- spine x in [-S, 0]
  const spine = new THREE.Group(); body.add(spine); P.spine = spine;
  const spineBoard = shadowy(new THREE.Mesh(new THREE.BoxGeometry(S, T, H - 0.2), edgeMat)); spineBoard.position.set(-S / 2, -T / 2, 0); spine.add(spineBoard);
  const spineFace = shadowy(new THREE.Mesh(printGeo(S, H - 0.6, 0.01, DOWN, FAR), gloss(tex('spine.jpg'))));
  spineFace.position.set(-S / 2, -T - 0.05, 0); spine.add(spineFace);

  // ---- cover (left panel) in its own frame, hinged at the end of the spine; x in [-W, 0]
  const cover = new THREE.Group(); cover.position.x = -S; spine.add(cover); P.cover = cover;
  const coverBoard = shadowy(new THREE.Mesh(slabFrom(rrect(W, H, R), T, -T, 0.25), edgeMat)); coverBoard.position.x = -W / 2; cover.add(coverBoard);
  P.frontFace = shadowy(new THREE.Mesh(printGeo(W - 0.6, H - 0.6, R, DOWN, FAR), gloss(tex('front.jpg'))));
  P.frontFace.position.set(-W / 2, -T - 0.05, 0); cover.add(P.frontFace);
  // booklet in the pocket, sliding out from the panel's outer (left) edge
  const booklet = new THREE.Group(); cover.add(booklet); P.booklet = booklet; P.BK = BK;
  const pe = pageEdges(); pe.wrapS = pe.wrapT = THREE.RepeatWrapping;
  const paper = new THREE.MeshStandardMaterial({ map: pe, roughness: 0.9 });
  const bkCover = new THREE.MeshPhysicalMaterial({ color: 0x151515, roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.08 });
  P.bkBody = shadowy(new THREE.Mesh(new THREE.BoxGeometry(BK, 2.0, 120), [paper, paper, bkCover, bkCover, paper, paper]));
  P.bkBody.position.y = 1.05; booklet.add(P.bkBody);
  P.bkFront = shadowy(new THREE.Mesh(printGeo(BK, 120, 0.4, UP, FAR), gloss(tex('booklet/s03-R.jpg'))));
  P.bkFront.position.y = 2.1; booklet.add(P.bkFront);
  // pocket: a thin glossy flap printed with the inside-left artwork, glued on three sides
  const flap = shadowy(new THREE.Mesh(slabFrom(rrect(W - 1, H - 1, R), 0.35, 2.25, 0.1), edgeMat)); flap.position.x = -W / 2; cover.add(flap);
  const inL = shadowy(new THREE.Mesh(printGeo(W - 1.4, H - 1.4, R, UP, FAR), gloss(tex('inside-left.jpg'))));
  inL.position.set(-W / 2, 2.68, 0); cover.add(inL);
  for (const z of [-(H / 2) + 1.2, H / 2 - 1.2]) {   // glued side strips that make the pocket
    const g = new THREE.Mesh(new THREE.BoxGeometry(W - 3, 2.25, 1.6), edgeMat); g.position.set(-W / 2 - 1, 1.12, z); cover.add(g);
  }
  return P;
}

// ---------- studio environment for reflections ----------
// black room + a few softboxes: glossy surfaces get crisp highlight bands instead of a milky veil
export function studioEnv(renderer) {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ color: 0x060607, side: THREE.BackSide })));
  const box = (w, h, inten, color, pos, look) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(inten), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(...look); env.add(m);
  };
  box(26, 7, 6.0, 0xffffff, [-14, 30, 10], [0, 0, 0]);     // main strip softbox, above-left
  box(5, 30, 3.0, 0xdde8ff, [32, 12, 6], [0, 0, 0]);       // tall strip on the right
  box(60, 4, 2.2, 0xffffff, [6, 34, -20], [0, 0, 0]);     // big softbox behind & above: the band that runs over glossy horizontal surfaces
  box(30, 3, 5.0, 0xffffff, [0, 14, -40], [0, 0, 0]);      // thin hard strip for crisp edge highlights
  box(14, 10, 2.2, 0xE11220, [-6, 8, -34], [0, 0, 0]);     // red card behind (brand rim)
  box(40, 40, 0.18, 0xffffff, [0, 40, 0], [0, 0, 0]);      // faint overhead bounce so blacks keep shape
  const pm = new THREE.PMREMGenerator(renderer);
  const t = pm.fromScene(env, 0.02).texture; pm.dispose();
  return t;
}
