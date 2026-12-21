import * as THREE from 'three';
import gsap from 'gsap';
import { angleDelta, pins } from '../utils/branches';
import { CITY_RADIUS, type CityShape, type Line } from '../utils/cityModel';

const SITES = pins.map(({ x, y }) => ({ x, z: -y }));
const GROUND = '#50533a';
const POLE = 46;
/** Poles stand larger while the whole city is in view. */
const FAR_POLE = 1.8;
const MAX_PIXELS = 2_600_000;

export interface CityOptions {
  host: HTMLElement;
  /** One label per salon, kept above its pole. */
  labels: HTMLElement[];
  reduced: boolean;
  onPick: (index: number) => void;
  onLost: () => void;
}

/** Blocks stay low until something they care about is near: a chosen salon or the pointer. */
const RISE = `
  uniform vec4 sites[4]; uniform vec3 pointer; uniform float awake;
  float rise(vec2 at) {
    float r = 0.3;
    for (int i = 0; i < 4; i++) {
      float d = distance(at, sites[i].xy);
      r = max(r, sites[i].z * (1.0 - smoothstep(20.0, sites[i].w, d)));
    }
    float near = distance(at, pointer.xy);
    r = max(r, pointer.z * 1.5 * exp(-near * near / 4200.0));
    return r * awake;
  }`;
const FADE = `
  float fade(vec2 at) { return smoothstep(${(CITY_RADIUS * 0.66).toFixed(1)}, ${(CITY_RADIUS * 0.98).toFixed(1)}, length(at)); }`;

function stripes() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#f6eedd';
  c.fillRect(0, 0, 256, 256);
  // One turn around the pole climbs one tile, so the stripes meet at the seam.
  for (const [offset, width, color] of [[0, 74, '#b4232a'], [128, 74, '#1b1c18']] as const) {
    c.fillStyle = color;
    for (const shift of [-256, 0, 256]) {
      c.beginPath();
      c.moveTo(0, offset + shift);
      c.lineTo(256, offset + shift - 256);
      c.lineTo(256, offset + shift - 256 + width);
      c.lineTo(0, offset + shift + width);
      c.fill();
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 1.6);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

export function makeCity({ host, labels, reduced, onPick, onLost }: CityOptions) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const canvas = renderer.domElement;
  host.append(canvas);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(GROUND);
  const camera = new THREE.PerspectiveCamera(34, 1, 5, 3000);
  const trash: { dispose: () => void }[] = [renderer];
  const keep = <T extends { dispose: () => void }>(thing: T) => (trash.push(thing), thing);

  const uniforms = {
    sites: { value: SITES.map(({ x, z }) => new THREE.Vector4(x, z, 0.85, 120)) },
    pointer: { value: new THREE.Vector3(0, 0, 0) },
    awake: { value: 0 },
    ground: { value: new THREE.Color(GROUND) },
  };

  // Salons
  const poles = SITES.map(({ x, z }) => {
    const pole = new THREE.Group();
    pole.position.set(x, 0, z);
    pole.scale.setScalar(FAR_POLE);
    scene.add(pole);
    return pole;
  });
  const map = keep(stripes());
  const glass = keep(new THREE.MeshPhongMaterial({ map, specular: 0xffffff, shininess: 90, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.28 }));
  const brass = keep(new THREE.MeshPhongMaterial({ color: 0xc8923f, specular: 0xffe9b0, shininess: 60, emissive: 0x3a2408 }));
  const black = keep(new THREE.MeshPhongMaterial({ color: 0x1c1d19, specular: 0x8a8570, shininess: 40 }));
  const plaza = keep(new THREE.MeshBasicMaterial({ color: '#ece1c9' }));
  const flat = keep(new THREE.MeshBasicMaterial({ color: '#33361f' }));
  const parts: [THREE.BufferGeometry, THREE.Material, number][] = [
    [new THREE.CylinderGeometry(9.5, 9.5, 0.7, 48), plaza, 0.45],
    [new THREE.CylinderGeometry(5.6, 6.4, 3, 40), black, 2.2],
    [new THREE.CylinderGeometry(5, 5, 2.4, 40), brass, 4.9],
    [new THREE.CylinderGeometry(3.9, 3.9, POLE - 16, 48, 1, true), glass, 6 + (POLE - 16) / 2],
    [new THREE.CylinderGeometry(5, 5, 2.4, 40), brass, POLE - 9],
    [new THREE.CylinderGeometry(3.4, 5, 2, 40), black, POLE - 6.8],
    [new THREE.SphereGeometry(3.7, 32, 20), brass, POLE - 3],
  ];
  // Shadow of a pole: the light comes from the north-west, as it does for the blocks.
  const cast = new THREE.PlaneGeometry(7.6, POLE * 0.95).rotateX(-Math.PI / 2).translate(0, 0, POLE * 0.475);
  for (const [geometry] of parts) keep(geometry);
  keep(cast);
  poles.forEach((pole) => {
    parts.forEach(([geometry, material, y]) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.y = y;
      pole.add(mesh);
    });
    const shadow = new THREE.Mesh(cast, flat);
    shadow.position.y = 0.32;
    shadow.rotation.y = Math.atan2(0.75, 0.5);
    pole.add(shadow);
  });
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.6);
  sun.position.set(-0.75, 1.3, -0.5);
  const fill = new THREE.DirectionalLight(0xe9ecc8, 1.1);
  fill.position.set(0.6, 0.5, 1);
  scene.add(sun, fill, new THREE.AmbientLight(0xfff4de, 1));

  // Where the camera is, and where the visitor has turned it to.
  const view = { x: 0, z: 0, turn: 0, tilt: 0.86, far: 1500, side: 1 };
  const orbit = { turn: 0, tilt: 0, toTurn: 0, toTilt: 0 };
  const hover = { x: 0, z: 0, strength: 0, on: false };
  const cars: { line: Line; lengths: number[]; total: number; at: number; pace: number }[] = [];
  let carMesh: THREE.InstancedMesh | null = null;
  let selected = -1;
  let shown = false;
  let calm = false; // mostly out of view: half the frames will do
  let odd = false;
  let frame = 0;
  let last = 0;
  let width = 0;
  let height = 0;
  let disposed = false;

  const wide = () => width >= 900;
  const home = () => {
    // The whole city: four poles inside the free part of the picture.
    const aspect = wide() ? (width * 0.62) / height : width / height;
    return { x: 24, z: 8, turn: 0, tilt: 0.82, far: Math.max(840, 890 / aspect), side: 1 };
  };
  const at = (i: number) => {
    const { x, z } = SITES[i];
    // Stand outside the salon and look in, so the city is always behind it.
    const out = Math.atan2(x, z) + 0.35;
    return { x, z, turn: view.turn + angleDelta(view.turn, out), tilt: 0.5, far: wide() ? 235 : 250, side: 1 };
  };

  const ray = new THREE.Raycaster();
  const spot = new THREE.Vector2();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  const aim = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    spot.set(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
    ray.setFromCamera(spot, camera);
  };
  const poleAt = () => poles.findIndex((pole) => ray.intersectObject(pole, true).length > 0);

  function moveCars(dt: number) {
    if (!carMesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    cars.forEach((car, i) => {
      car.at = (car.at + car.pace * dt) % car.total;
      let left = car.at;
      let k = 0;
      while (k < car.lengths.length - 1 && left > car.lengths[k]) left -= car.lengths[k++];
      const [x, z, x2, z2] = car.line.slice(k * 2, k * 2 + 4);
      const t = Math.min(1, left / car.lengths[k]);
      const heading = Math.atan2(x2 - x, z2 - z);
      p.set(x + (x2 - x) * t - Math.cos(heading), 0.9, z + (z2 - z) * t + Math.sin(heading));
      // Cars shrink away at the end of their street instead of vanishing.
      s.setScalar(Math.min(1, car.at / 12, (car.total - car.at) / 12) * uniforms.awake.value);
      carMesh!.setMatrixAt(i, m.compose(p, q.setFromAxisAngle(up, heading), s));
    });
    carMesh.instanceMatrix.needsUpdate = true;
  }

  const tip = new THREE.Vector3();
  function placeLabels() {
    labels.forEach((label, i) => {
      tip.set(SITES[i].x, POLE * poles[i].scale.y + 5, SITES[i].z).project(camera);
      const x = (tip.x * 0.5 + 0.5) * width;
      const y = (0.5 - tip.y * 0.5) * height;
      const visible = tip.z < 1 && x > (wide() ? width * 0.36 : 24) && x < width - 24 && y > 30 && y < height - 10;
      label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
      label.style.visibility = visible ? 'visible' : 'hidden';
    });
  }

  function render(now: number) {
    frame = 0;
    if (disposed || !width || !height) return;
    odd = !odd;
    if (calm && odd) return request();
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    const ease = reduced ? 1 : 1 - Math.exp(-dt * 7);
    orbit.turn += (orbit.toTurn - orbit.turn) * ease;
    orbit.tilt += (orbit.toTilt - orbit.tilt) * ease;
    const p = uniforms.pointer.value;
    if (hover.strength < 0.02) p.set(hover.x, hover.z, 0);
    p.x += (hover.x - p.x) * ease;
    p.y += (hover.z - p.y) * ease;
    hover.strength += ((hover.on ? 1 : 0) - hover.strength) * ease * 0.6;
    p.z = hover.strength;

    const tilt = Math.min(1.35, Math.max(0.24, view.tilt + orbit.tilt));
    const turn = view.turn + orbit.turn;
    camera.position.set(
      view.x + view.far * Math.sin(turn) * Math.cos(tilt),
      view.far * Math.sin(tilt),
      view.z + view.far * Math.cos(turn) * Math.cos(tilt),
    );
    camera.lookAt(view.x, selected < 0 ? 0 : POLE * 0.45, view.z);
    camera.aspect = width / height;
    // The list owns the left third, so the city is centred in what remains.
    camera.setViewOffset(width, height, wide() ? -width * 0.18 : 0, 0, width, height);
    camera.updateMatrixWorld();
    if (!reduced) {
      map.offset.y -= dt * 0.22;
      moveCars(dt);
    }
    renderer.render(scene, camera);
    placeLabels();
    if (shown && !reduced) request();
  }
  function request() {
    if (!frame && !disposed) frame = requestAnimationFrame(render);
  }

  function fly(to: ReturnType<typeof home>, seconds: number) {
    gsap.killTweensOf([view, orbit]);
    orbit.toTurn = orbit.toTilt = 0;
    if (reduced) Object.assign(view, to);
    else {
      gsap.to(view, { ...to, duration: seconds, ease: 'power2.inOut', onUpdate: request });
    }
    request();
  }
  function select(index: number, seconds = 2) {
    selected = index;
    uniforms.sites.value.forEach((site, i) => {
      const goal = { z: index < 0 ? 0.85 : i === index ? 1.15 : 0.3, w: index < 0 ? 120 : i === index ? 170 : 60 };
      gsap.to(site, { ...goal, duration: reduced ? 0 : seconds, ease: 'power2.inOut', overwrite: true, onUpdate: request });
    });
    poles.forEach((pole) => growPole(pole, index < 0 ? FAR_POLE : 1, seconds));
    fly(index < 0 ? home() : at(index), seconds);
  }
  function growPole(pole: THREE.Group, scale: number, seconds: number) {
    gsap.to(pole.scale, { x: scale, y: scale, z: scale, duration: reduced ? 0 : seconds, ease: 'power2.inOut', overwrite: true, onUpdate: request });
  }

  async function build(city: CityShape) {
    if (disposed) return;
    // Prepared out of sight; it joins the scene once the graphics card has the shaders ready.
    const model = new THREE.Group();
    // Streets
    const streets = keep(new THREE.BufferGeometry());
    streets.setAttribute('position', new THREE.BufferAttribute(city.place, 3));
    streets.setAttribute('tier', new THREE.BufferAttribute(city.tone, 1));
    model.add(new THREE.Mesh(streets, keep(new THREE.ShaderMaterial({
      uniforms,
      side: THREE.DoubleSide,
      vertexShader: `attribute float tier; varying float vTier; varying vec2 vAt;
        void main() { vTier = tier; vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 ground; varying float vTier; varying vec2 vAt; ${FADE}
        void main() {
          vec3 c = vTier > 1.5 ? vec3(0.80, 0.70, 0.47) : vTier > 0.5 ? vec3(0.42, 0.40, 0.25) : vec3(0.155, 0.16, 0.085);
          gl_FragColor = vec4(mix(c, ground, fade(vAt)), 1.0);
          #include <colorspace_fragment>
        }`,
    }))));

    // Blocks, and their shadows laid flat on the ground
    const box = keep(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
    const shape = keep(new THREE.InstancedBufferGeometry());
    shape.index = box.index;
    shape.setAttribute('position', box.getAttribute('position'));
    shape.setAttribute('normal', box.getAttribute('normal'));
    shape.instanceCount = city.spot.length / 3;
    shape.setAttribute('spot', new THREE.InstancedBufferAttribute(city.spot, 3));
    shape.setAttribute('size', new THREE.InstancedBufferAttribute(city.size, 3));
    const body = `attribute vec3 spot; attribute vec3 size; ${RISE}
      vec3 stand(out float up) {
        up = rise(spot.xy);
        vec3 p = position * size * vec3(1.0, up, 1.0);
        float c = cos(spot.z), s = sin(spot.z);
        return vec3(c * p.x + s * p.z + spot.x, p.y, -s * p.x + c * p.z + spot.y);
      }`;
    const solid = keep(new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `${body} varying vec3 vN; varying vec3 vP; varying float vUp; varying vec2 vSpot; varying float vY;
        void main() {
          vec3 p = stand(vUp);
          float c = cos(spot.z), s = sin(spot.z);
          vN = vec3(c * normal.x + s * normal.z, normal.y, -s * normal.x + c * normal.z);
          vP = p; vSpot = spot.xy; vY = position.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform vec3 ground; varying vec3 vN; varying vec3 vP; varying float vUp; varying vec2 vSpot; varying float vY; ${FADE}
        void main() {
          float sun = max(dot(normalize(vN), normalize(vec3(-0.75, 1.3, -0.5))), 0.0);
          vec3 lit = vec3(0.90, 0.77, 0.54) * (0.30 + 0.78 * sun);
          if (vN.y < 0.5) {
            lit *= mix(0.62, 1.0, vY);
            // Floors
            float line = fract(vP.y / 2.4);
            float fine = clamp(1.0 - fwidth(vP.y / 2.4) * 3.0, 0.0, 1.0);
            lit *= 1.0 - 0.2 * fine * step(0.62, line);
          }
          vec3 low = ground * (0.75 + 0.75 * sun);
          vec3 c = mix(low, lit, smoothstep(0.2, 0.85, vUp));
          gl_FragColor = vec4(mix(c, ground, fade(vSpot)), 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    const shade = keep(new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `${body} varying vec2 vSpot; varying float vUp;
        void main() {
          vec3 p = stand(vUp); vSpot = spot.xy;
          p.xz += p.y * vec2(0.577, 0.385); p.y = 0.34;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform vec3 ground; varying vec2 vSpot; varying float vUp; ${FADE}
        void main() {
          gl_FragColor = vec4(mix(ground * 0.42, ground, fade(vSpot)), 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    for (const material of [shade, solid]) {
      const mesh = new THREE.Mesh(shape, material);
      mesh.frustumCulled = false;
      model.add(mesh);
    }

    // A little traffic
    const roads = city.roads.filter((line) => Math.hypot(line[0], line[1]) < CITY_RADIUS * 0.75);
    roads.forEach((line, i) => {
      const lengths: number[] = [];
      for (let k = 0; k + 3 < line.length; k += 2) lengths.push(Math.hypot(line[k + 2] - line[k], line[k + 3] - line[k + 1]) || 0.01);
      const total = lengths.reduce((a, b) => a + b, 0);
      if (total > 45) cars.push({ line, lengths, total, at: (i * 37) % total, pace: 9 + (i % 5) * 2 });
    });
    if (!reduced) {
      const paint = keep(new THREE.MeshPhongMaterial({ specular: 0x999999 }));
      carMesh = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(1.3, 1.1, 2.8)), paint, cars.length);
      carMesh.frustumCulled = false;
      const colors = ['#b4232a', '#f6eedd', '#1b1c18', '#e3b160'].map((c) => new THREE.Color(c));
      cars.forEach((_, i) => carMesh!.setColorAt(i, colors[i % 4]));
      model.add(carMesh);
      moveCars(0);
    }
    await renderer.compileAsync(model, camera, scene);
    if (disposed) return;
    scene.add(model);
    // The city comes up out of the ground.
    if (shown || reduced) wake();
    request();
    ready = true;
  }
  let ready = false;
  let woken = false;
  function wake() {
    if (woken) return;
    woken = true;
    gsap.to(uniforms.awake, { value: 1, duration: reduced ? 0 : 2.2, ease: 'power2.out', onUpdate: request });
    if (selected < 0) fly(home(), 2.4);
  }

  // Drag to look around, tap a pole to go there. Up and down on a phone still scrolls the page.
  let grab: { x: number; y: number; turn: number; tilt: number; moved: boolean } | null = null;
  const down = (event: PointerEvent) => {
    if (event.button || !event.isPrimary) return;
    grab = { x: event.clientX, y: event.clientY, turn: orbit.toTurn, tilt: orbit.toTilt, moved: false };
  };
  const move = (event: PointerEvent) => {
    if (!event.isPrimary) return;
    aim(event);
    if (ray.ray.intersectPlane(floor, hit)) {
      hover.x = hit.x;
      hover.z = hit.z;
      hover.on = true;
    }
    if (grab) {
      const [dx, dy] = [event.clientX - grab.x, event.clientY - grab.y];
      if (!grab.moved && Math.hypot(dx, dy) > 6) {
        grab.moved = true;
        canvas.setPointerCapture(event.pointerId);
        host.dataset.used = 'true';
      }
      if (grab.moved) {
        orbit.toTurn = grab.turn - dx * 0.005;
        orbit.toTilt = Math.min(1.35 - view.tilt, Math.max(0.24 - view.tilt, grab.tilt + dy * 0.003));
      }
    } else canvas.style.cursor = poleAt() >= 0 ? 'pointer' : '';
    request();
  };
  const up = (event: PointerEvent) => {
    if (grab && !grab.moved && event.type === 'pointerup') {
      aim(event);
      const i = poleAt();
      if (i >= 0) onPick(i);
    }
    grab = null;
    if (event.pointerType !== 'mouse') hover.on = false;
    request();
  };
  const leave = () => {
    hover.on = false;
    request();
  };
  const lost = (event: Event) => {
    event.preventDefault();
    onLost();
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', leave);
  canvas.addEventListener('webglcontextlost', lost);

  const size = new ResizeObserver(() => {
    const first = !width;
    const before = width;
    width = host.clientWidth;
    height = host.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(MAX_PIXELS / (width * height)))));
    renderer.setSize(width, height);
    if (first) Object.assign(view, home(), woken ? {} : { far: home().far * 1.5 });
    else if (before !== width && woken) fly(selected < 0 ? home() : at(selected), 0.3);
    request();
  });
  size.observe(host);
  const seen = new IntersectionObserver(([entry]) => {
    // A sliver under the navbar is not worth drawing.
    shown = entry.isIntersecting && entry.intersectionRatio > 0.04;
    calm = entry.intersectionRatio < 0.6;
    last = 0;
    if (shown && ready && entry.intersectionRatio > 0.25) wake();
    if (shown) request();
  }, { threshold: [0, 0.05, 0.3, 0.61], rootMargin: '-84px 0px 0px' });
  seen.observe(host);

  const worker = new Worker(new URL('./cityWorker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }: MessageEvent<CityShape>) => {
    worker.terminate();
    void build(data);
  };

  return {
    select,
    load: (paths: string[]) => worker.postMessage({ paths, sites: SITES }),
    dispose() {
      disposed = true;
      worker.terminate();
      cancelAnimationFrame(frame);
      size.disconnect();
      seen.disconnect();
      gsap.killTweensOf([view, orbit, uniforms.awake, ...uniforms.sites.value, ...poles.map((pole) => pole.scale)]);
      canvas.removeEventListener('webglcontextlost', lost);
      trash.forEach((thing) => thing.dispose());
      canvas.remove();
    },
  };
}
