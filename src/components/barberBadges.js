import * as THREE from 'three';
import {
  BAND_BEND, BAND_COLUMNS, BEVEL, CLAMP_BODY, EYELET_RADIUS, FLIP_SPIN, FOV, JOINTS, RING_RADIUS, RING_TUBE, SAMPLES,
  STRAP_WIDTH, THICKNESS, buildBandGeometry, buildCardGeometry, buildClampGeometry, buildEnvironment, buildGrainTexture,
  buildWeaveTexture, cardLayout, configureSimulation, createSimulation, makeCanvasTexture, paintStrap, placeHanging,
  stepSimulation
} from './Lanyard';

const INK = '#1b1c18';
const PAPER = '#f1e7d3';
const OLIVE = '#5b5e42';
const RED = '#b4232a';
const FACE = { width: 1024, height: 1440 };
const PHOTO = { top: 226, height: 960 };
const STRAP = STRAP_WIDTH * 0.8;
const MAX_PIXELS = 2_400_000;
/** Uneven straps, so the row reads as hung by hand. */
const DROP = [0.1, 0.46, 0.2, 0.52, 0.04, 0.36];

const breathe = () => new Promise(done => setTimeout(done));

const loadPhoto = src =>
  new Promise(resolve => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => image.decode().then(() => resolve(image), () => resolve(image));
    image.onerror = () => resolve(null);
    image.src = src;
  });

const newFace = color => {
  const canvas = document.createElement('canvas');
  canvas.width = FACE.width;
  canvas.height = FACE.height;
  const c = canvas.getContext('2d');
  c.fillStyle = color;
  c.fillRect(0, 0, FACE.width, FACE.height);
  return [canvas, c];
};

const drawMark = (c, x, y, size, color) => {
  c.strokeStyle = c.fillStyle = color;
  c.lineWidth = size * 0.06;
  c.strokeRect(x + c.lineWidth / 2, y + c.lineWidth / 2, size - c.lineWidth, size - c.lineWidth);
  c.font = `700 ${size * 0.62}px Outfit`;
  c.textAlign = 'center';
  c.fillText('sb', x + size / 2, y + size * 0.7);
};

const paintFront = (photo, name, role, number) => {
  const [canvas, c] = newFace(PAPER);
  drawMark(c, 60, 88, 104, INK);
  c.fillStyle = INK;
  c.font = '700 54px Outfit';
  c.textAlign = 'right';
  c.fillText('Men’s Salon', 964, 128);
  c.fillText('Rajkot', 964, 186);
  if (photo) {
    // Fill the window from the top of the head down.
    const scale = Math.max(FACE.width / photo.width, PHOTO.height / photo.height);
    const [w, h] = [FACE.width / scale, PHOTO.height / scale];
    c.imageSmoothingQuality = 'high';
    c.drawImage(photo, (photo.width - w) / 2, 0, w, h, 0, PHOTO.top, FACE.width, PHOTO.height);
  }
  const base = PHOTO.top + PHOTO.height;
  c.fillStyle = RED;
  c.fillRect(0, base, FACE.width, 14);
  c.fillStyle = INK;
  c.textAlign = 'left';
  let size = 138;
  do c.font = `700 ${size}px Outfit`;
  while (c.measureText(name).width > 690 && (size -= 4) > 50);
  c.fillText(name, 58, base + 152);
  if (role) {
    c.fillStyle = OLIVE;
    c.font = '600 48px Outfit';
    c.fillText(role, 64, base + 214);
  }
  c.fillStyle = RED;
  c.textAlign = 'right';
  c.font = '700 138px Outfit';
  c.fillText(number, 962, base + 152);
  return canvas;
};

const paintBack = number => {
  const [canvas, c] = newFace(OLIVE);
  // Barber stripes along the foot of the card
  c.save();
  c.beginPath();
  c.rect(0, 1240, FACE.width, 200);
  c.clip();
  c.fillStyle = PAPER;
  c.fillRect(0, 1240, FACE.width, 200);
  for (let i = -4; i < 14; i++) {
    c.fillStyle = i % 2 ? RED : INK;
    const x = i * 128;
    c.beginPath();
    c.moveTo(x, 1440);
    c.lineTo(x + 200, 1240);
    c.lineTo(x + 264, 1240);
    c.lineTo(x + 64, 1440);
    c.fill();
  }
  c.restore();
  drawMark(c, 332, 330, 360, PAPER);
  c.fillStyle = PAPER;
  c.textAlign = 'center';
  c.font = "italic 600 116px 'Cormorant Garamond'";
  c.fillText('Behind every cut.', 512, 860);
  c.font = '500 44px Outfit';
  c.fillText(`Badge ${number}. If found, please return to`, 512, 1050);
  c.fillText('Sandy Men’s Salon, Rajkot.', 512, 1112);
  return canvas;
};

/** The words woven along every strap. */
const paintRibbon = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 1180;
  canvas.height = 192;
  const c = canvas.getContext('2d');
  c.fillStyle = OLIVE;
  c.fillRect(0, 0, 1180, 192);
  c.fillStyle = '#d9c9a0';
  c.fillRect(0, 12, 1180, 5);
  c.fillRect(0, 175, 1180, 5);
  c.fillStyle = PAPER;
  c.textBaseline = 'middle';
  c.font = '700 92px Outfit';
  c.fillText('SANDY MEN’S SALON', 60, 101);
  c.fillStyle = RED;
  c.beginPath();
  c.arc(1100, 97, 17, 0, 7);
  c.fill();
  return canvas;
};

const PHYSICS = {
  gravity: 40, hold: 150, stiffness: 1600, spring: 40, bandDamping: 30, linearDrag: 1.1, angularDrag: 1.9, air: 0.15,
  broadside: 0.5, spinAir: 0.03, nodeDrag: 2, nodeAir: 0.2, twist: 30, twistDamping: 3, grip: 40, gripDamping: 6
};

/**
 * Hangs a row of staff badges in one scene. Every badge has its own strap and swings on its own;
 * the pointer brushes them, drags them and turns them over.
 */
export async function hangBadges({ host, people, reduced, onReady, onLost }, signal) {
  const [photos] = await Promise.all([
    Promise.all(people.map(person => loadPhoto(person.src))),
    document.fonts.load('700 100px Outfit', 'Sandy'),
    document.fonts.load('500 44px Outfit', 'Sandy'),
    document.fonts.load("italic 600 100px 'Cormorant Garamond'", 'Behind')
  ]);
  if (signal.aborted) return;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  const trash = [renderer];
  const keep = thing => (trash.push(thing), thing);
  const dispose = () => trash.forEach(thing => thing.dispose());
  const quit = () => signal.aborted && (dispose(), true);
  renderer.toneMapping = THREE.NeutralToneMapping;
  const canvas = renderer.domElement;
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  scene.environment = keep(buildEnvironment(renderer)).texture;
  scene.environmentIntensity = 0.85;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
  const sun = new THREE.DirectionalLight(0xfff1da, 1.7);
  sun.position.set(-2.5, 4, 6);
  scene.add(sun);

  const layout = cardLayout('portrait', 0.32);
  const card = buildCardGeometry(layout);
  keep(card.body);
  keep(card.face);
  const grain = keep(buildGrainTexture());
  const weave = keep(buildWeaveTexture());
  const ribbon = document.createElement('canvas');
  const tileRatio = paintStrap(ribbon, paintRibbon(), [0.36, 0.37, 0.26]);
  const strapMap = keep(makeCanvasTexture(ribbon, anisotropy));
  strapMap.wrapT = THREE.RepeatWrapping;
  weave.repeat.set(2, 2 * tileRatio);
  const paper = map =>
    keep(new THREE.MeshPhysicalMaterial({
      map, normalMap: grain, normalScale: new THREE.Vector2(0.05, 0.05), roughness: 0.55, clearcoat: 0.55, clearcoatRoughness: 0.12
    }));
  const edge = keep(new THREE.MeshStandardMaterial({ color: '#d8cbb0', roughness: 0.4 }));
  const metal = keep(new THREE.MeshStandardMaterial({ color: '#e4b965', metalness: 1, roughness: 0.2 }));
  const strap = keep(new THREE.MeshStandardMaterial({
    map: strapMap, normalMap: weave, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.75, side: THREE.DoubleSide
  }));
  const ringShape = keep(new THREE.TorusGeometry(RING_RADIUS, RING_TUBE, 14, 48));
  const eyeletShape = keep(new THREE.TorusGeometry(EYELET_RADIUS, 0.0105, 10, 28));
  const clampShape = keep(buildClampGeometry(STRAP));

  const badges = [];
  for (const [i, person] of people.entries()) {
    // Painting a card takes a few milliseconds, so one at a time.
    await breathe();
    if (quit()) return;
    const number = String(i + 1).padStart(2, '0');
    const front = keep(makeCanvasTexture(paintFront(photos[i], person.name || 'Barber', person.role, number), anisotropy));
    const back = keep(makeCanvasTexture(paintBack(number), anisotropy));
    renderer.initTexture(front);
    await breathe();
    if (quit()) return;
    renderer.initTexture(back);

    const group = new THREE.Group();
    const body = new THREE.Mesh(card.body, edge);
    const face = new THREE.Mesh(card.face, paper(front));
    const rear = new THREE.Mesh(card.face, paper(back));
    face.position.z = THICKNESS / 2 + BEVEL + 0.0006;
    rear.position.z = -face.position.z;
    rear.rotation.y = Math.PI;
    const ring = new THREE.Mesh(ringShape, metal);
    ring.rotation.y = Math.PI / 2 - 0.7;
    ring.position.y = layout.ringY;
    group.add(body, face, rear, ring);
    const band = new THREE.Mesh(keep(buildBandGeometry(SAMPLES)), strap);
    band.frustumCulled = false;
    const clasp = new THREE.Group();
    const clampMesh = new THREE.Mesh(clampShape, metal);
    clampMesh.position.y = EYELET_RADIUS + CLAMP_BODY / 2 - 0.004;
    clasp.add(clampMesh, new THREE.Mesh(eyeletShape, metal));
    scene.add(group, band, clasp);
    const controls = [];
    badges.push({
      i, sim: createSimulation(), group, body, band, clasp, controls,
      curve: new THREE.CatmullRomCurve3(controls, false, 'centripetal'),
      points: Array.from({ length: SAMPLES }, () => new THREE.Vector3()),
      sides: Array.from({ length: SAMPLES }, () => new THREE.Vector3())
    });
  }
  await renderer.compileAsync(scene, camera);
  if (quit()) return;

  // Strap: a ribbon through the joints that takes up the turn of its card (from Lanyard.jsx).
  const bends = BAND_BEND.map(angle => [Math.cos(angle), Math.sin(angle)]);
  const [mouth, tuck, axis, tangent, toCamera, across, facing] = Array.from({ length: 7 }, () => new THREE.Vector3());
  const basis = new THREE.Matrix4();
  const drawStrap = ({ sim, band, clasp, controls, curve, points, sides }) => {
    const hang = sim.nodes[JOINTS];
    const reach = EYELET_RADIUS + CLAMP_BODY + 0.05;
    let guide = JOINTS - 1;
    while (guide > 0 && sim.nodes[guide].distanceTo(hang) < reach * 1.1) guide--;
    axis.subVectors(sim.nodes[guide], hang);
    if (axis.lengthSq() < 1e-8) axis.set(0, 1, 0);
    axis.normalize();
    mouth.copy(hang).addScaledVector(axis, reach);
    tuck.copy(hang).addScaledVector(axis, EYELET_RADIUS + CLAMP_BODY * 0.35);
    controls.length = 0;
    for (let i = 0; i <= guide; i++) controls.push(sim.nodes[i]);
    controls.push(mouth, tuck);
    curve.arcLengthDivisions = 80;
    curve.updateArcLengths();
    for (let i = 0; i < SAMPLES; i++) curve.getPointAt(i / (SAMPLES - 1), points[i]);
    const length = curve.getLength();
    const rest = sim.rest * JOINTS;
    const held = 1 - mouth.distanceTo(tuck) / Math.max(length, 0.001);
    const repeats = rest / (STRAP * tileRatio);
    const width = STRAP / Math.max(1, length / Math.max(rest, 0.001)) ** 0.35;
    const { position, normal, uv } = band.geometry.attributes;
    for (let i = 0; i < SAMPLES; i++) {
      const p = points[i];
      tangent.subVectors(points[Math.min(SAMPLES - 1, i + 1)], points[Math.max(0, i - 1)]);
      if (tangent.lengthSq() < 1e-12) tangent.set(0, -1, 0);
      tangent.normalize();
      toCamera.subVectors(camera.position, p).normalize();
      const side = sides[i].crossVectors(toCamera, tangent);
      if (side.lengthSq() < 1e-10) side.copy(i ? sides[i - 1] : side.set(1, 0, 0));
      side.normalize();
      if (i && side.dot(sides[i - 1]) < 0) side.negate();
      const angle = -sim.twist * Math.min(1, i / (SAMPLES - 1) / held) ** 1.3;
      facing.crossVectors(tangent, side);
      across.copy(side).multiplyScalar(Math.cos(angle)).addScaledVector(facing, Math.sin(angle));
      facing.crossVectors(tangent, across);
      const v = (1 - i / (SAMPLES - 1)) * repeats;
      for (let c = 0; c < BAND_COLUMNS.length; c++) {
        const k = i * BAND_COLUMNS.length + c;
        const offset = (BAND_COLUMNS[c] - 0.5) * width;
        const [cos, sin] = bends[c];
        position.setXYZ(k, p.x + across.x * offset, p.y + across.y * offset, p.z + across.z * offset);
        normal.setXYZ(k, facing.x * cos + across.x * sin, facing.y * cos + across.y * sin, facing.z * cos + across.z * sin);
        uv.setXY(k, BAND_COLUMNS[c], v);
      }
    }
    position.needsUpdate = normal.needsUpdate = uv.needsUpdate = true;
    across.addScaledVector(axis, -across.dot(axis)).normalize();
    facing.crossVectors(across, axis).normalize();
    clasp.quaternion.setFromRotationMatrix(basis.makeBasis(across, axis, facing));
    clasp.position.copy(hang);
  };

  let placed = false;
  let alive = true;
  let visible = false;
  let entered = false;
  let raf = 0;
  let last = 0;
  let time = 0;
  let calm = 0;
  let held = null;
  let press = null;
  let brush = null;
  let gust = 0;

  const arrange = () => {
    const [w, h] = [host.clientWidth, host.clientHeight];
    if (!w || !h) return;
    const columns = w >= 900 ? people.length : w >= 560 ? 3 : 2;
    const rows = Math.ceil(people.length / columns);
    const pitch = layout.width * (columns > 3 ? 1.13 : 1.12);
    const wide = columns * pitch + (columns > 3 ? 0.42 : 0.24);
    const tall = (wide * h) / w;
    camera.aspect = w / h;
    camera.position.set(0, 0, tall / 2 / Math.tan((FOV * Math.PI) / 360));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // Clear of the navbar above and the heading below.
    const foot = Number(getComputedStyle(host).getPropertyValue('--foot')) || 0.28;
    const rise = rows > 1 ? layout.height + 0.52 : 0;
    const spread = columns > 3 ? 1 : 0.3;
    const first = Math.max(0.75, tall * (1 - foot) - rise * (rows - 1) - layout.height - 0.4 * spread);
    badges.forEach(({ i, sim }) => {
      const [column, row] = [i % columns, Math.floor(i / columns)];
      // Lower rows hang behind, so their straps pass behind the cards above.
      const z = -row * 0.35;
      sim.anchor.set((column - (columns - 1) / 2) * pitch * (1 - z / camera.position.z), tall / 2 + 0.2, z);
      const top = tall / 2 - first - row * rise - (DROP[i % DROP.length] - 0.3) * spread;
      configureSimulation(sim, layout, sim.anchor.y - (top + layout.hangY - layout.height / 2));
      sim.nodes[0].copy(sim.anchor);
      sim.previous[0].copy(sim.anchor);
      if (!placed || reduced) placeHanging(sim, layout, false);
      // Wait above the top edge until the section is on screen.
      if (!placed && !reduced) {
        for (let k = 1; k <= JOINTS; k++) {
          sim.nodes[k].set(sim.anchor.x + (k % 2 ? 0.25 : -0.25), sim.anchor.y + 0.6 + k * 0.1, z);
          sim.previous[k].copy(sim.nodes[k]);
        }
        sim.body.position.set(sim.anchor.x, sim.anchor.y + 2 + i * 0.5, z);
        sim.body.previous.copy(sim.body.position);
        sim.body.angular.set(0, (i % 2 ? -1 : 1) * 2, (i % 2 ? 1 : -1) * 1.2);
      }
    });
    placed = true;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(MAX_PIXELS / (w * h)))));
    renderer.setSize(w, h, false);
    start();
  };

  /** Neighbours knock into each other instead of passing through. */
  const knock = dt => {
    for (let a = 0; a < badges.length; a++)
      for (let b = a + 1; b < badges.length; b++) {
        const [p, q] = [badges[a].sim.body, badges[b].sim.body];
        const dx = q.position.x - p.position.x;
        const overlap = layout.width * 1.02 - Math.abs(dx);
        if (overlap <= 0 || Math.abs(q.position.y - p.position.y) > layout.height * 0.92 || Math.abs(q.position.z - p.position.z) > 0.3) continue;
        const push = Math.min(overlap, 0.5) * 190 * dt * (dx < 0 ? -1 : 1);
        if (held !== badges[a]) p.velocity.x -= push;
        if (held !== badges[b]) q.velocity.x += push;
      }
  };

  const tick = now => {
    raf = 0;
    if (!alive || !visible || !entered) return;
    const dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000));
    last = now;
    time += dt;
    PHYSICS.breeze = reduced ? 0 : 0.22;
    calm = 0;
    for (const badge of badges) {
      const { sim, group } = badge;
      sim.body.velocity.z += gust;
      stepSimulation(sim, dt, PHYSICS, time + badge.i * 5.3);
      const { position, quaternion } = sim.body;
      if (!Number.isFinite(position.x + position.y + position.z + quaternion.w)) {
        sim.grab = null;
        placeHanging(sim, layout, false);
      }
      group.position.copy(position);
      group.quaternion.copy(quaternion);
      drawStrap(badge);
      calm += sim.calm > 1.2 ? 1 : 0;
    }
    gust = 0;
    knock(dt);
    renderer.render(scene, camera);
    if (!reduced || held || calm < badges.length) raf = requestAnimationFrame(tick);
  };
  const start = () => {
    if (raf || !alive || !visible || !entered) return;
    badges.forEach(({ sim }) => (sim.calm = 0));
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };

  const ray = new THREE.Raycaster();
  const spot = new THREE.Vector2();
  const pick = event => {
    const box = canvas.getBoundingClientRect();
    spot.set(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
    ray.setFromCamera(spot, camera);
    const hit = ray.intersectObjects(badges.map(badge => badge.body), false)[0];
    return hit ? { point: hit.point, reach: hit.distance, badge: badges.find(badge => badge.body === hit.object) } : null;
  };
  const up = new THREE.Vector3();
  const flip = ({ sim }, x) => {
    up.set(0, 1, 0).applyQuaternion(sim.body.quaternion);
    const way = sim.turn > 0 ? -1 : sim.turn < 0 ? 1 : x < sim.body.position.x ? -1 : 1;
    sim.turn = sim.turn === 0 ? Math.PI * way : 0;
    sim.body.angular.addScaledVector(up, FLIP_SPIN * way);
    start();
  };
  const down = event => {
    if (event.button > 0 || !event.isPrimary) return;
    const hit = pick(event);
    if (!hit) return;
    const { sim } = hit.badge;
    held = hit.badge;
    sim.grab = {
      local: hit.point.clone().sub(sim.body.position).applyQuaternion(sim.body.quaternion.clone().invert()),
      rotation: sim.body.quaternion.clone(),
      reach: hit.reach,
      from: hit.point.clone(),
      target: hit.point.clone()
    };
    press = { x: event.clientX, y: event.clientY, at: performance.now(), hit: hit.point.x };
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
    start();
  };
  const move = event => {
    const before = brush;
    brush = { x: event.clientX, y: event.clientY, at: performance.now() };
    if (held) {
      pick(event);
      if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6) press = null;
      ray.ray.at(held.sim.grab.reach, held.sim.grab.target);
      start();
      return;
    }
    if (event.pointerType !== 'mouse') return;
    const hit = pick(event);
    canvas.style.cursor = hit ? 'grab' : '';
    if (!hit || reduced || !before) return;
    // Brushing past a badge sets it swinging and turns it a little.
    const { body } = hit.badge.sim;
    const speed = Math.max(-1, Math.min(1, (event.clientX - before.x) / Math.max(8, brush.at - before.at) / 2.5));
    body.velocity.x += speed * 1.5;
    body.angular.y += speed * 1.3;
    body.velocity.z -= Math.abs(speed) * 0.5;
    start();
  };
  const release = event => {
    if (!held) return;
    const badge = held;
    held = null;
    badge.sim.grab = null;
    if (press && event.type === 'pointerup' && performance.now() - press.at < 450) flip(badge, press.hit);
    press = null;
    canvas.style.cursor = '';
    start();
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, release);
  canvas.addEventListener('pointerleave', () => (brush = null));
  const lost = () => onLost();
  canvas.addEventListener('webglcontextlost', lost);

  // The page's own movement stirs the badges.
  let scrolled = window.scrollY;
  const onScroll = () => {
    if (!reduced) gust = Math.max(-0.5, Math.min(0.5, gust + (window.scrollY - scrolled) * 0.004));
    scrolled = window.scrollY;
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  host.append(canvas);
  const size = new ResizeObserver(arrange);
  size.observe(host);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (entry.intersectionRatio > 0.3 || (reduced && visible)) entered = true;
    start();
  }, { threshold: [0, 0.32] });
  seen.observe(host);
  onReady();

  signal.addEventListener('abort', () => {
    alive = false;
    cancelAnimationFrame(raf);
    size.disconnect();
    seen.disconnect();
    window.removeEventListener('scroll', onScroll);
    canvas.removeEventListener('webglcontextlost', lost);
    dispose();
    canvas.remove();
  }, { once: true });

  return { flip: i => flip(badges[i], badges[i].sim.body.position.x + 1) };
}
