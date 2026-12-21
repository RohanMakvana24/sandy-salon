export interface ChairStudioPose {
  chairRotY: number;
  cameraX: number;
  cameraY: number;
  cameraZ: number;
  lookTargetX: number;
  lookTargetY: number;
  lookTargetZ: number;
  spotlightX: number;
  spotlightY: number;
  reclineAngle: number;
}

export type ChairViewPreset = 'signature' | 'recline' | 'profile';

export const HERO_COPY = {
  eyebrow: "SANDY MEN'S SALON — RAJKOT",
  headlineLine1: 'THE ART OF',
  headlineLine2: 'PRECISION.',
  description:
    'More than a haircut. A statement of confidence, craftsmanship, and timeless style.',
  primaryCta: 'BOOK YOUR EXPERIENCE',
  secondaryCta: 'EXPLORE SERVICES',
} as const;

export const MAX_POINTER_ROT_Y = 0.34; // ~19.5 deg max yaw from pointer
export const BASE_CHAIR_ROT_Y = -0.34; // Angled ¾ luxury studio presentation facing toward headline

export function clampNormalized(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(-1, Math.min(1, value));
}

export function clampScrollProgress(progress: number): number {
  if (!Number.isFinite(progress)) return 0;
  return Math.max(0, Math.min(1, progress));
}

export function dampValue(
  current: number,
  target: number,
  lambda: number,
  dt: number
): number {
  if (!Number.isFinite(dt) || dt <= 0) return current;
  const factor = 1 - Math.exp(-Math.max(0, lambda) * Math.min(dt, 0.1));
  return current + (target - current) * factor;
}

// Exact critically damped spring step. Preserve velocity when the target changes.
export function createMotionFollower(initial: number, rate = 11, maxSpeed = Infinity) {
  // Limit spring extension so a fast swipe cannot build excessive velocity.
  const limit = (2 * maxSpeed) / rate;
  let value = initial;
  let velocity = 0;
  return (target: number, dt: number) => {
    if (!Number.isFinite(dt) || dt <= 0) return value;
    const offset = Math.max(-limit, Math.min(limit, value - target));
    const slope = velocity + rate * offset;
    const decay = Math.exp(-rate * dt);
    value += (offset + slope * dt) * decay - offset;
    velocity = (velocity - rate * slope * dt) * decay;
    return value;
  };
}

// Keep turns unwrapped so crossing 360 degrees never reverses the spring.
export function dragToYaw(dx: number, width: number): number {
  const turnWidth = Math.min(640, Math.max(240, width * 0.8));
  return (dx / turnWidth) * 2 * Math.PI;
}

export function computeTargetChairPose(params: {
  pointerX: number;
  pointerY: number;
  scrollProgress: number;
  isMobile?: boolean;
  preset?: ChairViewPreset;
  swivel?: number;
}): ChairStudioPose {
  const px = clampNormalized(params.pointerX);
  const py = clampNormalized(params.pointerY);
  const scroll = clampScrollProgress(params.scrollProgress);
  const isMobile = Boolean(params.isMobile);
  const mobileFactor = isMobile ? 0.45 : 1;
  const preset = params.preset ?? 'signature';

  let presetRotYOffset = 0;
  let presetRecline = 0.18;

  if (preset === 'recline') {
    presetRotYOffset = -0.26;
    presetRecline = 0.52;
  } else if (preset === 'profile') {
    presetRotYOffset = -0.74;
    presetRecline = 0.22;
  }

  // Chair rotates gently toward cursor + gradual scroll rotation
  const chairRotY =
    BASE_CHAIR_ROT_Y +
    (params.swivel ?? 0) +
    presetRotYOffset +
    px * MAX_POINTER_ROT_Y * mobileFactor +
    scroll * 0.55;


  // Keep the room fixed, with the chair centered on mobile and right of the desktop copy.
  const cameraX = isMobile ? 0 : -1.13;
  const cameraY = isMobile ? 1.38 : 1.44;
  const cameraZ = isMobile ? 5.85 : 5.72;
  const lookTargetX = isMobile ? 0 : -1.11;
  const lookTargetY = isMobile ? 1.06 : 1.16;
  const lookTargetZ = -0.18;

  // Overhead spotlight reacts subtly to cursor parallax & scroll
  const spotlightX = 0.35 + px * 0.55 - scroll * 0.45;
  const spotlightY = 3.15 - py * 0.22;

  return {
    chairRotY,
    cameraX,
    cameraY,
    cameraZ,
    lookTargetX,
    lookTargetY,
    lookTargetZ,
    spotlightX,
    spotlightY,
    reclineAngle: presetRecline + scroll * 0.14,
  };
}
