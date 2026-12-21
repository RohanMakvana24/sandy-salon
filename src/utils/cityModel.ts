/**
 * Turns the street paths of Rajkot into a scale model: ribbons for the streets
 * and blocks along them. Streets are real; the blocks are an illustration.
 * One unit is about seven metres, x is east and z is south.
 */
export type Line = number[]; // x0, z0, x1, z1, …

export interface Block {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  turn: number;
}

export const CITY_RADIUS = 480;
/** Half the width of a side street, a road and a main road. */
export const STREET_HALF = [0.5, 1.3, 2.4] as const;

export function parseStreets(path: string): Line[] {
  return path
    .split('M')
    .map((part) => (part.match(/-?\d+(\.\d+)?/g) ?? []).map(Number))
    .filter((line) => line.length >= 4 && line.length % 2 === 0);
}

/** Same numbers on every visit, so the city never changes shape. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function placeBlocks(tiers: Line[][], clear: readonly { x: number; z: number }[]): Block[] {
  const half = CITY_RADIUS + 20;
  const fine = 2; // cells per unit
  const size = half * 2 * fine;
  const taken = new Uint8Array(size * size);
  const cell = (x: number, z: number) => Math.floor((z + half) * fine) * size + Math.floor((x + half) * fine);
  const inside = (x: number, z: number) => Math.hypot(x, z) < CITY_RADIUS;
  const disc = (x: number, z: number, r: number) => {
    for (let a = -r; a <= r; a += 1 / fine)
      for (let b = -r; b <= r; b += 1 / fine) if (a * a + b * b <= r * r && inside(x + a, z + b)) taken[cell(x + a, z + b)] = 1;
  };
  const walk = (line: Line, visit: (x: number, z: number, dx: number, dz: number, length: number) => void) => {
    for (let i = 0; i + 3 < line.length; i += 2) {
      const [x, z, x2, z2] = line.slice(i, i + 4);
      const length = Math.hypot(x2 - x, z2 - z);
      if (length) visit(x, z, (x2 - x) / length, (z2 - z) / length, length);
    }
  };

  tiers.forEach((lines, tier) =>
    lines.forEach((line) =>
      walk(line, (x, z, dx, dz, length) => {
        for (let s = 0; s <= length; s++) disc(x + dx * s, z + dz * s, STREET_HALF[tier] + 0.5);
      }),
    ),
  );
  clear.forEach(({ x, z }) => disc(x, z, 11));

  const random = seeded(360005);
  const blocks: Block[] = [];
  // Main roads first: they get the tall buildings.
  for (const tier of [2, 1, 0]) {
    for (const line of tiers[tier] ?? []) {
      walk(line, (x, z, dx, dz, length) => {
        for (let s = 1.5; s < length; s += 1.5) {
          for (const side of [-1, 1]) {
            let edge = STREET_HALF[tier] + 0.8;
            // Large plots where they fit, small ones in the narrow lanes.
            for (const row of [0, 0, 1, 1, 2]) {
              const width = 2 + random() * (4 + tier * 2);
              const depth = 1.8 + random() * (3 + tier * 1.5);
              const off = (edge + depth / 2) * side;
              const cx = x + dx * s - dz * off;
              const cz = z + dz * s + dx * off;
              const cells: number[] = [];
              let free = inside(cx, cz);
              for (let u = -width / 2; free && u <= width / 2 + 0.01; u += width / 10)
                for (let v = -depth / 2; free && v <= depth / 2 + 0.01; v += depth / 10) {
                  const px = cx + dx * u - dz * v;
                  const pz = cz + dz * u + dx * v;
                  if (!inside(px, pz) || taken[cell(px, pz)]) free = false;
                  else cells.push(cell(px, pz));
                }
              if (!free) continue;
              edge += depth + 0.3;
              cells.forEach((c) => (taken[c] = 1));
              blocks.push({
                x: cx,
                z: cz,
                width: width - 0.4,
                depth: depth - 0.4,
                height: 3.5 + random() ** 3 * [9, 14, 20][tier] + (row ? 0 : tier * 1.5),
                turn: Math.atan2(-dz, dx),
              });
            }
          }
        }
      });
    }
  }
  return blocks;
}

/** Everything the 3D stage needs, as plain arrays that a worker can hand over without copying. */
export interface CityShape {
  place: Float32Array<ArrayBuffer>;
  tone: Float32Array<ArrayBuffer>;
  spot: Float32Array<ArrayBuffer>;
  size: Float32Array<ArrayBuffer>;
  roads: Line[];
}

export function shapeCity(tiers: Line[][], blocks: Block[]): CityShape {
  const place: number[] = [];
  const tone: number[] = [];
  tiers.forEach((lines, tier) => {
    const y = [0.12, 0.42, 0.5][tier]; // roads lie above the shadows, lanes below
    const w = STREET_HALF[tier];
    for (const line of lines)
      for (let i = 0; i + 3 < line.length; i += 2) {
        let [x, z, x2, z2] = line.slice(i, i + 4);
        const l = Math.hypot(x2 - x, z2 - z);
        if (!l) continue;
        const [dx, dz] = [((x2 - x) / l) * w, ((z2 - z) / l) * w];
        // Overlap a little at each bend to close the joint.
        x -= dx * 0.4; z -= dz * 0.4; x2 += dx * 0.4; z2 += dz * 0.4;
        const [a, b, c, d] = [[x - dz, z + dx], [x + dz, z - dx], [x2 + dz, z2 - dx], [x2 - dz, z2 + dx]];
        for (const [px, pz] of [a, c, b, a, d, c]) {
          place.push(px, y, pz);
          tone.push(tier);
        }
      }
  });
  return {
    place: new Float32Array(place),
    tone: new Float32Array(tone),
    spot: new Float32Array(blocks.flatMap((b) => [b.x, b.z, b.turn])),
    size: new Float32Array(blocks.flatMap((b) => [b.width, b.height, b.depth])),
    roads: tiers.slice(1).flat(),
  };
}
