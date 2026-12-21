import { createWallDecor } from './WallDecor';
import * as THREE from 'three';
import { FLOOR_LEVEL_Y } from './HeroPlatformAndFloor';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { createAnimatedBarberPole, createDecorativePottedPlant, createGroomingTrolley, TrackedDisposal } from './HeroSalonProps';
import { createSalonWall, createDisplayShelves } from './SalonWall';

export interface HeroSalonEnvironmentRig {
  group: THREE.Group;
  update: (elapsed: number, reducedMotion: boolean) => void;
  resize: (aspect: number, mobile: boolean) => void;
  setReveal: (reveal: number) => void;
  dispose: () => void;
}

// The same arch outlines the tinted glass, metal frame and indirect wall light.
function arch(radius: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-radius, 0.18);
  shape.lineTo(-radius, 1.76);
  shape.absarc(0, 1.76, radius, Math.PI, 0, true);
  shape.lineTo(radius, 0.18);
  shape.closePath();
  return shape;
}

export function createHeroSalonEnvironment(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  isMobile: boolean
): HeroSalonEnvironmentRig {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const tracker: TrackedDisposal = {
    trackGeo: <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    },
    trackMat: <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    },
    trackTex: <T extends THREE.Texture>(t: T): T => {
      textures.push(t);
      return t;
    },
  };

  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

  const radius = 1.05;
  const mirror = new THREE.Group();
  mirror.position.set(isMobile ? 0 : 0.19, 0, -1.16);
  group.add(mirror);

  const frame = tracker.trackMat(new THREE.MeshStandardMaterial({
    color: 0xb79462, emissive: 0x875523, metalness: 0.82, roughness: 0.33,
  }));
  const brass = tracker.trackGeo(new THREE.ExtrudeGeometry(arch(radius + 0.024), {
    depth: 0.045, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 48,
  }));
  mirror.add(new THREE.Mesh(brass, frame));

  const glass = tracker.trackGeo(new THREE.ShapeGeometry(arch(radius), 48));
  // Use a single reflection pass on desktop. Smaller devices use tinted glass.
  const reflection = !isSoftwareGl && !isMobile
    ? new Reflector(glass, { textureWidth: 512, textureHeight: 512, color: 0x57524c, clipBias: 0.003 })
    : null;
  if (reflection) {
    reflection.position.z = 0.055;
    mirror.add(reflection);
  }
  const tint = tracker.trackMat(new THREE.MeshPhysicalMaterial({
    color: 0x242726, metalness: 0.62, roughness: 0.45, clearcoat: 0.08,
    transparent: !!reflection, opacity: reflection ? 0.74 : 1,
  }));
  const pane = new THREE.Mesh(glass, tint);
  pane.position.z = 0.058;
  mirror.add(pane);

  const logo = document.createElement('canvas');
  logo.width = logo.height = 256;
  const ink = logo.getContext('2d')!;
  const gold = ink.createLinearGradient(0, 10, 0, 240);
  gold.addColorStop(0, '#c89245');
  gold.addColorStop(0.48, '#ffe2a3');
  gold.addColorStop(1, '#ae7735');
  ink.fillStyle = gold;
  ink.font = '170px Georgia, serif';
  ink.fillText('S', 44, 151);
  ink.fillText('B', 95, 211);
  const logoMap = tracker.trackTex(new THREE.CanvasTexture(logo));
  logoMap.colorSpace = THREE.SRGBColorSpace;
  const mark = new THREE.Mesh(
    tracker.trackGeo(new THREE.PlaneGeometry(0.46, 0.46)),
    tracker.trackMat(new THREE.MeshBasicMaterial({ map: logoMap, transparent: true, toneMapped: false }))
  );
  mark.position.set(0, 2.49, 0.065);
  mirror.add(mark);


  // Bake the backlight once, so the soft edge also works without bloom.
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(160, 160);
  ctx.translate(1.6, 3.5);
  ctx.scale(1, -1);
  ctx.beginPath();
  for (const point of arch(radius).getPoints(48)) ctx.lineTo(point.x, point.y);
  ctx.closePath();
  ctx.fillStyle = '#ffcf87';
  ctx.shadowColor = '#ffb965';
  for (const blur of [16, 52, 90]) {
    ctx.shadowBlur = blur;
    ctx.fill();
  }
  const glow = tracker.trackTex(new THREE.CanvasTexture(canvas));
  glow.colorSpace = THREE.SRGBColorSpace;
  const backlight = tracker.trackMat(new THREE.MeshBasicMaterial({
    map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  const wash = new THREE.Mesh(tracker.trackGeo(new THREE.PlaneGeometry(3.2, 4)), backlight);
  wash.position.set(0, 1.5, -0.04);
  mirror.add(wash);

  const shelves = createDisplayShelves(tracker);
  group.add(createSalonWall(tracker), shelves);

  let compact = isMobile;
  const decor = createWallDecor(tracker);
  group.add(decor.clock, decor.emblem);

  const pole = createAnimatedBarberPole(tracker, maxAnisotropy, isSoftwareGl);
  group.add(pole.group);

  const trolley = createGroomingTrolley(tracker, isSoftwareGl);
  trolley.position.set(1.66, FLOOR_LEVEL_Y, -0.63);
  trolley.rotation.y = -0.26;
  group.add(trolley);

  const leftEdgePlant = createDecorativePottedPlant(tracker, isSoftwareGl, {
    potRadius: 0.13,
    potHeight: 0.30,
    leafCount: isMobile ? 10 : 16,
    leafScale: 1.32,
  });
  leftEdgePlant.position.set(-1.24, FLOOR_LEVEL_Y, -0.76);
  group.add(leftEdgePlant);

  const setReveal = (reveal: number) => {
    const r = Math.max(0.05, Math.min(1, reveal));
    decor.reveal(r, compact);
    pole.setReveal(r);
    frame.emissiveIntensity = r;
    backlight.opacity = 0.79 * r;
  };

  return {
    group,
    setReveal,
    update: (elapsed, reducedMotion) => {
      decor.update(reducedMotion);
      if (!reducedMotion && pole.group.visible) pole.update(elapsed * 0.55);
    },
    resize: (aspect, mobile) => {
      compact = mobile;
      mirror.position.x = mobile ? 0 : 0.19;
      // Fit the fixtures between the arch and the viewport edges.
      const scale = mobile
        ? THREE.MathUtils.clamp((aspect - 0.54) * 2.1, 0.42, 0.64)
        : THREE.MathUtils.clamp((aspect - 1.18) * 2.1, 0.49, 0.93);
      const side = mobile ? 1.1 + scale * 0.5 : 1.31 + scale * 0.52;
      decor.clock.position.set(side, mobile ? 2.13 : 2.29, -1.18);
      decor.clock.scale.setScalar(scale);
      decor.emblem.position.set(mobile ? -side : -1.44, mobile ? 2.13 : 2.24, -1.18);
      decor.emblem.scale.setScalar(scale);
      pole.group.position.set(side, mobile ? 1.48 : 1.41, -1.05);
      pole.group.scale.setScalar(scale);
      decor.clock.visible = mobile ? aspect >= 0.71 : aspect >= 1.42;
      decor.emblem.visible = mobile ? decor.clock.visible : aspect >= 1.42;
      pole.group.visible = decor.clock.visible;
      // Reserve the space beyond the clock for the illuminated display.
      const room = aspect * 2.08 - 3.38;
      shelves.visible = !mobile && room > .68;
      const size = Math.min(1, room / 1.25);
      if (shelves.visible) {
        shelves.scale.setScalar(size);
        shelves.position.set(2.31 + room / 2, 1.68 - size * .72, -1.385);
      }
      trolley.visible = !mobile && aspect > 1.75;
    },
    dispose: () => {
      reflection?.dispose();

      textures.forEach((t) => t.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
