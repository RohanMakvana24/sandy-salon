import * as THREE from 'three';
import { FLOOR_LEVEL_Y } from './HeroPlatformAndFloor';
import {
  createAnimatedBarberPole,
  createArchedProductShelfUnit,
  createDecorativePottedPlant,
  createGroomingTrolley,
  TrackedDisposal,
} from './HeroSalonProps';
import { createDarkWoodTexture } from './HeroSalonTextures';

export interface HeroSalonEnvironmentRig {
  group: THREE.Group;
  haloMesh: THREE.Mesh;
  update: (elapsed: number, pointerX: number, pointerY: number, reducedMotion: boolean) => void;
  setReveal: (reveal: number) => void;
  dispose: () => void;
}

/**
 * Builds the complete real-time 3D architectural salon studio environment:
 * - Vertical golden halo ring behind the chair (clean clearance, zero intersection)
 * - Overhead suspended circular ceiling lamp + suspension rods + volumetric cone beam
 * - Curved architectural dark arch & instanced dark vertical fluted wooden wall panels
 * - Far-left arched product shelf unit (clear of typography)
 * - Right-wall animated olive & ivory barber pole
 * - Right 3-shelf grooming trolley with towels, tools, bottles & caster wheels
 * - Subtle decorative potted plants at environment edges
 */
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

  // ============================================================================
  // 1. GOLDEN HALO RING (Vertical TorusGeometry cleanly behind chair & client)
  // ============================================================================
  const haloMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe5ad,
      emissive: new THREE.Color(0xffca6b),
      emissiveIntensity: 2.35,
      roughness: 0.2,
      metalness: 0.15,
    })
  );
  const haloGeo = tracker.trackGeo(new THREE.TorusGeometry(1.44, 0.017, 18, 128));
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  haloMesh.position.set(0, 1.32, -0.96);
  group.add(haloMesh);

  // Subtle soft outer halo aura ring (additive faint rim behind the bright torus)
  const haloAuraGeo = tracker.trackGeo(new THREE.RingGeometry(1.36, 1.54, 96));
  const haloAuraMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffc864,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const haloAuraMesh = new THREE.Mesh(haloAuraGeo, haloAuraMat);
  haloAuraMesh.position.set(0, 1.32, -0.98);
  group.add(haloAuraMesh);

  // ============================================================================
  // 2. OVERHEAD SUSPENDED CIRCULAR CEILING LAMP & VOLUMETRIC LIGHT CONE
  // ============================================================================
  const ceilingLampGroup = new THREE.Group();
  ceilingLampGroup.position.set(0, 2.48, 0.06);
  group.add(ceilingLampGroup);

  const lampHousingMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161719,
      metalness: 0.84,
      roughness: 0.28,
    })
  );
  const lampLedMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffebc2,
      emissive: new THREE.Color(0xffd78a),
      emissiveIntensity: 2.2,
      roughness: 0.2,
    })
  );
  const goldRodMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9be8a,
      metalness: 0.9,
      roughness: 0.22,
    })
  );

  // Dark metallic outer circular casing (LatheGeometry ring band)
  const lampOuterProfile = [
    new THREE.Vector2(0.68, 0.0),
    new THREE.Vector2(0.75, 0.0),
    new THREE.Vector2(0.75, 0.115),
    new THREE.Vector2(0.67, 0.115),
    new THREE.Vector2(0.67, 0.0),
  ];
  const lampCasingGeo = tracker.trackGeo(new THREE.LatheGeometry(lampOuterProfile, 64));
  ceilingLampGroup.add(new THREE.Mesh(lampCasingGeo, lampHousingMat));

  // Warm illuminated inner diffuser ring
  const lampInnerLedGeo = tracker.trackGeo(new THREE.TorusGeometry(0.67, 0.015, 14, 72));
  const lampInnerLed = new THREE.Mesh(lampInnerLedGeo, lampLedMat);
  lampInnerLed.rotation.x = Math.PI / 2;
  lampInnerLed.position.y = 0.008;
  ceilingLampGroup.add(lampInnerLed);

  // Thin suspension rods up to the ceiling (y = 0.11 .. 2.2)
  const rodGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.006, 0.006, 2.0, 10));
  for (const ang of [0.35, Math.PI - 0.35, Math.PI + 0.35, -0.35]) {
    const rod = new THREE.Mesh(rodGeo, goldRodMat);
    rod.position.set(Math.cos(ang) * 0.70, 1.11, Math.sin(ang) * 0.70);
    ceilingLampGroup.add(rod);
  }

  // Subtle central emitter disc inside the lamp ceiling ring
  const centralSpotLensGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.03, 24));
  const centralSpotLens = new THREE.Mesh(centralSpotLensGeo, lampLedMat);
  centralSpotLens.position.y = 0.05;
  ceilingLampGroup.add(centralSpotLens);

  // Procedural Volumetric Light Cone Beam ShaderMaterial
  const beamGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.32, 1.25, 2.25, 48, 1, true));
  const beamMat = tracker.trackMat(
    new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(0xffe1a8) },
        uIntensity: { value: 0.16 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vNormalView = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          // Soft fade from lamp top (vUv.y = 1.0) downward (vUv.y = 0.0)
          float verticalFade = smoothstep(0.0, 0.55, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
          // Soft grazing-angle edge fade so cone never shows hard silhouette lines
          vec3 viewDir = normalize(vViewPos);
          float edgeSoft = pow(abs(dot(normalize(vNormalView), viewDir)), 1.6);
          float alpha = verticalFade * edgeSoft * uIntensity;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.y = -1.12;
  ceilingLampGroup.add(beamMesh);

  // ============================================================================
  // 3. BACKGROUND ARCHITECTURE: CURVED ARCH WALL & FLUTED VERTICAL WOOD SLATS
  // ============================================================================
  const woodTex = tracker.trackTex(createDarkWoodTexture(maxAnisotropy));
  const darkWallMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111214,
      roughness: 0.82,
      metalness: 0.08,
    })
  );
  const flutedWoodMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1c1a17,
      map: woodTex,
      roughness: 0.62,
      metalness: 0.14,
    })
  );
  const champagneArchAccentMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd8bd85,
      emissive: new THREE.Color(0xcfa154),
      emissiveIntensity: 0.9,
      metalness: 0.78,
      roughness: 0.24,
    })
  );

  // Studio Backdrop Wall behind everything
  const backWallGeo = tracker.trackGeo(new THREE.PlaneGeometry(14, 6.2));
  const backWallMesh = new THREE.Mesh(backWallGeo, darkWallMat);
  backWallMesh.position.set(-0.8, 2.35, -2.05);
  group.add(backWallMesh);

  // Curved Architectural Arch Niche framing the chair & halo
  const archWidth = 3.9;
  const archOuterShape = new THREE.Shape();
  archOuterShape.moveTo(-6.5, FLOOR_LEVEL_Y);
  archOuterShape.lineTo(5.5, FLOOR_LEVEL_Y);
  archOuterShape.lineTo(5.5, 5.0);
  archOuterShape.lineTo(-6.5, 5.0);
  archOuterShape.closePath();

  const archCutout = new THREE.Path();
  const archRadius = archWidth * 0.5;
  const archCenterY = 1.65;
  archCutout.moveTo(-archRadius, FLOOR_LEVEL_Y);
  archCutout.lineTo(-archRadius, archCenterY);
  archCutout.absarc(0, archCenterY, archRadius, Math.PI, 0, true);
  archCutout.lineTo(archRadius, FLOOR_LEVEL_Y);
  archCutout.lineTo(-archRadius, FLOOR_LEVEL_Y);
  archOuterShape.holes.push(archCutout);

  const archWallGeo = tracker.trackGeo(
    new THREE.ExtrudeGeometry(archOuterShape, {
      depth: 0.22,
      bevelEnabled: false,
      curveSegments: 36,
    })
  );
  const archWallMesh = new THREE.Mesh(archWallGeo, darkWallMat);
  archWallMesh.position.set(0, 0, -1.55);
  if (!isSoftwareGl) {
    archWallMesh.receiveShadow = true;
  }
  group.add(archWallMesh);

  // Thin glowing champagne-gold trim tracing the architectural arch curve
  const archTrimArcGeo = tracker.trackGeo(
    new THREE.TorusGeometry(archRadius, 0.012, 12, 64, Math.PI)
  );
  const archTrimArc = new THREE.Mesh(archTrimArcGeo, champagneArchAccentMat);
  archTrimArc.position.set(0, archCenterY, -1.33);
  group.add(archTrimArc);

  const archTrimPillarGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.011, 0.011, archCenterY - FLOOR_LEVEL_Y, 10));
  for (const sx of [-1, 1]) {
    const pillar = new THREE.Mesh(archTrimPillarGeo, champagneArchAccentMat);
    pillar.position.set(sx * archRadius, (archCenterY + FLOOR_LEVEL_Y) * 0.5, -1.33);
    group.add(pillar);
  }

  // Instanced Dark Vertical Fluted Wooden Slats flanking Left & Right of the Arch
  const slatPositionsX: number[] = [];
  for (let x = -4.8; x <= -2.06; x += 0.115) slatPositionsX.push(x);
  for (let x = 2.06; x <= 3.65; x += 0.115) slatPositionsX.push(x);

  const slatGeo = tracker.trackGeo(new THREE.BoxGeometry(0.055, 4.4, 0.08));
  const slatsInstanced = new THREE.InstancedMesh(slatGeo, flutedWoodMat, slatPositionsX.length);
  const dummy = new THREE.Object3D();
  slatPositionsX.forEach((sx, i) => {
    dummy.position.set(sx, 2.05, -1.34);
    dummy.updateMatrix();
    slatsInstanced.setMatrixAt(i, dummy.matrix);
  });
  slatsInstanced.instanceMatrix.needsUpdate = true;
  if (!isSoftwareGl) {
    slatsInstanced.receiveShadow = true;
  }
  group.add(slatsInstanced);

  // ============================================================================
  // 4. RIGHT-WALL ANIMATED BARBER POLE
  // ============================================================================
  const barberPole = createAnimatedBarberPole(tracker, maxAnisotropy, isSoftwareGl);
  barberPole.group.position.set(2.04, 1.64, -1.04);
  barberPole.group.rotation.y = -0.22;
  group.add(barberPole.group);

  // ============================================================================
  // 5. RIGHT-SIDE 3-SHELF GROOMING TROLLEY
  // ============================================================================
  const trolley = createGroomingTrolley(tracker, isSoftwareGl);
  trolley.position.set(1.74, FLOOR_LEVEL_Y, -0.38);
  trolley.rotation.y = -0.26;
  group.add(trolley);

  // ============================================================================
  // 6. FAR-LEFT ARCHED PRODUCT SHELF UNIT (Desktop, clear of typography area)
  // ============================================================================
  const shelfUnit = createArchedProductShelfUnit(tracker, maxAnisotropy, isSoftwareGl);
  shelfUnit.group.position.set(-3.75, FLOOR_LEVEL_Y, -0.92);
  shelfUnit.group.rotation.y = 0.24;
  if (isMobile) {
    shelfUnit.group.visible = false;
  }
  group.add(shelfUnit.group);

  // ============================================================================
  // 7. DECORATIVE 3D POTTED PLANTS AT ENVIRONMENT EDGES
  // ============================================================================
  const leftEdgePlant = createDecorativePottedPlant(tracker, isSoftwareGl, {
    potRadius: 0.13,
    potHeight: 0.30,
    leafCount: isMobile ? 10 : 16,
    leafScale: 1.02,
  });
  leftEdgePlant.position.set(-1.76, FLOOR_LEVEL_Y, -1.16);
  group.add(leftEdgePlant);

  const rightEdgePlant = createDecorativePottedPlant(tracker, isSoftwareGl, {
    potRadius: 0.11,
    potHeight: 0.24,
    leafCount: isMobile ? 8 : 13,
    leafScale: 0.85,
  });
  rightEdgePlant.position.set(2.42, FLOOR_LEVEL_Y, -1.14);
  if (isMobile) {
    rightEdgePlant.visible = false;
  }
  group.add(rightEdgePlant);

  const setReveal = (reveal: number) => {
    const r = Math.max(0.05, Math.min(1, reveal));
    haloMat.emissiveIntensity = 2.35 * r;
    haloAuraMat.opacity = 0.14 * r;
    lampLedMat.emissiveIntensity = 2.2 * r;
    champagneArchAccentMat.emissiveIntensity = 0.9 * r;
    beamMat.uniforms.uIntensity.value = 0.16 * r;
    barberPole.setReveal(r);
    shelfUnit.setReveal(r);
  };

  const update = (
    elapsed: number,
    pointerX: number,
    pointerY: number,
    reducedMotion: boolean
  ) => {
    if (reducedMotion) return;

    // Continuous slow rotation of internal barber pole spiral
    barberPole.update(elapsed);

    // Subtle organic breathing of volumetric ceiling light & halo shimmer
    const pulse = Math.sin(elapsed * 1.35) * 0.015;
    beamMat.uniforms.uIntensity.value = 0.16 + pulse;

    // Subtle depth-layered halo reaction to mouse parallax
    haloMesh.position.x = pointerX * -0.05;
    haloMesh.position.y = 1.32 + pointerY * 0.03;
    haloAuraMesh.position.x = haloMesh.position.x;
    haloAuraMesh.position.y = haloMesh.position.y;
  };

  return {
    group,
    haloMesh,
    update,
    setReveal,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
