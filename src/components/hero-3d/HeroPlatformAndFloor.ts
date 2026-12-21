import * as THREE from 'three';
import { createLuxuryMarbleTextures } from './HeroSalonTextures';

export interface HeroPlatformAndFloorRig {
  group: THREE.Group;
  setReveal: (reveal: number) => void;
  dispose: () => void;
}

export const FLOOR_LEVEL_Y = 0;

// Soft light falling across polished stone, without another scene render.
function createFloorGlow() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  for (const [x, width, intensity] of [[-0.89, 0.36, 0.34], [1.25, 0.43, 0.35], [1.72, 0.19, 0.2]]) {
    ctx.save();
    ctx.translate(384 + x * 128, 22);
    ctx.scale(width * 128, 350);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    glow.addColorStop(0, '#ffc576');
    glow.addColorStop(0.3, '#b0723866');
    glow.addColorStop(1, '#a4683200');
    ctx.fillStyle = glow;
    ctx.globalAlpha = intensity;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function createChairContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const grad = ctx.createRadialGradient(128, 128, 22, 128, 128, 118);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.92)');
    grad.addColorStop(0.58, 'rgba(0, 0, 0, 0.65)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHeroPlatformAndFloor(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): HeroPlatformAndFloorRig {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  const marbleTex = createLuxuryMarbleTextures(maxAnisotropy);
  textures.push(marbleTex.albedoMap, marbleTex.roughnessMap);

  const floorGeo = trackGeo(new THREE.PlaneGeometry(18, 12));

  const marbleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfff5e9,
      map: marbleTex.albedoMap,
      roughnessMap: marbleTex.roughnessMap,
      roughness: 0.6,
      metalness: 0.22,
      clearcoat: 0.04,
      clearcoatRoughness: 0.16,
    })
  );

  const marbleFloor = new THREE.Mesh(floorGeo, marbleMat);
  marbleFloor.rotation.x = -Math.PI / 2;
  marbleFloor.position.set(-0.6, FLOOR_LEVEL_Y, -0.5);
  if (!isSoftwareGl) {
    marbleFloor.receiveShadow = true;
  }
  group.add(marbleFloor);

  const glowMap = createFloorGlow();
  textures.push(glowMap);
  const glowMat = trackMat(new THREE.MeshBasicMaterial({
    map: glowMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  const glow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6, 3)), glowMat);
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(0, 0.001, 0.16);
  group.add(glow);

  // Tight contact shadow directly beneath the chair hydraulic base & front peg at y = 0.002
  const chairShadowTex = createChairContactShadowTexture();
  textures.push(chairShadowTex);
  const chairShadowGeo = trackGeo(new THREE.PlaneGeometry(1.85, 1.95));
  const chairShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: chairShadowTex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  );
  const chairShadowMesh = new THREE.Mesh(chairShadowGeo, chairShadowMat);
  chairShadowMesh.rotation.x = -Math.PI / 2;
  chairShadowMesh.position.set(0, 0.002, 0.18);
  group.add(chairShadowMesh);

  const setReveal = (reveal: number) => {
    const r = Math.max(0.05, Math.min(1, reveal));
    glowMat.opacity = r;
    chairShadowMat.opacity = 0.65 + 0.3 * r;
  };

  return {
    group,
    setReveal,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
