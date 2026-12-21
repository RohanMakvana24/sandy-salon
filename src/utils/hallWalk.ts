/**
 * The gallery hall as pure maths: scroll progress in, camera pose out.
 * The hall is a ring; looks hang on its outer wall, STEP radians apart, and the
 * visitor walks towards smaller angles with the looks on the right-hand side.
 */
export const HALL = {
  outer: 18,
  inner: 10,
  height: 6,
  step: Math.PI / 6,
  photo: { width: 2.4, height: 3.2, y: 2.55 },
} as const;

/** Lengths of each part of the walk; from one look to the next is 1. */
const ENTER = 1.1;
const LEAVE = 0.16;

/** Pace beside a look, against an average of 1. Never zero, or the walk would stop and start. */
const LINGER = 0.15;
const PACE_IN = 0.5;

/**
 * How far the view swings back along the hall between looks. A full turn spins the
 * room; narrow screens turn a little more, so the next look comes into view sooner.
 */
const TURN = 0.62;
const PORTRAIT_TURN = 0.7;

const WALK = { radius: 14.1, yaw: 0.2, y: 1.95 };

export interface HallPose {
  /** Position on the ring. */
  angle: number;
  radius: number;
  /** 0 looks along the hall, PI/2 faces the outer wall. */
  yaw: number;
  y: number;
  fov: number;
  /** 0 while walking, 1 when standing square in front of a look. */
  focus: number;
  /** The look the visitor is closest to. */
  index: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const total = (count: number) => ENTER + count - 1 + LEAVE;

export const isPortrait = (aspect: number) => aspect < 0.9;

/** Angle of a look on the wall. */
export const stationAngle = (index: number) => -index * HALL.step;

/** Scroll progress at which the visitor stands in front of a look. */
export function stationProgress(index: number, count: number): number {
  return (ENTER + index) / total(count);
}

/** Distance at which the whole photo fits the frame with room for the navbar and caption. */
export function viewingDistance(aspect: number, fov: number): number {
  const span = 2 * Math.tan((fov * Math.PI) / 360);
  const [tall, wide] = isPortrait(aspect) ? [0.56, 0.74] : [0.66, 0.46];
  return Math.max(HALL.photo.height / (span * tall), HALL.photo.width / (span * aspect * wide));
}

export function hallPose(progress: number, count: number, aspect: number): HallPose {
  const at = clamp01(progress) * total(count);
  let position: number; // in looks: 1.5 is halfway between the second and third
  let focus: number;

  if (at < ENTER) {
    // Hermite curve that arrives at the first look already at lingering pace.
    const t = at / ENTER;
    const u = 1 - t;
    position = -1.15 * (1 + 2 * t) * u * u + PACE_IN * ENTER * t * u * u - LINGER * ENTER * t * t * u;
    focus = smooth((t - 0.2) / 0.8);
  } else {
    const walked = at - ENTER;
    position = walked - ((1 - LINGER) * Math.sin(2 * Math.PI * walked)) / (2 * Math.PI);
    const away = walked > count - 1 ? 0 : Math.abs(walked - Math.round(walked));
    focus = 1 - smooth((away - 0.08) / 0.42) * (isPortrait(aspect) ? PORTRAIT_TURN : TURN);
  }

  const fov = isPortrait(aspect) ? 60 : 50;
  const facing = Math.min(HALL.outer - HALL.inner - 0.6, viewingDistance(aspect, fov));
  return {
    angle: -position * HALL.step,
    radius: mix(WALK.radius, HALL.outer - facing, focus),
    yaw: mix(WALK.yaw, Math.PI / 2, focus),
    y: mix(WALK.y, HALL.photo.y, focus),
    fov,
    focus,
    index: Math.min(count - 1, Math.max(0, Math.round(position))),
  };
}
