import * as THREE from 'three';
import gsap from 'gsap';

/** A haircut per letter: direction in radians from upright (right is positive). */
interface Cut { lean: number; curl: number; wave: number; length: number; wild: number }
const CUTS: Cut[] = [
  { lean: 0.5, curl: 5.2, wave: 0.5, length: 0.19, wild: 0.7 }, // S: curls
  { lean: 0.75, curl: 1.1, wave: 0.1, length: 0.17, wild: 0.3 }, // A: side sweep
  { lean: 0.02, curl: 0.2, wave: 0.05, length: 0.14, wild: 0.6 }, // N: spikes
  { lean: 0.95, curl: 0.5, wave: 1.0, length: 0.15, wild: 0.25 }, // D: waves
  { lean: 0.35, curl: -1.5, wave: 0.15, length: 0.18, wild: 0.45 }, // Y: quiff
  { lean: 0.2, curl: 2.2, wave: 0.2, length: 0.1, wild: 1.4 }, // full stop
];
const TRACKING = -0.035;
const FONT = "800 100px 'Outfit'";
const TOP = 0.24; // room for hair above the capitals, in em
const BOX = 1.12; // height of the picture, in em
const CAPS = 0.7;
const PAD = 0.12;
const SEGMENTS = 6;
const GRID = 10; // trimmed cells per 0.1 em
const CHIPS = 260;
const THICK = 0.006; // of one hair, in em

/** Lets the page draw a frame before the next piece of work. */
const breathe = () => new Promise((done) => setTimeout(done));

export interface HairOptions {
  host: HTMLElement;
  word: string;
  reduced: boolean;
  /** The clippers, moved to the pointer. */
  tool: HTMLElement;
  onReady: () => void;
}

export async function growHair({ host, word, reduced, tool, onReady }: HairOptions, signal: AbortSignal) {
  await document.fonts.load(FONT, word);
  if (signal.aborted) return;

  // Lay out the word, letter by letter, so each root knows its haircut.
  const measure = document.createElement('canvas').getContext('2d')!;
  measure.font = FONT;
  const starts: number[] = [];
  let wide = PAD;
  [...word].forEach((letter, i) => {
    // Measured with the letters before it, which keeps the kerning.
    const end = measure.measureText(word.slice(0, i + 1)).width;
    starts.push(PAD + (end - measure.measureText(letter).width) / 100 + i * TRACKING);
    wide = PAD * 2 + end / 100 + i * TRACKING;
  });
  const baseline = TOP + CAPS;

  const paintWord = (c: CanvasRenderingContext2D, em: number, color: string) => {
    c.font = `800 ${em}px 'Outfit'`;
    c.fillStyle = color;
    [...word].forEach((letter, i) => c.fillText(letter, starts[i] * em, baseline * em));
  };

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  const trash: { dispose: () => void }[] = [renderer];
  const keep = <T extends { dispose: () => void }>(thing: T) => (trash.push(thing), thing);
  const scene = new THREE.Scene();
  // One unit is one em; y runs down like the page.
  const camera = new THREE.OrthographicCamera(0, wide, 0, BOX, -1, 1);

  // Scalp: the plain letter in olive, seen where the hair is trimmed short.
  const scalpEm = 460;
  const scalp = document.createElement('canvas');
  scalp.width = Math.ceil(wide * scalpEm);
  scalp.height = Math.ceil(BOX * scalpEm);
  const s = scalp.getContext('2d')!;
  s.save();
  s.shadowColor = '#3a2f1c70';
  s.shadowBlur = 34;
  s.shadowOffsetX = 10;
  s.shadowOffsetY = 22;
  paintWord(s, scalpEm, '#6d7050');
  s.restore();
  const scalpMap = keep(new THREE.CanvasTexture(scalp));
  scalpMap.colorSpace = THREE.SRGBColorSpace;
  const back = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(wide, BOX).scale(1, -1, 1).translate(wide / 2, BOX / 2, 0)),
    keep(new THREE.MeshBasicMaterial({ map: scalpMap, transparent: true, depthTest: false, side: THREE.DoubleSide })),
  );
  back.renderOrder = 0;
  scene.add(back);

  // Roots: random points inside the letters.
  const em = 150;
  const mask = document.createElement('canvas');
  mask.width = Math.ceil(wide * em);
  mask.height = Math.ceil(BOX * em);
  const m = mask.getContext('2d', { willReadFrequently: true })!;
  paintWord(m, em, '#000');
  const ink = m.getImageData(0, 0, mask.width, mask.height).data;
  const solid = (x: number, y: number) => {
    const [px, py] = [Math.floor(x * em), Math.floor(y * em)];
    return px >= 0 && py >= 0 && px < mask.width && py < mask.height && ink[(py * mask.width + px) * 4 + 3] > 128;
  };
  const noise = (x: number, y: number, seed: number) => {
    const at = (i: number, j: number) => {
      const v = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [x - i, y - j].map((t) => t * t * (3 - 2 * t));
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
  const count = window.innerWidth < 760 ? 12000 : 19000;
  const roots: { x: number; y: number; i: number }[] = [];
  for (let tries = 1; roots.length < count; tries++) {
    if (tries % 6000 === 0) await breathe();
    const [x, y] = [Math.random() * wide, TOP + Math.random() * (CAPS + 0.03)];
    if (!solid(x, y)) continue;
    let i = starts.length - 1;
    while (i > 0 && x < starts[i] - TRACKING / 2) i--;
    // The arm of the Y reaches over the full stop.
    if (word[i] === '.' && y < baseline - 0.3) i--;
    roots.push({ x, y, i });
  }
  // Upper hair first, so every lock lies over the roots of the one above.
  roots.sort((a, b) => a.y - b.y);
  const spot = new Float32Array(count * 4);
  const style = new Float32Array(count * 4);
  for (let k = 0; k < count; k++) {
    if (k % 2500 === 2499) await breathe();
    const { x, y, i } = roots[k];
    const cut = CUTS[i % CUTS.length];
    const lock = noise(x * 11, y * 11, i) - 0.5;
    const flow = noise(x * 3.2, y * 3.2, 9) - 0.5;
    // A skin fade: close at the bottom of the letter, long on top.
    const up = Math.min(1, Math.max(0, (baseline - y) / CAPS));
    const fade = 0.17 + 0.83 * up ** 1.35;
    spot.set([x, y, cut.length * fade * (0.72 + 0.7 * noise(x * 9, y * 9, 3)) * (0.8 + Math.random() * 0.35), Math.random()], k * 4);
    style.set([
      cut.lean + lock * cut.wild * 1.5 + flow * 0.5 + (Math.random() - 0.5) * 0.28,
      cut.curl * (0.7 + 0.6 * noise(x * 8, y * 8, 5)) * (i === 0 && lock > 0.12 ? -1 : 1),
      cut.wave,
      lock,
    ], k * 4);
  }

  // How much of the hair is left in each cell, and how long ago it was cut.
  const cols = Math.ceil(wide * GRID * 10);
  const rows = Math.ceil(BOX * GRID * 10);
  const left = new Uint8Array(cols * rows).fill(255);
  const wait = new Float32Array(cols * rows);
  const amount = new Float32Array(cols * rows).fill(1);
  const leftMap = keep(new THREE.DataTexture(left, cols, rows, THREE.RedFormat));
  leftMap.magFilter = leftMap.minFilter = THREE.LinearFilter;
  leftMap.unpackAlignment = 1;
  leftMap.needsUpdate = true;

  const uniforms = {
    left: { value: leftMap },
    box: { value: new THREE.Vector2(wide, BOX) },
    grown: { value: reduced ? 1 : 0.12 },
    time: { value: 0 },
    thick: { value: THICK },
    wind: { value: new THREE.Vector3(0, 0, 0) },
  };
  const strip: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    strip.push(-1, i, 0, 1, i, 0);
    if (i < SEGMENTS) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const strands = keep(new THREE.InstancedBufferGeometry());
  strands.setAttribute('position', new THREE.Float32BufferAttribute(strip, 3));
  strands.setIndex(index);
  strands.setAttribute('spot', new THREE.InstancedBufferAttribute(spot, 4));
  strands.setAttribute('style', new THREE.InstancedBufferAttribute(style, 4));
  strands.instanceCount = count;
  const hair = new THREE.Mesh(strands, keep(new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      attribute vec4 spot; attribute vec4 style;
      uniform sampler2D left; uniform vec2 box; uniform float grown, time, thick; uniform vec3 wind;
      varying float vT; varying float vTone; varying float vSide; varying float vShine;
      void main() {
        float t = position.y / ${SEGMENTS}.0;
        float keepIt = texture2D(left, spot.xy / box).r * grown;
        float len = max(spot.z * keepIt, 0.0045);
        float gust = wind.z * exp(-pow(distance(spot.x, wind.x) * 3.2, 2.0));
        vec2 p = spot.xy; vec2 dir = vec2(0.0, -1.0);
        for (int i = 0; i <= ${SEGMENTS}; i++) {
          float s = float(i) / ${SEGMENTS}.0;
          float a = style.x + style.y * s * keepIt + style.z * sin(s * 7.0 + style.w * 5.0 + spot.x * 14.0)
            + (sin(time * 1.4 + spot.x * 5.0 + spot.y * 3.0) * 0.07 + gust) * s;
          dir = vec2(sin(a), -cos(a));
          if (float(i) >= position.y) break;
          p += dir * len / ${SEGMENTS}.0;
        }
        p += vec2(-dir.y, dir.x) * position.x * thick * (1.0 - t * 0.82) * (0.6 + 0.6 * spot.w);
        vT = t; vTone = spot.w; vSide = position.x;
        // Light from the upper left catches the bend of each lock.
        vShine = pow(max(0.0, dot(dir, normalize(vec2(0.75, -0.66)))), 5.0) * smoothstep(0.1, 0.45, t) * (1.0 - smoothstep(0.55, 1.0, t));
        vShine *= 0.45 + 0.9 * (style.w + 0.5);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
      }`,
    fragmentShader: `
      varying float vT; varying float vTone; varying float vSide; varying float vShine;
      void main() {
        vec3 c = mix(vec3(0.028, 0.024, 0.021), vec3(0.135, 0.108, 0.085), vT * 0.55 + vTone * 0.4);
        c = mix(c, vec3(0.60, 0.50, 0.39), vShine * 0.62);
        c *= 1.0 - 0.3 * vSide;
        gl_FragColor = vec4(c, 1.0);
      }`,
  })));
  hair.frustumCulled = false;
  hair.renderOrder = 1;
  scene.add(hair);

  // Clippings
  const chips = Array.from({ length: CHIPS }, () => ({ x: 0, y: 0, vx: 0, vy: 0, turn: 0, spin: 0, life: 0, size: 1 }));
  let nextChip = 0;
  const chipMesh = new THREE.InstancedMesh(
    keep(new THREE.PlaneGeometry(0.05, 0.0045)),
    keep(new THREE.MeshBasicMaterial({ color: '#2a2018', depthTest: false, side: THREE.DoubleSide, transparent: true })),
    CHIPS,
  );
  chipMesh.frustumCulled = false;
  chipMesh.renderOrder = 2;
  scene.add(chipMesh);
  const matrix = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const axis = new THREE.Vector3(0, 0, 1);

  await renderer.compileAsync(scene, camera);
  if (signal.aborted) {
    trash.forEach((thing) => thing.dispose());
    return;
  }

  let unit = 1; // page pixels per em
  let frame = 0;
  let last = 0;
  let shown = false;
  let disposed = false;
  const from = { x: 0, y: 0, on: false };

  /** Runs the blade from the last pointer position to this one. */
  function trim(x: number, y: number) {
    const start = from.on ? { ...from } : { x, y };
    const steps = Math.min(60, Math.ceil(Math.hypot(x - start.x, y - start.y) / 0.012) + 1);
    const [halfW, halfH] = [Math.max(0.055, 24 / unit), Math.max(0.03, 13 / unit)];
    for (let k = 1; k <= steps; k++) {
      const cx = start.x + ((x - start.x) * k) / steps;
      const cy = start.y + ((y - start.y) * k) / steps;
      for (let r = Math.max(0, Math.floor((cy - halfH) * 100)); r <= Math.min(rows - 1, (cy + halfH) * 100); r++)
        for (let c = Math.max(0, Math.floor((cx - halfW) * 100)); c <= Math.min(cols - 1, (cx + halfW) * 100); c++) {
          const i = r * cols + c;
          if (amount[i] > 0.5 && !reduced && Math.random() < 0.1 && solid(c / 100, r / 100)) {
            const chip = chips[nextChip++ % CHIPS];
            Object.assign(chip, {
              x: c / 100, y: r / 100 - 0.03, vx: (x - start.x) * 3 + (Math.random() - 0.5) * 0.5, vy: -0.25 - Math.random() * 0.4,
              turn: Math.random() * 6, spin: (Math.random() - 0.5) * 14, life: 1, size: 0.5 + Math.random(),
            });
          }
          amount[i] = 0.045;
          wait[i] = 1.4 + Math.random() * 0.5;
        }
    }
    uniforms.wind.value.set(x, y, Math.max(-0.9, Math.min(0.9, uniforms.wind.value.z + (x - start.x) * 4)));
    Object.assign(from, { x, y, on: true });
  }

  let odd = false;
  let busy = 0; // full frame rate until this moment, half for the idle sway
  function render(now: number) {
    frame = 0;
    if (disposed) return;
    odd = !odd;
    if (odd && now > busy) return request();
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    let growing = false;
    for (let i = 0; i < amount.length; i++) {
      if (amount[i] >= 1) continue;
      growing = true;
      if (wait[i] > 0) wait[i] -= dt;
      else amount[i] = Math.min(1, amount[i] + dt * 0.42);
      left[i] = amount[i] * 255;
    }
    if (growing) leftMap.needsUpdate = true;
    if (!reduced) uniforms.time.value += dt;
    uniforms.wind.value.z *= Math.exp(-dt * 4);
    chips.forEach((chip, i) => {
      if (chip.life > 0) {
        chip.vy += dt * 1.9;
        chip.x += chip.vx * dt;
        chip.y += chip.vy * dt;
        chip.vx *= 1 - dt * 1.5;
        chip.turn += chip.spin * dt;
        if (chip.y > BOX + 0.1) chip.life = 0;
      }
      matrix.makeRotationFromQuaternion(turn.setFromAxisAngle(axis, chip.turn));
      matrix.scale(new THREE.Vector3().setScalar(chip.life > 0 ? chip.size : 0)).setPosition(chip.x, chip.y, 0);
      chipMesh.setMatrixAt(i, matrix);
    });
    chipMesh.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
    if (shown && (!reduced || growing)) request();
  }
  function request() {
    if (!frame && !disposed) frame = requestAnimationFrame(render);
  }

  const move = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    tool.style.transform = `translate(${x}px, ${y}px)`;
    tool.dataset.on = 'true';
    trim(x / unit, y / unit);
    busy = performance.now() + 1200;
    request();
  };
  const leave = () => {
    from.on = false;
    delete tool.dataset.on;
  };
  canvas.addEventListener('pointerdown', move);
  canvas.addEventListener('pointermove', move);
  for (const type of ['pointerleave', 'pointerup', 'pointercancel']) canvas.addEventListener(type, (event) => {
    if (type !== 'pointerup' || (event as PointerEvent).pointerType !== 'mouse') leave();
  });
  const lost = () => { canvas.style.display = 'none'; host.dataset.plain = 'true'; };
  canvas.addEventListener('webglcontextlost', lost);

  host.append(canvas);
  host.style.aspectRatio = `${wide} / ${BOX}`;
  const size = new ResizeObserver(() => {
    const [w, h] = [host.clientWidth, host.clientHeight];
    if (!w || !h) return;
    unit = w / wide;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(2_400_000 / (w * h)))));
    renderer.setSize(w, h, false);
    // Never thinner than a pixel, or the hair breaks up on phones.
    uniforms.thick.value = Math.max(THICK, 0.62 / unit);
    request();
  });
  size.observe(host);
  let grew = reduced;
  const seen = new IntersectionObserver(([entry]) => {
    shown = entry.isIntersecting;
    last = 0;
    if (entry.intersectionRatio > 0.4 && !grew) {
      grew = true;
      gsap.to(uniforms.grown, { value: 1, duration: 2.4, ease: 'power2.out' });
      busy = performance.now() + 2500;
    }
    if (shown) request();
  }, { threshold: [0, 0.45] });
  seen.observe(host);
  onReady();

  const dispose = () => {
    disposed = true;
    cancelAnimationFrame(frame);
    size.disconnect();
    seen.disconnect();
    gsap.killTweensOf(uniforms.grown);
    canvas.removeEventListener('webglcontextlost', lost);
    trash.forEach((thing) => thing.dispose());
    canvas.remove();
  };
  if (signal.aborted) dispose();
  else signal.addEventListener('abort', dispose, { once: true });
}
