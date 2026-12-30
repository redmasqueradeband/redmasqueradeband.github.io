// A Quiet Collapse – 3D digipak (three.js)
// Units: millimetres. Digipak lies on a table (XZ plane), thickness along +Y.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { buildDigipak, makeLabel, studioEnv, W, H, T, S } from './digipak-model.js';

const A = 'assets/digipak/';
const RED = 0xE11220;

export function initDigipak(host, { onBooklet } = {}) {
  // ---------- renderer / scene ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.environment = studioEnv(renderer);

  const camera = new THREE.PerspectiveCamera(28, 1, 20, 2000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 220; controls.maxDistance = 900;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.rotateSpeed = 0.7;

  // lights: soft key from front-left, cool fill, thin red rim from behind
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(-160, 320, 220); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 50, far: 900 });
  key.shadow.radius = 6; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.5;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfd4ff, 0.35); fill.position.set(260, 120, 200); scene.add(fill);
  const rim = new THREE.DirectionalLight(RED, 1.4); rim.position.set(80, 60, -320); scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.ShadowMaterial({ opacity: 0.55 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -T - 0.05; ground.receiveShadow = true;
  scene.add(ground);

  // ---------- textures ----------
  const loader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const tex = (f) => { const t = loader.load(A + f, () => (dirty = true)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return t; };

  const label = makeLabel(); label.addEventListener('loaded', () => (dirty = true));
  const M = buildDigipak({ tex, label });
  const root = new THREE.Group(); scene.add(root);
  const { body, spine, cover, booklet, cd, cdHolder, bkBody, bkFront, frontFace, backFace, BK } = M;
  root.add(body);

  // ---------- state & animation ----------
  const st = { open: 0, flip: 0, bk: 0, cdLift: 0, cdSpin: 0 };
  const goal = { open: 0, flip: 0, bk: 0, cdLift: 0 };
  let camGoal = null, dirty = true;
  const VIEWS = {
    front: { pos: [-95, 250, 235], target: [0, 0, 0] },
    back: { pos: [95, 250, 235], target: [0, 0, 0] },
    open: { pos: [0, 330, 215], target: [0, 0, 8] },
  };
  let current = 'front';
  // move the camera back on narrow screens so the whole object stays in frame
  function viewPos(v) {
    const s = VIEWS[v], need = v === 'open' ? 1.75 : 1.0, aspect = camera.aspect || 1;
    const k = Math.max(1, need / aspect) * (aspect < 0.9 ? 0.82 : 1);
    return new THREE.Vector3(...s.pos).sub(new THREE.Vector3(...s.target)).multiplyScalar(k).add(new THREE.Vector3(...s.target));
  }
  function setView(v) {
    current = v; userMoved = false;
    goal.open = v === 'open' ? 1 : 0; goal.flip = v === 'back' ? 1 : 0;
    if (v !== 'open') { goal.bk = 0; goal.cdLift = 0; }
    camGoal = { pos: viewPos(v), target: new THREE.Vector3(...VIEWS[v].target) };
    dirty = true;
  }
  const ease = (a, b, k) => a + (b - a) * k;

  function pose() {
    const a = st.open;
    spine.rotation.z = -(Math.PI / 2) * (1 - a);
    cover.rotation.z = -(Math.PI / 2) * (1 - a);
    // centre the object: closed spans x:[0,W], open spans x:[-W-S, W]
    const cx = ease(W / 2, -S / 2, a);
    body.position.x = -cx;
    // flip over for the back view (around the long axis), lifting it while it turns
    const f = st.flip, c = ((S - T) / 2) * (1 - a);
    root.rotation.z = Math.PI * f;
    body.position.y = -c;
    root.position.y = c + Math.sin(Math.PI * f) * 45;
    // booklet: fully inside when closed, peeking out when open, pulled out on demand
    booklet.position.set(-W + BK / 2 + 2 - st.open * 16 - st.bk * 72, st.bk * 6, 0);
    // CD
    cdHolder.position.y = M.cdRestY + st.cdLift * 26;
    cd.rotation.y = st.cdSpin;
  }

  // ---------- interaction: click CD / booklet ----------
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  let downAt = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;   // it was a drag
    const r = renderer.domElement.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects([cd, bkBody, bkFront, frontFace, backFace], false)[0];
    if (!hit) return;
    if (hit.object === cd) { if (st.open > 0.9) { goal.cdLift = goal.cdLift ? 0 : 1; dirty = true; } else host.dispatchEvent(new CustomEvent('dp:view', { detail: 'open' })); }
    else if (hit.object === bkBody || hit.object === bkFront) { pullBooklet(); }
    else host.dispatchEvent(new CustomEvent('dp:view', { detail: 'open' }));
  });
  renderer.domElement.addEventListener('pointermove', (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const over = ray.intersectObjects([cd, bkBody, bkFront], false).length > 0;
    renderer.domElement.style.cursor = over ? 'pointer' : 'grab';
  });
  function pullBooklet() {
    if (st.open < 0.9) { setView('open'); host.dispatchEvent(new CustomEvent('dp:view', { detail: 'open' })); setTimeout(pullBooklet, 900); return; }
    goal.bk = 1; dirty = true; setTimeout(() => onBooklet && onBooklet(), 650);
  }

  // ---------- size / loop ----------
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < 0.9 ? 40 : 28;       // portrait phones need a wider lens
    camera.updateProjectionMatrix(); dirty = true;
    if (typeof current !== 'undefined' && !userMoved) camGoal = { pos: viewPos(current), target: new THREE.Vector3(...VIEWS[current].target) };
  }
  let userMoved = false;
  new ResizeObserver(resize).observe(host);

  camera.position.set(...VIEWS.front.pos); controls.target.set(0, 0, 0); controls.update();
  controls.addEventListener('start', () => { camGoal = null; userMoved = true; });
  controls.addEventListener('change', () => (dirty = true));

  let visible = true, last = performance.now();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(host);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function loop(now) {
    requestAnimationFrame(loop);
    if (!visible) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const k = reduce ? 1 : 1 - Math.exp(-dt * 4.2);
    let moving = false;
    for (const p of ['open', 'flip', 'bk', 'cdLift']) {
      const d = goal[p] - st[p]; if (Math.abs(d) > 1e-4) { st[p] += d * k; moving = true; } else st[p] = goal[p];
    }
    if (st.cdLift > 0.01) { st.cdSpin += dt * 2.2 * st.cdLift; moving = true; }
    if (camGoal) {
      camera.position.lerp(camGoal.pos, k); controls.target.lerp(camGoal.target, k);
      if (camera.position.distanceTo(camGoal.pos) < 0.5) camGoal = null; moving = true;
    }
    if (moving || dirty) { pose(); dirty = false; }
    controls.update();
    renderer.render(scene, camera);
  }
  resize(); camera.position.copy(viewPos('front'));
  pose(); requestAnimationFrame(loop);

  return { setView, pullBooklet };
}

