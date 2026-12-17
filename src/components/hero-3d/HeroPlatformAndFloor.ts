import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { createLuxuryMarbleTextures } from './HeroSalonTextures';

export interface HeroPlatformAndFloorRig {
  group: THREE.Group;
  setReveal: (reveal: number) => void;
  dispose: () => void;
}

export const FLOOR_LEVEL_Y = -0.14;

/**
 * Generates radial contact-shadow + warm golden reflection pool under the platform & chair.
 */
function createContactPoolTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);

    // Warm golden outer floor bounce from platform LED rings
    const warmBounce = ctx.createRadialGradient(256, 256, 110, 256, 256, 252);
    warmBounce.addColorStop(0, 'rgba(235, 190, 115, 0.24)');
    warmBounce.addColorStop(0.55, 'rgba(185, 145, 82, 0.10)');
    warmBounce.addColorStop(1, 'rgba(15, 16, 18, 0)');
    ctx.fillStyle = warmBounce;
    ctx.fillRect(0, 0, size, size);

    // Tight dark contact shadow beneath the stepped platform perimeter
    const shadowGrad = ctx.createRadialGradient(256, 256, 115, 256, 256, 192);
    shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.96)');
    shadowGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.85)');
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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

/**
 * Builds the luxury dark veined marble floor (with subtle real-time reflection on capable GPUs)
 * and the wide two-tier circular platform with champagne-gold beveled edges & warm LED rings.
 * Top deck surface rests cleanly at y = 0.0 so the barber chair sits flush with zero floating.
 */
export function createHeroPlatformAndFloor(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  isMobile: boolean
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

  // ============================================================================
  // 1. LUXURY REFLECTIVE DARK MARBLE FLOOR (y = FLOOR_LEVEL_Y = -0.14)
  // ============================================================================
  const usePlanarReflector = !isSoftwareGl && !isMobile;
  let reflector: Reflector | null = null;

  const floorGeo = trackGeo(new THREE.PlaneGeometry(18, 12));

  if (usePlanarReflector) {
    reflector = new Reflector(floorGeo, {
      clipBias: 0.003,
      textureWidth: 512,
      textureHeight: 512,
      color: 0x3b352c,
    });
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.set(-0.6, FLOOR_LEVEL_Y - 0.002, -0.5);
    group.add(reflector);
  }

  const marbleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: marbleTex.albedoMap,
      roughnessMap: marbleTex.roughnessMap,
      roughness: 0.22,
      metalness: 0.08,
      clearcoat: 0.88,
      clearcoatRoughness: 0.16,
      transparent: usePlanarReflector,
      opacity: usePlanarReflector ? 0.84 : 1.0,
    })
  );

  const marbleFloor = new THREE.Mesh(floorGeo, marbleMat);
  marbleFloor.rotation.x = -Math.PI / 2;
  marbleFloor.position.set(-0.6, FLOOR_LEVEL_Y, -0.5);
  if (!isSoftwareGl) {
    marbleFloor.receiveShadow = true;
  }
  group.add(marbleFloor);

  // Floor contact shadow + warm LED bounce decal directly beneath the circular platform
  const poolTex = createContactPoolTexture();
  textures.push(poolTex);
  const poolGeo = trackGeo(new THREE.PlaneGeometry(4.4, 4.4));
  const poolMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  const poolMesh = new THREE.Mesh(poolGeo, poolMat);
  poolMesh.rotation.x = -Math.PI / 2;
  poolMesh.position.set(0, FLOOR_LEVEL_Y + 0.002, 0);
  group.add(poolMesh);

  // ============================================================================
  // 2. LUXURY STEPPED CIRCULAR PLATFORM (FLOOR_LEVEL_Y -0.14 -> TOP DECK 0.0)
  // ============================================================================
  const darkPlatformMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161719,
      metalness: 0.65,
      roughness: 0.34,
    })
  );

  const deckTopMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x181a1c,
      metalness: 0.55,
      roughness: 0.28,
      clearcoat: 0.38,
      clearcoatRoughness: 0.26,
    })
  );

  const champagneGoldRimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9be8a,
      metalness: 0.92,
      roughness: 0.2,
    })
  );

  const lowerLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe4ad,
      emissive: new THREE.Color(0xffc96b),
      emissiveIntensity: 1.9,
      roughness: 0.2,
      metalness: 0.1,
    })
  );

  const upperLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe7b8,
      emissive: new THREE.Color(0xffd27d),
      emissiveIntensity: 1.75,
      roughness: 0.2,
      metalness: 0.1,
    })
  );

  const platformGroup = new THREE.Group();
  platformGroup.position.set(0, FLOOR_LEVEL_Y, 0);
  group.add(platformGroup);

  const enableShadow = (mesh: THREE.Mesh) => {
    if (!isSoftwareGl) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
    return mesh;
  };

  // Lower tier stepped LatheGeometry profile (radius 1.62 -> 1.48, height 0 -> 0.075)
  const lowerSkirtProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.62, 0.0),
    new THREE.Vector2(1.62, 0.022),
    new THREE.Vector2(1.59, 0.058),
    new THREE.Vector2(1.52, 0.075),
    new THREE.Vector2(1.22, 0.075),
    new THREE.Vector2(1.22, 0.0),
  ];
  const lowerSkirtGeo = trackGeo(new THREE.LatheGeometry(lowerSkirtProfile, 72));
  const lowerSkirtMesh = enableShadow(new THREE.Mesh(lowerSkirtGeo, darkPlatformMat));
  platformGroup.add(lowerSkirtMesh);

  // Outer lower champagne-gold beveled trim collar
  const outerGoldSkirtProfile = [
    new THREE.Vector2(1.605, 0.004),
    new THREE.Vector2(1.632, 0.004),
    new THREE.Vector2(1.632, 0.028),
    new THREE.Vector2(1.595, 0.062),
    new THREE.Vector2(1.575, 0.062),
    new THREE.Vector2(1.605, 0.026),
  ];
  const outerGoldGeo = trackGeo(new THREE.LatheGeometry(outerGoldSkirtProfile, 72));
  platformGroup.add(enableShadow(new THREE.Mesh(outerGoldGeo, champagneGoldRimMat)));

  // Lower circular warm emissive LED strip (recessed along the outer step top)
  const lowerLedGeo = trackGeo(new THREE.TorusGeometry(1.485, 0.011, 14, 96));
  const lowerLedMesh = new THREE.Mesh(lowerLedGeo, lowerLedMat);
  lowerLedMesh.rotation.x = Math.PI / 2;
  lowerLedMesh.position.y = 0.077;
  platformGroup.add(lowerLedMesh);

  // Upper stepped circular deck (radius 1.24, height 0.072 -> 0.140, so world top = 0.0)
  const upperDeckProfile = [
    new THREE.Vector2(0.0, 0.07),
    new THREE.Vector2(1.255, 0.07),
    new THREE.Vector2(1.255, 0.118),
    new THREE.Vector2(1.225, 0.14),
    new THREE.Vector2(0.0, 0.14),
  ];
  const upperDeckGeo = trackGeo(new THREE.LatheGeometry(upperDeckProfile, 72));
  const upperDeckMesh = enableShadow(new THREE.Mesh(upperDeckGeo, deckTopMat));
  platformGroup.add(upperDeckMesh);

  // Upper champagne-gold bevelled edge rim
  const upperGoldProfile = [
    new THREE.Vector2(1.235, 0.074),
    new THREE.Vector2(1.264, 0.074),
    new THREE.Vector2(1.264, 0.12),
    new THREE.Vector2(1.232, 0.142),
    new THREE.Vector2(1.215, 0.142),
    new THREE.Vector2(1.235, 0.118),
  ];
  const upperGoldGeo = trackGeo(new THREE.LatheGeometry(upperGoldProfile, 72));
  platformGroup.add(enableShadow(new THREE.Mesh(upperGoldGeo, champagneGoldRimMat)));

  // Upper thin circular warm emissive LED ring
  const upperLedGeo = trackGeo(new THREE.TorusGeometry(1.195, 0.0085, 14, 96));
  const upperLedMesh = new THREE.Mesh(upperLedGeo, upperLedMat);
  upperLedMesh.rotation.x = Math.PI / 2;
  upperLedMesh.position.y = 0.141;
  platformGroup.add(upperLedMesh);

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
    lowerLedMat.emissiveIntensity = 1.9 * r;
    upperLedMat.emissiveIntensity = 1.75 * r;
  };

  return {
    group,
    setReveal,
    dispose: () => {
      if (reflector) {
        reflector.getRenderTarget()?.dispose();
        reflector.dispose();
      }
      textures.forEach((t) => t.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
