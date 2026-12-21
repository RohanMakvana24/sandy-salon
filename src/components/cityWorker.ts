import { parseStreets, placeBlocks, shapeCity } from '../utils/cityModel';

// Laying out the city takes a moment, so it happens away from the page.
self.onmessage = ({ data }: MessageEvent<{ paths: string[]; sites: { x: number; z: number }[] }>) => {
  const tiers = data.paths.map(parseStreets);
  const city = shapeCity(tiers, placeBlocks(tiers, data.sites));
  self.postMessage(city, { transfer: [city.place.buffer, city.tone.buffer, city.spot.buffer, city.size.buffer] });
};
