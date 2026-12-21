// Branch listings linked from https://linktr.ee/sandymenssalonrajkot
export const branches = [
  {
    name: 'Twin Star',
    address: 'Shop 15, Twin Star Circle, 150 Feet Ring Road, Nana Mava',
    lat: 22.2732682,
    lng: 70.7794944,
    phone: '9109162762',
  },
  {
    name: 'Mavdi',
    address: '01, Shivalay Complex, near Ashirvad Hospital, Mavdi Main Road',
    lat: 22.2627693,
    lng: 70.7829644,
    phone: '9129176876',
  },
  {
    name: 'Speedwell',
    address: '9–10, Tulsi Imperia, near Speedwell Party Plot, Mota Mava',
    lat: 22.2629867,
    lng: 70.7604513,
    phone: '7897816216',
  },
  {
    name: 'University Road',
    address: 'Radhe Radhe Complex, opposite Live Bakery, Golden Park',
    lat: 22.2898383,
    lng: 70.7672325,
    phone: '9109162562',
  },
] as const;

const rad = Math.PI / 180;
export function closestBranch(lat: number, lng: number) {
  const distances = branches.map((b) => {
    const a =
      Math.sin(((b.lat - lat) * rad) / 2) ** 2 +
      Math.cos(lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - lng) * rad) / 2) ** 2;
    return 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
  });
  const km = Math.min(...distances);
  return { index: distances.indexOf(km), km };
}

// North-up local projection on a 1000-unit dial.
export function project(lat: number, lng: number) {
  const x = (lng - 70.769) * 0.925 * 15600;
  const y = (lat - 22.275) * 15600;
  return { x, y, angle: Math.atan2(x, y) };
}
export const pins = branches.map((b) => project(b.lat, b.lng));
export function angleDelta(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
export function branchAt(angle: number) {
  const distances = pins.map((p) => Math.abs(angleDelta(angle, p.angle)));
  return distances.indexOf(Math.min(...distances));
}
