import * as T from 'three';
import { angleDelta, pins } from '../utils/branches';

// The dial and all 3D parts use the same 1000-unit, north-up coordinate system.
export function drawDial(canvas: HTMLCanvasElement, roads: string[] = []) {
  const c = canvas.getContext('2d')!;
  const scale = canvas.width / 1000;
  c.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
  const circle = (r: number, fill: string | CanvasGradient) => {
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
  };
  const gold = c.createLinearGradient(-430, -370, 420, 410);
  ['#71441c', '#ffe7aa', '#b28243', '#f8d792', '#815021'].forEach((color, i) =>
    gold.addColorStop(i / 4, color),
  );
  circle(490, gold);
  c.save();
  for (let i = 0; i < 360; i++) {
    const major = i % 10 === 0;
    c.fillStyle = '#33200b';
    c.fillRect(-1, -395, major ? 3 : 1.6, -(major ? 22 : i % 5 === 0 ? 15 : 9));
    if (major) {
      const cardinal = i % 90 === 0;
      c.font = cardinal ? 'bold 42px Georgia' : 'bold 21px Georgia';
      c.textAlign = 'center';
      c.save();
      c.translate(0, -435);
      if (i > 90 && i < 270) c.rotate(Math.PI);
      c.fillText(cardinal ? 'NESW'[i / 90] : String(i), 0, cardinal ? 14 : 7);
      c.restore();
    }
    c.rotate(Math.PI / 180);
  }
  c.restore();
  circle(395, '#432a16');
  circle(386, '#a88b52');
  const face = c.createRadialGradient(-100, -70, 10, 0, 0, 380);
  face.addColorStop(0, '#54562b');
  face.addColorStop(0.78, '#333e19');
  face.addColorStop(1, '#141b0d');
  circle(379, face);
  c.save();
  c.clip();
  for (const pin of pins) {
    const glow = c.createRadialGradient(pin.x, -pin.y, 5, pin.x, -pin.y, 157);
    glow.addColorStop(0, '#8294299c');
    glow.addColorStop(1, '#52612000');
    c.fillStyle = glow;
    c.fillRect(-400, -400, 800, 800);
  }
  roads.forEach((d, i) => {
    c.lineWidth = [1.1, 2, 4][i];
    c.strokeStyle = ['#e1ce8da6', '#e3bf74', '#ffce73'][i];
    c.stroke(new Path2D(d));
  });
  c.restore();
  // Fine grain in the lacquer and rings of machining marks on the brass.
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = (Math.random() - 0.5) * 26;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += v;
  }
  c.putImageData(pixels, 0, 0);
  c.lineWidth = 0.6;
  for (let r = 397; r < 478; r += 1.5) {
    c.strokeStyle = r % 3 === 1 ? '#5c381a45' : '#fffbe33d';
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.stroke();
  }
}

export function makeCompass(el: HTMLDivElement, initial: number) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-500, 500, 500, -500, 1, 1400);
  camera.position.z = 900;
  const brass = new T.MeshPhongMaterial({ color: 0xc88a41, specular: 0xffe9ad, shininess: 35 });
  const dark = new T.MeshPhongMaterial({ color: 0x48301c, specular: 0xffd899, shininess: 45 });
  const ruby = new T.MeshPhongMaterial({
    color: 0xad1217,
    specular: 0xff9283,
    shininess: 22,
    flatShading: true,
  });
  function add(parent: T.Object3D, geo: T.BufferGeometry, mat: T.Material, z: number) {
    const obj = new T.Mesh(geo, mat);
    obj.position.z = z;
    parent.add(obj);
    return obj;
  }
  for (const [r, t] of [
    [481, 11],
    [464, 3],
    [389, 5],
    [377, 4],
  ]) {
    add(scene, new T.TorusGeometry(r, t, 16, 192), r === 389 ? dark : brass, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const screw = add(scene, new T.SphereGeometry(14, 24, 16), brass, 20);
    screw.position.set(476 * Math.cos(a), 476 * Math.sin(a), 20);
    add(screw, new T.CylinderGeometry(4, 4, 4, 6).rotateX(Math.PI / 2), dark, 12);
  }
  const needle = new T.Group();
  scene.add(needle);
  for (const s of [-1, 1]) {
    const blade = new T.BufferGeometry();
    blade.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [-16, 0, 24, 0, 0, 42, 0, 225, 24, 0, 0, 42, 16, 0, 24, 0, 225, 24],
        3,
      ),
    );
    blade.computeVertexNormals();
    add(needle, blade, s === 1 ? ruby : brass, 0).rotation.z = s === 1 ? 0 : Math.PI;
  }
  const cap = add(scene, new T.SphereGeometry(38, 48, 24), brass, 38);
  cap.scale.z = 0.48;
  add(scene, new T.TorusGeometry(28, 3, 12, 64), dark, 54);
  const key = new T.DirectionalLight(0xffedcc, 3.1);
  key.position.set(-4, 5, 6);
  const rim = new T.DirectionalLight(0xffdc93, 2);
  rim.position.set(5, -3, 2);
  scene.add(key, rim, new T.AmbientLight(0xffeedf, 0.57));
  const canvas = renderer.domElement;
  el.appendChild(canvas);
  let angle = initial,
    target = initial,
    frame = 0,
    last = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function render(now: number) {
    frame = 0;
    const dt = last ? Math.min(0.04, (now - last) / 1000) : 1 / 60;
    const delta = angleDelta(angle, target);
    if (reduced.matches || Math.abs(delta) < 0.002) {
      angle = target;
      last = 0;
    } else {
      angle += delta * (1 - Math.exp(-10 * dt));
      last = now;
      frame = requestAnimationFrame(render);
    }
    needle.rotation.z = -angle;
    renderer.render(scene, camera);
  }
  function point(to: number, drag = false) {
    target = to;
    if (drag) angle = target;
    if (!frame) frame = requestAnimationFrame(render);
  }
  const observer = new ResizeObserver(() => {
    const size = Math.min(1400, el.clientWidth * window.devicePixelRatio);
    renderer.setSize(size, size, false);
    point(target);
  });
  observer.observe(el);
  return {
    point,
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      scene.traverse((o) => {
        if (o instanceof T.Mesh) o.geometry.dispose();
      });
      [brass, dark, ruby].forEach((m) => m.dispose());
      renderer.dispose();
      canvas.remove();
    },
  };
}
