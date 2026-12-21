import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const haircuts = ['Quiff', 'Crew cut', 'Curls'] as const;
export type Haircut = typeof haircuts[number];

// Coordinates are relative to the GLB head bone, in metres.
export function createHair(style: Haircut) {
  const parts: THREE.BufferGeometry[] = [];
  const scalp = new THREE.SphereGeometry(1, 48, 24);
  const pos = scalp.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const azimuth = Math.atan2(x, z);
    const front = Math.cos(azimuth);
    const temples = THREE.MathUtils.smoothstep(front, 0.14, 0.72);
    const edge = 1.78 - 0.69 * temples + 0.98 * Math.max(0, -front)
      + 0.09 * Math.sin(azimuth * 5) * temples;
    const angle = Math.acos(y) * edge / Math.PI;
    const radius = Math.sin(angle);
    pos.setXYZ(i, Math.sin(azimuth) * radius * 0.081, 0.109 + Math.cos(angle) * 0.098,
      0.016 + Math.cos(azimuth) * radius * 0.104);
  }
  scalp.computeVertexNormals();
  parts.push(scalp);

  if (style === 'Curls') {
    for (let i = 0; i < 90; i++) {
      const a = i * 2.4;
      const r = Math.sqrt(i / 90);
      const size = 0.018 + 0.006 * Math.sin(i * 1.7);
      parts.push(new THREE.SphereGeometry(size, 10, 8).translate(
        0.078 * r * Math.cos(a), 0.202 - 0.061 * r * r, 0.025 + 0.096 * r * Math.sin(a)
      ));
    }
  } else {
    const high = style === 'Quiff';
    for (let i = 0; i < 30; i++) {
      const u = (i - 14.5) / 15;
      const crown = Math.sqrt(1 - u * u);
      const x = u * 0.071;
      const lift = high ? 0.033 * (1 - u * 0.65) : 0.004;
      const path = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, 0.134, 0.094 * crown),
        new THREE.Vector3(x, 0.14 + 0.021 * crown, (high ? 0.113 : 0.098) * crown),
        new THREE.Vector3(x - lift * 0.58, 0.14 + (0.06 + lift) * crown, 0.076 * crown),
        new THREE.Vector3(x + lift * 0.36, 0.134 + (0.067 + lift * 0.45) * crown, 0.014),
        new THREE.Vector3(x * 0.87, 0.131 + 0.03 * crown, -0.058 * crown),
      ]);
      parts.push(new THREE.TubeGeometry(path, 20, 0.008 + 0.0018 * Math.sin(i * 1.45), 8));
    }
  }
  const geometry = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0x130c09, roughness: 0.76 }));
}
