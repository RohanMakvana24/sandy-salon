/**
 * Scroll-driven 3D Barber Chair Review Choreography Math
 * Pure deterministic math driving normalized scroll progress [0..1] across 6 cinematic stages:
 *
 * Stage 01 (0.00 - 0.15): Cinematic Reveal
 * Stage 02 (0.15 - 0.30): Chair Rotation & Three-Quarter Perspective
 * Stage 03 (0.30 - 0.50): Floating Review Orbit
 * Stage 04 (0.50 - 0.75): Customer Stories Sequential Spotlight
 * Stage 05 (0.75 - 0.90): Cinematic Zoom Out
 * Stage 06 (0.90 - 1.00): Final CTA
 */

export type ReviewStageId =
  | 'reveal'
  | 'rotation'
  | 'orbit'
  | 'stories'
  | 'zoomOut'
  | 'finalCta';

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export interface ChairPose {
  rotationY: number;
  reclineAngle: number;
}

export interface LightingLevels {
  spotlightIntensity: number;
  rimIntensity: number;
  fillIntensity: number;
  floorReflectionOpacity: number;
  environmentIntensity: number;
}

export interface OrbitCardTransform {
  worldX: number;
  worldY: number;
  worldZ: number;
  /** Optional normalized screen offset override during Stage 04 / mobile */
  screenBiasX: number;
  screenBiasY: number;
  scale: number;
  rotateYDeg: number;
  rotateXDeg: number;
  opacity: number;
  brightness: number;
  isHighlighted: boolean;
  zIndex: number;
}

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function remap(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number
): number {
  const t = smoothstep(inMin, inMax, value);
  return lerp(outMin, outMax, t);
}

export function getActiveStage(progress: number): {
  id: ReviewStageId;
  index: number;
  label: string;
} {
  const p = clamp01(progress);
  if (p < 0.15) return { id: 'reveal', index: 1, label: '01 · Reveal' };
  if (p < 0.3) return { id: 'rotation', index: 2, label: '02 · Craftsmanship' };
  if (p < 0.5) return { id: 'orbit', index: 3, label: '03 · Client Orbit' };
  if (p < 0.75) return { id: 'stories', index: 4, label: '04 · Client Stories' };
  if (p < 0.9) return { id: 'zoomOut', index: 5, label: '05 · Studio Frame' };
  return { id: 'finalCta', index: 6, label: '06 · Reserve' };
}

/**
 * Computes active story index [0..count-1] and intra-story progress during Stage 04 (0.50 - 0.75).
 */
export function getActiveStoryState(
  progress: number,
  count: number
): { activeIndex: number; localT: number; inStoriesStage: boolean } {
  if (count <= 0) {
    return { activeIndex: 0, localT: 0, inStoriesStage: false };
  }
  const p = clamp01(progress);
  const inStoriesStage = p >= 0.48 && p <= 0.77;
  const stageT = clamp01((p - 0.5) / 0.25);
  const scaled = stageT * count;
  const activeIndex = Math.min(count - 1, Math.floor(scaled));
  const localT = clamp01(scaled - activeIndex);
  return { activeIndex, localT, inStoriesStage };
}

/**
 * Computes smooth camera position, lookAt target, and FOV across all 6 stages.
 * Guarantees zero clipping through the chair (minimum distance >= 3.2m from origin).
 */
export function computeStageCameraPose(
  progress: number,
  isMobile: boolean
): CameraPose {
  const p = clamp01(progress);
  const mobileZoomPull = isMobile ? 1.15 : 0;

  // Stage 01 (0.00 -> 0.15): Approach from dark wide silhouette to hero frontal-angle
  let x = lerp(0, 0.12, smoothstep(0.0, 0.15, p));
  let y = lerp(1.92, 1.48, smoothstep(0.0, 0.15, p));
  let z = lerp(6.2 + mobileZoomPull, 4.65 + mobileZoomPull, smoothstep(0.0, 0.15, p));
  let targetX = 0;
  let targetY = lerp(1.08, 0.94, smoothstep(0.0, 0.15, p));
  let targetZ = 0;
  let fov = isMobile ? 42 : 35;

  // Stage 02 (0.15 -> 0.30): Glide to dramatic 3/4 perspective
  const s2 = smoothstep(0.15, 0.3, p);
  x = lerp(x, isMobile ? -0.95 : -1.75, s2);
  y = lerp(y, 1.4, s2);
  z = lerp(z, 4.2 + mobileZoomPull * 0.9, s2);

  // Stage 03 (0.30 -> 0.50): Slight pullback to frame elliptical orbit
  const s3 = smoothstep(0.3, 0.5, p);
  x = lerp(x, isMobile ? 0.0 : -0.45, s3);
  y = lerp(y, 1.62, s3);
  z = lerp(z, 5.15 + mobileZoomPull * 1.1, s3);
  targetY = lerp(targetY, 1.02, s3);

  // Stage 04 (0.50 -> 0.75): Frame chair cleanly to the left on desktop so active review sits beside it without occlusion
  const s4In = smoothstep(0.49, 0.54, p);
  const s4Out = smoothstep(0.73, 0.78, p);
  const s4Weight = s4In * (1 - s4Out);

  if (s4Weight > 0) {
    const storyCamX = isMobile ? 0.0 : -0.82;
    const storyCamY = isMobile ? 1.52 : 1.38;
    const storyCamZ = isMobile ? 5.25 : 4.35;
    const storyTargetX = isMobile ? 0.0 : 0.62; // shifts chair cleanly left of center
    const storyTargetY = isMobile ? 0.78 : 0.95;

    x = lerp(x, storyCamX, s4Weight);
    y = lerp(y, storyCamY, s4Weight);
    z = lerp(z, storyCamZ, s4Weight);
    targetX = lerp(targetX, storyTargetX, s4Weight);
    targetY = lerp(targetY, storyTargetY, s4Weight);
  }

  // Stage 05 (0.75 -> 0.90): Cinematic zoom out to balanced composition
  const s5 = smoothstep(0.75, 0.9, p);
  x = lerp(x, 0, s5);
  y = lerp(y, 1.65, s5);
  z = lerp(z, 5.85 + mobileZoomPull * 1.2, s5);
  targetX = lerp(targetX, 0, s5);
  targetY = lerp(targetY, 1.02, s5);

  // Stage 06 (0.90 -> 1.00): Settle chair slightly lower as dark architectural backdrop for final CTA
  const s6 = smoothstep(0.9, 1.0, p);
  y = lerp(y, 1.48, s6);
  z = lerp(z, 6.2 + mobileZoomPull * 1.25, s6);
  targetY = lerp(targetY, 1.22, s6);
  fov = lerp(fov, isMobile ? 44 : 36, s6);

  return {
    position: [x, y, z],
    target: [targetX, targetY, targetZ],
    fov,
  };
}

/**
 * Computes chair rotation and gentle recline across scroll stages.
 * Never spins uncontrollably; slows cleanly in Stage 05/06.
 */
export function computeStageChairPose(progress: number): ChairPose {
  const p = clamp01(progress);

  // Stage 01: subtle poised angle
  let rotY = lerp(-0.32, -0.18, smoothstep(0.0, 0.15, p));
  // Stage 02: showcase rotation revealing leather bolsters, armrests, chrome base
  rotY = lerp(rotY, 0.72, smoothstep(0.15, 0.3, p));
  // Stage 03: slow continuous turntable during orbit
  rotY = lerp(rotY, 1.28, smoothstep(0.3, 0.5, p));
  // Stage 04: hold at commanding three-quarter profile facing toward right/camera
  rotY = lerp(rotY, 0.42, smoothstep(0.5, 0.75, p));
  // Stage 05-06: decelerate & settle cleanly forward-three-quarter
  rotY = lerp(rotY, 0.24, smoothstep(0.75, 0.96, p));

  // Subtle lounge recline accent in Stage 02-04
  const reclineAngle =
    0.16 +
    0.08 * smoothstep(0.15, 0.35, p) * (1 - smoothstep(0.75, 0.92, p));

  return {
    rotationY: rotY,
    reclineAngle,
  };
}

/**
 * Computes atmospheric studio lighting intensities for Stage 01 reveal -> Stage 06 mood.
 */
export function computeStageLighting(progress: number): LightingLevels {
  const p = clamp01(progress);
  const reveal = smoothstep(0.0, 0.15, p);
  const ctaDim = smoothstep(0.88, 1.0, p);

  return {
    spotlightIntensity: lerp(4, 38, reveal) * lerp(1, 0.62, ctaDim),
    rimIntensity: lerp(6, 28, reveal) * lerp(1, 0.85, ctaDim),
    fillIntensity: lerp(0.12, 1.35, reveal) * lerp(1, 0.65, ctaDim),
    floorReflectionOpacity: lerp(0.05, 0.92, smoothstep(0.03, 0.16, p)) * lerp(1, 0.55, ctaDim),
    environmentIntensity: lerp(0.18, 0.65, reveal) * lerp(1, 0.55, ctaDim),
  };
}

/**
 * Computes the 3D position, scale, perspective tilt, and opacity of a single floating review card.
 * Enforces minimum radial clearance (> 1.45m) so no card ever intersects the barber chair.
 */
export function computeReviewCardTransform(
  index: number,
  total: number,
  progress: number,
  isMobile: boolean
): OrbitCardTransform {
  const p = clamp01(progress);
  const safeTotal = Math.max(1, total);

  // Orbit angle advances smoothly through Stage 02->05
  const orbitAdvance =
    smoothstep(0.18, 0.5, p) * Math.PI * 0.95 +
    smoothstep(0.5, 0.9, p) * Math.PI * 0.65;

  const baseAngle = (index / safeTotal) * Math.PI * 2 - Math.PI * 0.35;
  const angle = baseAngle + orbitAdvance;

  // Elliptical orbit well clear of chair (chair radius ~ 0.72m)
  const radiusX = isMobile ? 1.65 : 2.58;
  const radiusZ = isMobile ? 1.45 : 2.02;
  const verticalWave = Math.sin(angle * 1.5 + index * 1.2) * (isMobile ? 0.18 : 0.32);

  let worldX = Math.cos(angle) * radiusX;
  let worldZ = Math.sin(angle) * radiusZ;
  let worldY = (isMobile ? 1.18 : 1.12) + verticalWave;

  // Normalized depth cue: +1 = closest to camera, -1 = behind chair
  const depthNorm = Math.sin(angle); // [-1, 1]

  // Stage 02 (0.15 -> 0.30): Introduce only first card from behind the chair (0.20 -> 0.30),
  // then Stage 03 (0.30 -> 0.50): stagger in remaining cards
  let presence = 0;
  if (index === 0) {
    presence = smoothstep(0.18, 0.29, p);
  } else {
    const staggerStart = 0.29 + ((index - 1) / Math.max(1, safeTotal - 1)) * 0.1;
    presence = smoothstep(staggerStart, staggerStart + 0.08, p);
  }

  // Stage 05 -> 06 fade & widen out so Final CTA stays clean
  const finalFade = 1 - smoothstep(0.89, 0.97, p) * 0.78;
  if (p > 0.75) {
    // Stage 05 balanced formation
    const s5 = smoothstep(0.75, 0.88, p);
    const balancedAngle = (index / safeTotal) * Math.PI * 2 + Math.PI * 0.15;
    const balX = Math.cos(balancedAngle) * (isMobile ? 1.85 : 2.75);
    const balZ = Math.sin(balancedAngle) * (isMobile ? 1.3 : 1.85);
    const balY = 1.15 + ((index % 2 === 0 ? 1 : -1) * 0.24);
    worldX = lerp(worldX, balX, s5);
    worldZ = lerp(worldZ, balZ, s5);
    worldY = lerp(worldY, balY, s5);
  }

  // Base orbit appearance
  let scale = lerp(0.7, 0.96, (depthNorm + 1) * 0.5) * lerp(0.82, 1, presence);
  let opacity = lerp(0.32, 0.94, (depthNorm + 1) * 0.5) * presence * finalFade;
  let brightness = lerp(0.58, 1.0, (depthNorm + 1) * 0.5);
  let rotateYDeg = clampRange(-worldX * 9.5, -26, 26);
  let rotateXDeg = clampRange((worldY - 1.15) * 8, -10, 10);
  let zIndex = Math.round(15 + depthNorm * 10);
  let screenBiasX = 0;
  let screenBiasY = 0;
  let isHighlighted = false;

  // Stage 04 (0.50 -> 0.75): Customer Stories Sequential Spotlight
  const storiesWeight =
    smoothstep(0.49, 0.53, p) * (1 - smoothstep(0.73, 0.77, p));

  if (storiesWeight > 0.001) {
    const stageT = clamp01((p - 0.5) / 0.25);
    const slotSize = 1 / safeTotal;
    const slotCenter = (index + 0.5) * slotSize;
    const distFromCenter = Math.abs(stageT - slotCenter);
    // Active window with smooth transition plateau
    const activeFocus =
      1 - smoothstep(slotSize * 0.34, slotSize * 0.58, distFromCenter);

    if (activeFocus > 0.01) {
      isHighlighted = activeFocus > 0.45;
      // Bring active card cleanly to foreground beside the chair
      const focalWorldX = isMobile ? 0.0 : 1.08;
      const focalWorldY = isMobile ? 0.85 : 1.05;
      const focalWorldZ = isMobile ? 2.25 : 2.15;

      const w = storiesWeight * activeFocus;
      worldX = lerp(worldX, focalWorldX, w);
      worldY = lerp(worldY, focalWorldY, w);
      worldZ = lerp(worldZ, focalWorldZ, w);

      scale = lerp(scale, isMobile ? 0.98 : 1.05, w);
      rotateYDeg = lerp(rotateYDeg, isMobile ? 0 : -4, w);
      rotateXDeg = lerp(rotateXDeg, 0, w);
      opacity = lerp(opacity, 1.0, w);
      brightness = lerp(brightness, 1.08, w);
      screenBiasX = lerp(0, isMobile ? 0 : 0.06, w);
      screenBiasY = lerp(0, isMobile ? 0.14 : 0.0, w);
      zIndex = Math.round(lerp(zIndex, 42, w));
    } else {
      // Dim non-active cards cleanly into background
      opacity = lerp(opacity, isMobile ? 0.0 : 0.16, storiesWeight);
      scale = lerp(scale, 0.68, storiesWeight);
      brightness = lerp(brightness, 0.48, storiesWeight);
      zIndex = Math.round(lerp(zIndex, 6, storiesWeight));
    }
  } else if (isMobile && p >= 0.18 && p < 0.5) {
    // Mobile: keep only closest 2 cards visible during orbit to prevent clutter
    const mobileKeep = depthNorm > -0.1 || index === 0 ? 1 : 0.18;
    opacity *= mobileKeep;
  }

  // Universal radial clearance guarantee: cards never intersect the barber chair
  const radialDist = Math.hypot(worldX, worldZ);
  const minClearance = isMobile ? 1.45 : 1.72;
  if (radialDist < minClearance) {
    if (radialDist > 0.001) {
      const push = minClearance / radialDist;
      worldX *= push;
      worldZ *= push;
    } else {
      worldX = minClearance;
      worldZ = minClearance * 0.5;
    }
  }

  return {
    worldX,
    worldY,
    worldZ,
    screenBiasX,
    screenBiasY,
    scale,
    rotateYDeg,
    rotateXDeg,
    opacity: clamp01(opacity),
    brightness,
    isHighlighted,
    zIndex,
  };
}

function clampRange(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}
