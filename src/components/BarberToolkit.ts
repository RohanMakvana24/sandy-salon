import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createGroomingToolsAssembly } from './BarberScissorsModel';
import type { Service3DObjectType } from '../utils/servicesKinematics';

// Local XY is the surface of the insert. Positive Z points out of the case.
function outline(w: number, h: number, r: number, x = 0, y = 0) {
  const path = new T.Shape();
  const a = w / 2 - r,
    b = h / 2 - r;
  path.absarc(x + a, y + b, r, 0, Math.PI / 2, false);
  path.absarc(x - a, y + b, r, Math.PI / 2, Math.PI, false);
  path.absarc(x - a, y - b, r, Math.PI, Math.PI * 1.5, false);
  path.absarc(x + a, y - b, r, Math.PI * 1.5, Math.PI * 2, false);
  path.closePath();
  return path;
}

function grain() {
  const pixels = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    const n = 115 + Math.random() * 140;
    pixels.set([n, n, n, 255], i);
  }
  const map = new T.DataTexture(pixels, 256, 256);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

function dryerPocket() {
  const p = new T.Shape();
  p.moveTo(0.81, 2.02);
  p.lineTo(3.68, 2.02);
  p.quadraticCurveTo(3.88, 2.02, 3.88, 1.82);
  p.lineTo(3.88, -1.8);
  p.quadraticCurveTo(3.88, -2, 3.68, -2);
  p.lineTo(2.95, -2);
  p.quadraticCurveTo(2.75, -2, 2.75, -1.8);
  p.lineTo(2.75, -0.025);
  p.quadraticCurveTo(2.75, 0.175, 2.55, 0.175);
  p.lineTo(0.81, 0.175);
  p.quadraticCurveTo(0.61, 0.175, 0.61, 0.375);
  p.lineTo(0.61, 1.82);
  p.quadraticCurveTo(0.61, 2.02, 0.81, 2.02);
  return p;
}

export function makeToolkit(renderer: T.WebGLRenderer) {
  const root = new T.Group();
  const lid = new T.Group();
  lid.position.set(0, 2.29, 0.04);
  root.add(lid);
  const metal = (color: number, metalness = 0.1, roughness = 0.44) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const brass = metal(0xeab15b, 0.91, 0.19);
  const steel = metal(0xe8e3dd, 0.94, 0.17);
  const black = metal(0x272322, 0.38, 0.36);
  const rubber = metal(0x0c0b0b, 0.04, 0.65);
  const cream = metal(0xffe3b7, 0, 0.29);
  const leather = metal(0x291f19, 0.04, 0.56);
  const velvet = metal(0x605b34, 0.03, 0.92);
  const lining = metal(0x201f10, 0, 0.95);
  const noise = grain();
  const hide = noise.clone();
  hide.repeat.set(2.4, 1.35);
  leather.map = leather.bumpMap = hide;
  leather.bumpScale = 0.14;
  lining.map = noise;
  velvet.map = velvet.bumpMap = noise;
  velvet.bumpScale = 0.045;
  const mesh = (parent: T.Object3D, geo: T.BufferGeometry, mat: T.Material, x = 0, y = 0, z = 0) => {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const box = (
    p: T.Object3D,
    m: T.Material,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    r = 0.04,
  ) => mesh(p, new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z);
  const cyl = (
    p: T.Object3D,
    m: T.Material,
    r: number,
    h: number,
    x: number,
    y: number,
    z: number,
    axis = 'y',
  ) => {
    const obj = mesh(p, new T.CylinderGeometry(r, r, h, 48), m, x, y, z);
    if (axis === 'x') obj.rotation.z = Math.PI / 2;
    if (axis === 'z') obj.rotation.x = Math.PI / 2;
    return obj;
  };
  const ring = (p: T.Object3D, m: T.Material, r: number, t: number, x: number, y: number, z: number) =>
    mesh(p, new T.TorusGeometry(r, t, 10, 60), m, x, y, z);
  const tube = (p: T.Object3D, m: T.Material, points: number[][], r: number) =>
    mesh(
      p,
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v))), 36, r, 10),
      m,
    );
  const border = (
    p: T.Object3D,
    m: T.Material,
    w: number,
    h: number,
    y: number,
    z: number,
    r: number,
  ) => {
    const path = outline(w, h, 0.21)
      .getPoints(10)
      .map((v) => new T.Vector3(v.x, v.y, 0));
    return mesh(p, new T.TubeGeometry(new T.CatmullRomCurve3(path, true), 120, r, 8, true), m, 0, y, z);
  };
  function stitch(parent: T.Object3D, y: number, z: number) {
    const path = outline(8.32, 4.52, 0.31).getSpacedPoints(320);
    const geo = new T.BufferGeometry().setFromPoints(path.map((v) => new T.Vector3(v.x, v.y, 0)));
    const seam = new T.Line(
      geo,
      new T.LineDashedMaterial({ color: 0xbb8749, dashSize: 0.049, gapSize: 0.038 }),
    );
    seam.computeLineDistances();
    seam.position.set(0, y, z);
    parent.add(seam);
  }

  box(root, leather, 8.58, 4.78, 0.56, 0, 0, -0.655, 0.22);
  const shell = outline(8.45, 4.65, 0.28);
  shell.holes.push(outline(8, 4.25, 0.24));
  mesh(
    root,
    new T.ExtrudeGeometry(shell, { depth: 0.5, bevelSize: 0.046, bevelThickness: 0.035 }),
    leather,
    0,
    0,
    -0.55,
  );
  border(root, black, 8.35, 4.53, 0, -0.04, 0.049);
  stitch(root, 0, 0.011);
  box(lid, leather, 8.58, 4.78, 0.39, 0, -2.29, 0.45, 0.19);
  box(lid, leather, 8.15, 4.31, 0.16, 0, -2.29, 0.22, 0.14);
  border(lid, leather, 8.24, 4.42, -2.29, 0.15, 0.108);
  stitch(lid, -2.29, 0.045);
  // Inlaid monogram, constructed from raised metal strokes facing the inner lid.
  const badge = new T.Group();
  badge.position.set(0, -2.29, 0.105);
  badge.rotation.x = Math.PI;
  badge.scale.y = 1.52;
  lid.add(badge);
  ring(badge, brass, 0.78, 0.017, 0, 0, 0);
  tube(
    badge,
    brass,
    [
      [0, 0.21],
      [-0.16, 0.33],
      [-0.38, 0.27],
      [-0.41, 0.08],
      [-0.08, -0.1],
      [-0.1, -0.29],
      [-0.32, -0.33],
      [-0.46, -0.24],
    ],
    0.039,
  );
  box(badge, brass, 0.075, 1, 0.07, 0.13, 0.15, 0);
  ring(badge, brass, 0.224, 0.04, 0.35, -0.09, 0);
  for (const s of [-1, 1]) {
    const x = s * 3.58;
    cyl(root, brass, 0.105, 0.65, x, 2.29, 0.04, 'x');
    for (const dx of [-0.2, 0.2]) cyl(root, black, 0.108, 0.021, x + dx, 2.29, 0.04, 'x');
    box(lid, brass, 0.56, 0.39, 0.17, x, -0.14, 0.06);
    box(lid, brass, 0.55, 0.27, 0.28, s * 2.88, -4.56, 0.25);
    box(root, brass, 0.61, 0.14, 0.63, s * 2.88, -2.4, -0.44, 0.07);
    box(root, brass, 0.37, 0.11, 0.45, s * 2.88, -2.52, -0.36);
    cyl(root, brass, 0.082, 0.46, s * 2.88, -2.55, -0.19, 'x');
    box(root, brass, 0.34, 0.23, 0.38, s * 1.36, -2.47, -0.46);
    cyl(root, brass, 0.112, 0.42, s * 1.36, -2.65, -0.46, 'x');
  }
  for (const side of [-1, 1]) {
    for (const y of [-0.65, -0.25]) {
      cyl(root, black, 0.034, 0.028, side * 3.09, -2.483, y, 'y');
      cyl(root, brass, 0.022, 0.033, side * 3.09, -2.483, y, 'y');
    }
    box(root, brass, 0.26, 0.07, 0.24, side * 2.88, -2.594, -0.4, 0.02);
  }
  stitch(root, 0, -0.83);
  tube(
    root,
    leather,
    [
      [-1.36, -2.63, -0.46],
      [-1.23, -3, -0.46],
      [0, -3.07, -0.46],
      [1.23, -3, -0.46],
      [1.36, -2.63, -0.46],
    ],
    0.122,
  );

  const slots: [Service3DObjectType, number, number, number, number][] = [
    ['scissors', -3.09, 0, 1.65, 4.05],
    ['razor', -1.57, 0, 1.05, 4.05],
    ['bottle', -0.22, 0.81, 1.28, 2.42],
    ['dryer', 2.24, 0.02, 3.27, 4],
    ['skincare', -0.22, -1.3, 1.28, 1.39],
    ['colorbowl', 1.62, -0.98, 1.9, 1.94],
  ];
  const tray = outline(8.09, 4.33, 0.25);
  const tools = new Map<Service3DObjectType, T.Group>();
  const targets: T.Mesh[] = [];
  const lights = new Map<Service3DObjectType, T.MeshBasicMaterial>();
  const invisible = new T.MeshBasicMaterial({ visible: false });
  for (const [type, x, y, w, h] of slots) {
    // An L-shaped pocket leaves a separate compartment under the barrel.
    const pocket = type === 'dryer' ? dryerPocket() : outline(w, h, 0.16, x, y);
    tray.holes.push(pocket);
    const tool = new T.Group();
    tool.userData.type = type;
    tool.position.set(x, y, 0);
    root.add(tool);
    tools.set(type, tool);
    const light = new T.MeshBasicMaterial({ color: 0xffcd6a, toneMapped: false, transparent: true, opacity: 0 });
    lights.set(type, light);
    const edge = pocket
      .getSpacedPoints(144)
      .slice(0, -1)
      .map((v) => new T.Vector3(v.x, v.y, 0.049));
    const rim = mesh(
      root,
      new T.TubeGeometry(new T.CatmullRomCurve3(edge, true), 128, 0.016, 8, true),
      light,
    );
    rim.castShadow = false;
    const hit = mesh(root, new T.ShapeGeometry(pocket), invisible, 0, 0, 0.05);
    hit.userData.type = type;
    hit.castShadow = false;
    targets.push(hit);
  }
  mesh(
    root,
    new T.ExtrudeGeometry(tray, {
      depth: 0.43,
      bevelSegments: 3,
      bevelSize: 0.025,
      bevelThickness: 0.032,
      curveSegments: 10,
    }),
    velvet,
    0,
    0,
    -0.43,
  );
  box(root, lining, 8.05, 4.29, 0.04, 0, 0, -0.23);
  const scissors = createGroomingToolsAssembly(renderer, false);
  const shears = scissors.scissorsGroup;
  shears.rotation.z = 1.51;
  scissors.upperBladeGroup.rotation.z = 0.044;
  scissors.lowerBladeGroup.rotation.z = -0.044;
  shears.scale.setScalar(1.24);
  shears.position.set(0, 0, 0);
  shears.position.sub(new T.Box3().setFromObject(shears, true).getCenter(new T.Vector3()));
  tools.get('scissors')!.add(shears);

  // Numbered brass inlay below the shears.
  box(root, brass, 0.42, 0.215, 0.04, -3.09, -1.81, 0.04, 0.02);
  ring(root, black, 0.048, 0.009, -3.15, -1.81, 0.064).scale.x = 0.72;
  box(root, black, 0.016, 0.105, 0.008, -3.035, -1.81, 0.063);
  for (const x of [-3.263, -2.917]) cyl(root, black, 0.012, 0.012, x, -1.81, 0.063, 'z');

  const razor = tools.get('razor')!;
  const wood = metal(0x532c17, 0.16, 0.35);
  wood.bumpMap = hide;
  wood.bumpScale = 0.045;
  box(razor, wood, 0.41, 2.06, 0.2, -0.09, -0.79, 0, 0.1).rotation.z = -0.11;
  box(razor, steel, 0.44, 1.82, 0.096, 0.08, 0.93, 0, 0.045).rotation.z = -0.07;
  box(razor, black, 0.064, 1.67, 0.105, -0.109, 0.86, 0).rotation.z = -0.07;
  for (const y of [0.11, -1.55]) cyl(razor, brass, 0.063, 0.035, 0.11 * y, y, 0.11, 'z');

  const bottle = tools.get('bottle')!;
  const glass = new T.MeshPhysicalMaterial({
    color: 0x713004,
    roughness: 0.19,
    clearcoat: 1,
    metalness: 0.32,
  });
  cyl(bottle, glass, 0.386, 1.22, 0, -0.38, 0.16);
  for (const y of [-0.96, 0.22]) ring(bottle, glass, 0.339, 0.05, 0, y, 0.16).rotation.x = Math.PI / 2;
  cyl(bottle, glass, 0.25, 0.22, 0, 0.31, 0.16);
  cyl(bottle, black, 0.32, 0.34, 0, 0.565, 0.16);
  cyl(bottle, brass, 0.327, 0.056, 0, 0.41, 0.16);
  const ribs = Array.from({ length: 44 }, (_, i) => {
    const angle = (i * Math.PI) / 22;
    return new T.CylinderGeometry(0.012, 0.012, 0.25, 5).translate(
      0.32 * Math.cos(angle),
      0.57,
      0.16 + 0.32 * Math.sin(angle),
    );
  });
  mesh(bottle, mergeGeometries(ribs), black);
  ribs.forEach((g) => g.dispose());
  mesh(bottle, new T.CapsuleGeometry(0.155, 0.31, 8, 24), rubber, 0, 0.827, 0.16);

  const dryer = tools.get('dryer')!;
  const barrel = new T.Group();
  barrel.position.set(0, 1.02, 0.28);
  barrel.rotation.y = 0.19;
  dryer.add(barrel);
  cyl(barrel, black, 0.607, 2.69, 0, 0, 0, 'x');
  for (const x of [-0.95, 1.25]) cyl(barrel, brass, 0.612, 0.043, x, 0, 0, 'x');
  cyl(barrel, rubber, 0.56, 0.035, -1.36, 0, 0, 'x');
  for (let i = 1; i < 7; i++)
    ring(barrel, black, i * 0.083, 0.017, -1.386, 0, 0).rotation.y = Math.PI / 2;
  const emblem = badge.clone();
  emblem.scale.setScalar(0.32);
  emblem.rotation.x = 0;
  emblem.position.set(0.15, 0, 0.622);
  barrel.add(emblem);
  const handle = new T.Group();
  handle.position.set(1.065, -0.44, 0.15);
  handle.rotation.z = 0.085;
  dryer.add(handle);
  cyl(handle, black, 0.294, 2.35, 0, 0, 0);
  cyl(handle, brass, 0.299, 0.04, 0, -1, 0);
  cyl(handle, rubber, 0.14, 0.34, 0, -1.32, 0);
  box(handle, rubber, 0.21, 0.55, 0.09, 0, 0.15, 0.275);
  box(handle, brass, 0.125, 0.16, 0.09, 0, 0.23, 0.314);

  const jar = tools.get('skincare')!;
  cyl(jar, black, 0.555, 0.43, 0, 0, 0.019, 'z');
  cyl(jar, cream, 0.498, 0.051, 0, 0, 0.245, 'z');
  ring(jar, brass, 0.536, 0.026, 0, 0, 0.236);
  const swirl = Array.from({ length: 65 }, (_, i) => {
    const r = 0.421 * (1 - i / 65);
    return [r * Math.cos(i * 0.27), r * Math.sin(i * 0.27), 0.269 + i * 0.0018];
  });
  tube(jar, cream, swirl, 0.062);

  const bowl = tools.get('colorbowl')!;
  const profile = [
    [0, -0.2],
    [0.49, -0.2],
    [0.64, -0.17],
    [0.77, -0.04],
    [0.87, 0.29],
    [0.82, 0.29],
    [0.72, 0.02],
    [0.52, -0.11],
    [0, -0.11],
  ];
  mesh(
    bowl,
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      64,
    ),
    black,
  ).rotation.x = Math.PI / 2;
  ring(bowl, black, 0.846, 0.03, 0, 0, 0.29);
  const brush = new T.Group();
  brush.rotation.z = -0.58;
  brush.position.set(0.12, 0.06, 0.375);
  bowl.add(brush);
  mesh(brush, new T.CylinderGeometry(0.025, 0.096, 1.33, 20), black, 0, 0.49, 0);
  box(brush, black, 0.69, 0.31, 0.102, 0, -0.235, 0);
  const tufts = Array.from({ length: 27 }, (_, i) =>
    new T.CylinderGeometry(0.012, 0.008, 0.425, 6).translate((i - 13) * 0.024, -0.57, 0),
  );
  mesh(brush, mergeGeometries(tufts), metal(0x72513a));
  tufts.forEach((g) => g.dispose());

  return {
    root,
    lid,
    tools,
    lights,
    targets,
    dispose() {
      shears.removeFromParent();
      scissors.dispose();
      const geometries = new Set<T.BufferGeometry>();
      const materials = new Set<T.Material>();
      root.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Line) {
          geometries.add(o.geometry);
          materials.add(o.material);
        }
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      noise.dispose();
      hide.dispose();
    },
  };
}
