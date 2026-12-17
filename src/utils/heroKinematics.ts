export interface ChairStudioPose {
  chairRotY: number;
  chairRotX: number;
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
export const MAX_POINTER_ROT_X = 0.11; // ~6.3 deg max pitch from pointer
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

export function computeTargetChairPose(params: {
  pointerX: number;
  pointerY: number;
  scrollProgress: number;
  isMobile?: boolean;
  preset?: ChairViewPreset;
}): ChairStudioPose {
  const px = clampNormalized(params.pointerX);
  const py = clampNormalized(params.pointerY);
  const scroll = clampScrollProgress(params.scrollProgress);
  const isMobile = Boolean(params.isMobile);
  const mobileFactor = isMobile ? 0.45 : 1;
  const preset = params.preset ?? 'signature';

  let presetRotYOffset = 0;
  let presetRecline = 0.18;
  let presetCamZOffset = 0;

  if (preset === 'recline') {
    presetRotYOffset = -0.26;
    presetRecline = 0.52;
    presetCamZOffset = -0.24;
  } else if (preset === 'profile') {
    presetRotYOffset = -0.74;
    presetRecline = 0.22;
    presetCamZOffset = -0.14;
  }

  // Chair rotates gently toward cursor + gradual scroll rotation
  const chairRotY =
    BASE_CHAIR_ROT_Y +
    presetRotYOffset +
    px * MAX_POINTER_ROT_Y * mobileFactor +
    scroll * 0.55;

  const chairRotX = py * MAX_POINTER_ROT_X * mobileFactor + scroll * 0.05;

  // Full-bleed desktop framing places chair/platform cleanly on right (~66% X)
  // while keeping far-left shelf & dark vignette behind the typography column.
  // Mobile centers the entire studio chair & platform cleanly.
  const baseCamX = isMobile ? 0 : -1.06;
  const baseLookX = isMobile ? 0 : -1.04;
  const baseCamY = isMobile ? 1.38 : 1.44;
  const baseLookY = isMobile ? 1.06 : 1.16;
  const baseCamZ = isMobile ? 5.85 : 5.38;

  const cameraX = baseCamX + px * 0.26 * mobileFactor;
  const cameraY = baseCamY - py * 0.11 * mobileFactor + scroll * 0.14;
  const cameraZ = baseCamZ + presetCamZOffset - scroll * 0.52;

  const lookTargetX = baseLookX + px * 0.08 * mobileFactor;
  const lookTargetY = baseLookY - py * 0.04 * mobileFactor;
  const lookTargetZ = -0.18;

  // Overhead spotlight reacts subtly to cursor parallax & scroll
  const spotlightX = 0.35 + px * 0.55 - scroll * 0.45;
  const spotlightY = 3.15 - py * 0.22;

  return {
    chairRotY,
    chairRotX,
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
