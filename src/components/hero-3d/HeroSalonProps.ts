import * as THREE from 'three';
import { createBarberPoleTextures, createDarkWoodTexture } from './HeroSalonTextures';

export interface TrackedDisposal {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
}

/**
 * Helper to create a curved tropical leaf blade geometry (curved arch + slight V-fold).
 */
export function createCurvedLeafGeometry(
  length = 0.28,
  width = 0.11,
  droop = 0.08
): THREE.BufferGeometry {
  const segsY = 6;
  const segsX = 2;
  const geo = new THREE.PlaneGeometry(width, length, segsX, segsY);
  geo.translate(0, length * 0.5, 0);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Float32 translation can leave the stem slightly below zero.
    const t = THREE.MathUtils.clamp(y / length, 0, 1);

    // Taper width smoothly at stem and sharp tip
    const taper = Math.sin(Math.pow(t, 0.72) * Math.PI);
    pos.setX(i, x * taper);

    // Gentle arch outward + slight V-crease along midrib
    const archZ = Math.pow(t, 1.55) * droop * 1.9 + Math.abs(x) * 0.14;
    const bendY = y - Math.pow(t, 2.2) * droop * 0.75;
    pos.setY(i, bendY);
    pos.setZ(i, archZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a procedural 3D potted salon plant in a brushed champagne-gold cylindrical pot.
 */
export function createDecorativePottedPlant(
  tracker: TrackedDisposal,
  isSoftwareGl: boolean,
  options: { potRadius?: number; potHeight?: number; leafCount?: number; leafScale?: number } = {}
): THREE.Group {
  const potRadius = options.potRadius ?? 0.135;
  const potHeight = options.potHeight ?? 0.28;
  const leafCount = options.leafCount ?? 15;
  const leafScale = options.leafScale ?? 1.0;

  const plantGroup = new THREE.Group();

  const goldPotMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc9af7c,
      metalness: 0.85,
      roughness: 0.26,
    })
  );
  const soilMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1714,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const leafDarkMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2f4325,
      roughness: 0.44,
      metalness: 0.06,
      side: THREE.DoubleSide,
    })
  );
  const leafMidMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x455c31,
      roughness: 0.4,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })
  );

  const potGeo = tracker.trackGeo(
    new THREE.CylinderGeometry(potRadius, potRadius * 0.86, potHeight, 28)
  );
  const potMesh = new THREE.Mesh(potGeo, goldPotMat);
  potMesh.position.y = potHeight * 0.5;
  if (!isSoftwareGl) {
    potMesh.castShadow = true;
    potMesh.receiveShadow = true;
  }
  plantGroup.add(potMesh);

  // Thin rim lip
  const rimGeo = tracker.trackGeo(
    new THREE.TorusGeometry(potRadius * 0.98, 0.008, 10, 28)
  );
  const rimMesh = new THREE.Mesh(rimGeo, goldPotMat);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.y = potHeight;
  plantGroup.add(rimMesh);

  // Soil disc
  const soilGeo = tracker.trackGeo(
    new THREE.CylinderGeometry(potRadius * 0.92, potRadius * 0.92, 0.02, 20)
  );
  const soilMesh = new THREE.Mesh(soilGeo, soilMat);
  soilMesh.position.y = potHeight - 0.015;
  plantGroup.add(soilMesh);

  // Clustered curved leaves
  const leafGeo = tracker.trackGeo(
    createCurvedLeafGeometry(0.28 * leafScale, 0.115 * leafScale, 0.095 * leafScale)
  );
  const stemMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2b3b20, roughness: 0.65 })
  );
  const stemGeo = tracker.trackGeo(
    new THREE.CylinderGeometry(0.004, 0.006, 0.11 * leafScale, 6)
  );

  for (let i = 0; i < leafCount; i++) {
    const tier = i < Math.floor(leafCount * 0.45) ? 0 : 1;
    const angle = (i * 2.39996) % (Math.PI * 2); // Golden angle phyllotaxis
    const tilt = tier === 0 ? 0.25 + (i % 3) * 0.1 : 0.62 + (i % 4) * 0.11;

    const leafWrap = new THREE.Group();
    leafWrap.position.set(
      Math.cos(angle) * potRadius * (tier === 0 ? 0.25 : 0.45),
      potHeight - 0.01,
      Math.sin(angle) * potRadius * (tier === 0 ? 0.25 : 0.45)
    );
    leafWrap.rotation.y = angle;

    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.y = 0.045 * leafScale;
    stem.rotation.x = tilt * 0.45;
    leafWrap.add(stem);

    const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? leafDarkMat : leafMidMat);
    leaf.position.y = 0.06 * leafScale;
    leaf.rotation.x = tilt;
    const s = 0.82 + (i % 3) * 0.12;
    leaf.scale.setScalar(s);
    if (!isSoftwareGl) {
      leaf.castShadow = true;
    }
    leafWrap.add(leaf);
    plantGroup.add(leafWrap);
  }

  return plantGroup;
}

/**
 * Builds a luxury dark amber-glass apothecary pump bottle or cap bottle via LatheGeometry.
 */
function createBottleMesh(
  tracker: TrackedDisposal,
  amberGlassMat: THREE.Material,
  goldCapMat: THREE.Material,
  labelMat: THREE.Material,
  scale = 1.0,
  hasPump = false
): THREE.Group {
  const g = new THREE.Group();
  const profile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.034, 0.01),
    new THREE.Vector2(0.034, 0.105),
    new THREE.Vector2(0.029, 0.128),
    new THREE.Vector2(0.013, 0.142),
    new THREE.Vector2(0.013, 0.16),
    new THREE.Vector2(0.0, 0.16),
  ];
  const bodyGeo = tracker.trackGeo(new THREE.LatheGeometry(profile, 20));
  g.add(new THREE.Mesh(bodyGeo, amberGlassMat));

  const labelGeo = tracker.trackGeo(
    new THREE.CylinderGeometry(0.0346, 0.0346, 0.068, 20, 1, true)
  );
  const label = new THREE.Mesh(labelGeo, labelMat);
  label.position.y = 0.062;
  g.add(label);

  const capGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.024, 16));
  const cap = new THREE.Mesh(capGeo, goldCapMat);
  cap.position.y = 0.165;
  g.add(cap);

  if (hasPump) {
    const neckGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.024, 10));
    const neck = new THREE.Mesh(neckGeo, goldCapMat);
    neck.position.y = 0.186;
    g.add(neck);

    const spoutGeo = tracker.trackGeo(new THREE.BoxGeometry(0.032, 0.008, 0.01));
    const spout = new THREE.Mesh(spoutGeo, goldCapMat);
    spout.position.set(0.012, 0.198, 0);
    g.add(spout);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Builds the traditional luxury Barber Pole on the right wall with gold finials,
 * transparent outer glass cylinder, and continuously rotating olive & ivory spiral cylinder.
 */
export function createAnimatedBarberPole(
  tracker: TrackedDisposal,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): {
  group: THREE.Group;
  update: (elapsed: number) => void;
  setReveal: (reveal: number) => void;
} {
  const group = new THREE.Group();

  const goldMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9bc83,
      metalness: 0.92,
      roughness: 0.18,
    })
  );
  const darkBracketMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1c1e,
      metalness: 0.8,
      roughness: 0.3,
    })
  );

  // Wall mount bracket arms behind pole
  for (const yPos of [0.22, -0.22]) {
    const armGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 12));
    const arm = new THREE.Mesh(armGeo, darkBracketMat);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(0, yPos, -0.14);
    group.add(arm);

    const mountPlateGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.018, 16));
    const plate = new THREE.Mesh(mountPlateGeo, goldMat);
    plate.rotation.x = Math.PI / 2;
    plate.position.set(0, yPos, -0.24);
    group.add(plate);
  }

  // Turned gold top & bottom finials
  const topCapProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.118, 0.025),
    new THREE.Vector2(0.10, 0.055),
    new THREE.Vector2(0.082, 0.085),
    new THREE.Vector2(0.038, 0.12),
    new THREE.Vector2(0.028, 0.145),
    new THREE.Vector2(0.016, 0.175),
    new THREE.Vector2(0.0, 0.182),
  ];
  const finialGeo = tracker.trackGeo(new THREE.LatheGeometry(topCapProfile, 32));

  const topCap = new THREE.Mesh(finialGeo, goldMat);
  topCap.position.y = 0.285;
  group.add(topCap);

  const bottomCap = new THREE.Mesh(finialGeo, goldMat);
  bottomCap.rotation.x = Math.PI;
  bottomCap.position.y = -0.285;
  group.add(bottomCap);

  // Internal rotating red, navy and ivory spiral cylinder
  const poleTex = createBarberPoleTextures(maxAnisotropy);
  tracker.trackTex(poleTex.map);
  tracker.trackTex(poleTex.emissiveMap);

  const innerCylinderGeo = tracker.trackGeo(
    new THREE.CylinderGeometry(0.074, 0.074, 0.56, 36, 1, false)
  );
  const innerMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      map: poleTex.map,
      emissive: new THREE.Color(0xffe1a6),
      emissiveMap: poleTex.emissiveMap,
      emissiveIntensity: 0.95,
      roughness: 0.35,
      metalness: 0.05,
    })
  );
  const innerCylinder = new THREE.Mesh(innerCylinderGeo, innerMat);
  group.add(innerCylinder);

  // Outer transparent glass protective sleeve
  const glassGeo = tracker.trackGeo(
    new THREE.CylinderGeometry(0.095, 0.095, 0.57, 32, 1, true)
  );
  const glassMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.24,
      roughness: 0.08,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      depthWrite: false,
    })
  );
  const glassSleeve = new THREE.Mesh(glassGeo, glassMat);
  if (!isSoftwareGl) {
    glassSleeve.castShadow = true;
  }
  group.add(glassSleeve);

  return {
    group,
    update: (elapsed: number) => {
      innerCylinder.rotation.y = elapsed * 0.72;
    },
    setReveal: (reveal: number) => {
      innerMat.emissiveIntensity = 0.95 * Math.max(0.15, Math.min(1, reveal));
    },
  };
}

/**
 * Builds the 3-shelf Grooming Trolley beside the barber chair with metallic frame,
 * 4 caster wheels, bottles, jars, brush/comb, folded towels, and hanging ivory towel.
 */
export function createGroomingTrolley(
  tracker: TrackedDisposal,
  isSoftwareGl: boolean
): THREE.Group {
  const trolley = new THREE.Group();

  const chromeFrameMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9cbb4,
      metalness: 0.9,
      roughness: 0.2,
    })
  );
  const darkShelfMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x17181b,
      metalness: 0.5,
      roughness: 0.36,
    })
  );
  const ivoryTowelMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6dcc8,
      roughness: 0.85,
      metalness: 0.02,
    })
  );
  const oliveStripeMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6f7254,
      roughness: 0.82,
    })
  );
  const amberBottleMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x2a1c12,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 0.85,
    })
  );
  const labelIvoryMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd8cbb3,
      roughness: 0.55,
    })
  );
  const woodHandleMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6d472b,
      roughness: 0.5,
    })
  );

  const w = 0.44;
  const d = 0.32;
  const height = 0.78;
  const hw = w * 0.5;
  const hd = d * 0.5;

  const enableShadow = (m: THREE.Mesh) => {
    if (!isSoftwareGl) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
    return m;
  };

  // 4 Vertical Corner Posts + 4 Swivel Caster Wheels (grounded at y = 0)
  const postGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.011, 0.011, height - 0.05, 12));
  const wheelGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.016, 16));
  const wheelForkGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.008, 0.012, 0.032, 10));

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = sx * hw;
      const pz = sz * hd;

      const post = enableShadow(new THREE.Mesh(postGeo, chromeFrameMat));
      post.position.set(px, 0.05 + (height - 0.05) * 0.5, pz);
      trolley.add(post);

      const fork = new THREE.Mesh(wheelForkGeo, chromeFrameMat);
      fork.position.set(px, 0.038, pz);
      trolley.add(fork);

      const wheel = enableShadow(new THREE.Mesh(wheelGeo, darkShelfMat));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(px, 0.024, pz);
      trolley.add(wheel);
    }
  }

  // Side towel bar + push handle bars on left & right top
  const railGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.009, 0.009, d, 12));
  for (const sx of [-1, 1]) {
    const topRail = new THREE.Mesh(railGeo, chromeFrameMat);
    topRail.rotation.x = Math.PI / 2;
    topRail.position.set(sx * hw, height, 0);
    trolley.add(topRail);
  }
  const backTopRailGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.009, 0.009, w, 12));
  const backTopRail = new THREE.Mesh(backTopRailGeo, chromeFrameMat);
  backTopRail.rotation.z = Math.PI / 2;
  backTopRail.position.set(0, height, -hd);
  trolley.add(backTopRail);

  // 3 Shelves (y = 0.14, 0.42, 0.70)
  const shelfHeights = [0.14, 0.42, 0.70];
  const shelfGeo = tracker.trackGeo(new THREE.BoxGeometry(w, 0.02, d));
  const trimFrontBackGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.006, 0.006, w + 0.01, 10));
  const trimSideGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.006, 0.006, d + 0.01, 10));

  for (const sy of shelfHeights) {
    const shelf = enableShadow(new THREE.Mesh(shelfGeo, darkShelfMat));
    shelf.position.set(0, sy, 0);
    trolley.add(shelf);

    for (const sz of [-1, 1]) {
      const bar = new THREE.Mesh(trimFrontBackGeo, chromeFrameMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, sy + 0.028, sz * hd);
      trolley.add(bar);
    }
    for (const sx of [-1, 1]) {
      const sBar = new THREE.Mesh(trimSideGeo, chromeFrameMat);
      sBar.rotation.x = Math.PI / 2;
      sBar.position.set(sx * hw, sy + 0.028, 0);
      trolley.add(sBar);
    }
  }

  // Top Shelf Grooming Items (y = 0.71)
  const pumpBottle = createBottleMesh(
    tracker,
    amberBottleMat,
    chromeFrameMat,
    labelIvoryMat,
    1.15,
    true
  );
  pumpBottle.position.set(-0.08, 0.71, -0.02);
  trolley.add(pumpBottle);

  const smallBottle = createBottleMesh(
    tracker,
    amberBottleMat,
    chromeFrameMat,
    labelIvoryMat,
    0.85,
    false
  );
  smallBottle.position.set(-0.15, 0.71, 0.06);
  trolley.add(smallBottle);

  // Two matte pomade jars
  const jarGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.036, 18));
  const jarLidGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.033, 0.033, 0.01, 18));
  for (let j = 0; j < 2; j++) {
    const jar = new THREE.Mesh(jarGeo, amberBottleMat);
    jar.position.set(-0.01 + j * 0.075, 0.728, 0.075);
    trolley.add(jar);
    const lid = new THREE.Mesh(jarLidGeo, chromeFrameMat);
    lid.position.set(-0.01 + j * 0.075, 0.75, 0.075);
    trolley.add(lid);
  }

  // Barber tool cup + angled wooden brush & comb
  const cupGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.036, 0.032, 0.11, 18));
  const cup = enableShadow(new THREE.Mesh(cupGeo, darkShelfMat));
  cup.position.set(0.11, 0.765, -0.03);
  trolley.add(cup);

  const brushGeo = tracker.trackGeo(new THREE.BoxGeometry(0.024, 0.17, 0.014));
  const brush = new THREE.Mesh(brushGeo, woodHandleMat);
  brush.position.set(0.105, 0.835, -0.025);
  brush.rotation.z = -0.22;
  trolley.add(brush);

  const combGeo = tracker.trackGeo(new THREE.BoxGeometry(0.016, 0.15, 0.004));
  const comb = new THREE.Mesh(combGeo, chromeFrameMat);
  comb.position.set(0.125, 0.825, -0.04);
  comb.rotation.z = 0.18;
  trolley.add(comb);

  // Middle & Bottom Folded Ivory Towels
  const towelGeo = tracker.trackGeo(new THREE.BoxGeometry(0.21, 0.036, 0.18));
  for (let t = 0; t < 2; t++) {
    const towel = enableShadow(new THREE.Mesh(towelGeo, ivoryTowelMat));
    towel.position.set(0.03, 0.448 + t * 0.038, 0.01);
    trolley.add(towel);
  }
  const midBottle = createBottleMesh(
    tracker,
    amberBottleMat,
    chromeFrameMat,
    labelIvoryMat,
    0.9,
    false
  );
  midBottle.position.set(-0.13, 0.43, -0.02);
  trolley.add(midBottle);

  for (let t = 0; t < 3; t++) {
    const towel = enableShadow(new THREE.Mesh(towelGeo, ivoryTowelMat));
    towel.position.set(0.0, 0.168 + t * 0.038, 0.0);
    trolley.add(towel);
  }

  // Draped Hanging Towel over the right-side bar (x = +hw)
  const hangDropGeo = tracker.trackGeo(new THREE.BoxGeometry(0.022, 0.31, 0.21));
  const hangTopGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.21, 14));
  const hangTop = new THREE.Mesh(hangTopGeo, ivoryTowelMat);
  hangTop.rotation.x = Math.PI / 2;
  hangTop.position.set(hw, height + 0.004, 0.01);
  trolley.add(hangTop);

  const hangOuter = enableShadow(new THREE.Mesh(hangDropGeo, ivoryTowelMat));
  hangOuter.position.set(hw + 0.016, height - 0.155, 0.01);
  trolley.add(hangOuter);

  const hangStripeGeo = tracker.trackGeo(new THREE.BoxGeometry(0.024, 0.016, 0.212));
  const hangStripe = new THREE.Mesh(hangStripeGeo, oliveStripeMat);
  hangStripe.position.set(hw + 0.016, height - 0.275, 0.01);
  trolley.add(hangStripe);

  return trolley;
}

/**
 * Builds the Far-Left Arched Salon Product Shelf Unit with warm integrated LED strips,
 * dark lower wood cabinets, 3D shampoo/oil bottles, grooming jars, and lush trailing plant.
 */
export function createArchedProductShelfUnit(
  tracker: TrackedDisposal,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): {
  group: THREE.Group;
  setReveal: (reveal: number) => void;
} {
  const unit = new THREE.Group();
  const woodTex = createDarkWoodTexture(maxAnisotropy);
  tracker.trackTex(woodTex);

  const darkWoodMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1918,
      map: woodTex,
      roughness: 0.62,
      metalness: 0.12,
    })
  );
  const recessBackMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x131314,
      roughness: 0.72,
      metalness: 0.1,
    })
  );
  const champagneGoldMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4b67d,
      metalness: 0.88,
      roughness: 0.24,
    })
  );
  const shelfLedMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe4ad,
      emissive: new THREE.Color(0xffc766),
      emissiveIntensity: 1.65,
      roughness: 0.25,
    })
  );
  const amberGlassMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x26180f,
      roughness: 0.15,
      metalness: 0.08,
      clearcoat: 0.85,
    })
  );
  const labelMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9cdb6,
      roughness: 0.55,
    })
  );

  const unitW = 0.96;
  const cabinetH = 0.68;
  const archTopY = 2.08;
  const archRadius = unitW * 0.44;
  const depth = 0.36;

  // Lower Cabinet Body (y = 0 .. cabinetH)
  const cabGeo = tracker.trackGeo(new THREE.BoxGeometry(unitW, cabinetH, depth));
  const cabMesh = new THREE.Mesh(cabGeo, darkWoodMat);
  cabMesh.position.set(0, cabinetH * 0.5, 0);
  if (!isSoftwareGl) {
    cabMesh.castShadow = true;
    cabMesh.receiveShadow = true;
  }
  unit.add(cabMesh);

  // Twin Cabinet Doors Trim + Champagne Gold Handles
  const trimBarGeo = tracker.trackGeo(new THREE.BoxGeometry(unitW + 0.02, 0.018, depth + 0.02));
  const cabTopTrim = new THREE.Mesh(trimBarGeo, champagneGoldMat);
  cabTopTrim.position.set(0, cabinetH + 0.009, 0);
  unit.add(cabTopTrim);

  const handleGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 10));
  for (const sx of [-0.04, 0.04]) {
    const hMesh = new THREE.Mesh(handleGeo, champagneGoldMat);
    hMesh.position.set(sx, cabinetH - 0.12, depth * 0.5 + 0.012);
    unit.add(hMesh);
  }

  // Arched Upper Shelf Surround Frame (ExtrudeGeometry with arched inner cutout)
  const outerShape = new THREE.Shape();
  const hw = unitW * 0.5;
  const archCenterY = archTopY - archRadius;
  outerShape.moveTo(-hw, cabinetH);
  outerShape.lineTo(hw, cabinetH);
  outerShape.lineTo(hw, archCenterY);
  outerShape.absarc(0, archCenterY, hw, 0, Math.PI, false);
  outerShape.lineTo(-hw, cabinetH);

  const innerHole = new THREE.Path();
  const iw = archRadius;
  innerHole.moveTo(-iw, cabinetH + 0.04);
  innerHole.lineTo(-iw, archCenterY);
  innerHole.absarc(0, archCenterY, iw, Math.PI, 0, true);
  innerHole.lineTo(iw, cabinetH + 0.04);
  innerHole.lineTo(-iw, cabinetH + 0.04);
  outerShape.holes.push(innerHole);

  const archFrameGeo = tracker.trackGeo(
    new THREE.ExtrudeGeometry(outerShape, {
      depth: depth * 0.92,
      bevelEnabled: true,
      bevelSize: 0.01,
      bevelThickness: 0.01,
      curveSegments: 24,
    })
  );
  archFrameGeo.translate(0, 0, -depth * 0.46);
  unit.add(new THREE.Mesh(archFrameGeo, darkWoodMat));

  // Recessed Backboard inside the Arch
  const backGeo = tracker.trackGeo(new THREE.BoxGeometry(unitW * 0.94, archTopY - cabinetH, 0.04));
  const backMesh = new THREE.Mesh(backGeo, recessBackMat);
  backMesh.position.set(0, (archTopY + cabinetH) * 0.5, -depth * 0.42);
  unit.add(backMesh);

  // Warm Integrated Arch LED Rim along inner arch perimeter
  const ledArchGeo = tracker.trackGeo(
    new THREE.TorusGeometry(iw - 0.008, 0.009, 10, 48, Math.PI)
  );
  const ledArch = new THREE.Mesh(ledArchGeo, shelfLedMat);
  ledArch.position.set(0, archCenterY, -depth * 0.34);
  unit.add(ledArch);

  // 3 Interior Display Shelves + Under-Shelf LED Strips + 3D Salon Bottles
  const shelfYs = [cabinetH + 0.36, cabinetH + 0.74, cabinetH + 1.12];
  const shelfBoardGeo = tracker.trackGeo(new THREE.BoxGeometry(iw * 1.96, 0.024, depth * 0.8));
  const ledStripGeo = tracker.trackGeo(new THREE.BoxGeometry(iw * 1.88, 0.009, 0.012));

  shelfYs.forEach((sy, idx) => {
    const board = new THREE.Mesh(shelfBoardGeo, darkWoodMat);
    board.position.set(0, sy, -0.02);
    unit.add(board);

    const ledStrip = new THREE.Mesh(ledStripGeo, shelfLedMat);
    ledStrip.position.set(0, sy - 0.016, -depth * 0.34);
    unit.add(ledStrip);

    // Populate each shelf with 4–5 staggered 3D shampoo/oil bottles & styling jars
    const bottleOffsets = [-0.26, -0.13, 0.01, 0.14, 0.27];
    bottleOffsets.forEach((bx, bIdx) => {
      if (idx === 2 && (bIdx === 0 || bIdx === 4)) return; // Arch narrows at top shelf
      const scale = 0.85 + ((idx + bIdx) % 3) * 0.14;
      const bottle = createBottleMesh(
        tracker,
        amberGlassMat,
        champagneGoldMat,
        labelMat,
        scale,
        (idx + bIdx) % 2 === 0
      );
      bottle.position.set(bx, sy + 0.012, ((bIdx % 2) - 0.5) * 0.05);
      unit.add(bottle);
    });
  });

  // Also add bottles directly on top of the lower cabinet shelf (y = cabinetH + 0.02)
  for (const bx of [-0.25, -0.11, 0.05, 0.21]) {
    const b = createBottleMesh(tracker, amberGlassMat, champagneGoldMat, labelMat, 1.08, bx < 0);
    b.position.set(bx, cabinetH + 0.018, 0.01);
    unit.add(b);
  }

  // Trailing Lush Plant perched atop the arched shelf unit
  const topPlant = createDecorativePottedPlant(tracker, isSoftwareGl, {
    potRadius: 0.12,
    potHeight: 0.16,
    leafCount: 14,
    leafScale: 0.92,
  });
  topPlant.position.set(0.06, archTopY + 0.03, 0.02);
  unit.add(topPlant);

  // Trailing vine clusters hanging gracefully down the right lip of the arch
  const vineLeafGeo = tracker.trackGeo(createCurvedLeafGeometry(0.14, 0.068, 0.05));
  const vineLeafMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b5328,
      roughness: 0.42,
      side: THREE.DoubleSide,
    })
  );
  for (let v = 0; v < 9; v++) {
    const l = new THREE.Mesh(vineLeafGeo, vineLeafMat);
    l.position.set(
      0.31 + Math.sin(v * 1.4) * 0.09,
      archTopY - 0.04 - v * 0.09,
      0.16 + (v % 2) * 0.04
    );
    l.rotation.set(0.55 + (v % 3) * 0.2, 0.4 - v * 0.12, 0.25);
    unit.add(l);
  }

  return {
    group: unit,
    setReveal: (reveal: number) => {
      shelfLedMat.emissiveIntensity = 1.65 * Math.max(0.15, Math.min(1, reveal));
    },
  };
}
