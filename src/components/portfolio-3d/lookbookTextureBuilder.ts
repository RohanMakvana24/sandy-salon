import * as THREE from 'three';
import { GalleryPortfolioItem } from '../../utils/galleryConfig';

/**
 * Draws bespoke architectural barbering illustrations & lookbook typography
 * onto a high-resolution offscreen canvas for zero-404, razor-sharp 3D PBR plates.
 */
function drawCutArtwork(
  ctx: CanvasRenderingContext2D,
  item: GalleryPortfolioItem,
  w: number,
  h: number
): void {
  // 1. Deep Studio Chiaroscuro Backdrop
  const bgGrad = ctx.createRadialGradient(
    w * 0.5,
    h * 0.42,
    w * 0.06,
    w * 0.5,
    h * 0.5,
    h * 0.78
  );
  bgGrad.addColorStop(0, '#222427');
  bgGrad.addColorStop(0.55, '#151618');
  bgGrad.addColorStop(1, '#0c0d0e');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Warm Ivory Key Wash & Mehndi Olive Rim Pool
  const olivePool = ctx.createRadialGradient(
    w * 0.76,
    h * 0.28,
    10,
    w * 0.76,
    h * 0.28,
    w * 0.56
  );
  olivePool.addColorStop(0, 'rgba(119, 121, 91, 0.34)');
  olivePool.addColorStop(0.6, 'rgba(119, 121, 91, 0.07)');
  olivePool.addColorStop(1, 'rgba(119, 121, 91, 0)');
  ctx.fillStyle = olivePool;
  ctx.fillRect(0, 0, w, h);

  const ivoryKey = ctx.createRadialGradient(
    w * 0.28,
    h * 0.22,
    10,
    w * 0.28,
    h * 0.22,
    w * 0.55
  );
  ivoryKey.addColorStop(0, 'rgba(232, 221, 200, 0.18)');
  ivoryKey.addColorStop(0.6, 'rgba(232, 221, 200, 0.03)');
  ivoryKey.addColorStop(1, 'rgba(232, 221, 200, 0)');
  ctx.fillStyle = ivoryKey;
  ctx.fillRect(0, 0, w, h);

  // 3. Subtle Architectural Drafting Grid
  ctx.save();
  ctx.strokeStyle = 'rgba(119, 121, 91, 0.075)';
  ctx.lineWidth = 1;
  const step = 64;
  for (let gx = step; gx < w; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = step; gy < h; gy += step) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Precision Calibration Rings & Crosshair
  const cx = w * 0.5;
  const cy = h * 0.48;
  ctx.save();
  ctx.strokeStyle = 'rgba(150, 153, 114, 0.28)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 9]);
  ctx.beginPath();
  ctx.arc(cx, cy, w * 0.34, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(232, 221, 200, 0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, w * 0.41, 0, Math.PI * 2);
  ctx.stroke();

  // Center alignment ticks
  ctx.strokeStyle = 'rgba(150, 153, 114, 0.42)';
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy);
  ctx.lineTo(cx + 26, cy);
  ctx.moveTo(cx, cy - 26);
  ctx.lineTo(cx, cy + 26);
  ctx.stroke();
  ctx.restore();

  // 5. Cut-Specific Sculptural Silhouette & Barber Geometry
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Common tailored head & bust sculptural silhouette
  ctx.fillStyle = '#0e0f11';
  ctx.strokeStyle = 'rgba(150, 153, 114, 0.52)';
  ctx.lineWidth = 2.4;

  if (item.id === 'textured-crop') {
    ctx.beginPath();
    ctx.moveTo(w * 0.29, h * 0.72);
    ctx.bezierCurveTo(w * 0.26, h * 0.56, w * 0.31, h * 0.41, w * 0.38, h * 0.34);
    ctx.bezierCurveTo(w * 0.43, h * 0.26, w * 0.54, h * 0.23, w * 0.65, h * 0.26);
    ctx.bezierCurveTo(w * 0.73, h * 0.29, w * 0.77, h * 0.38, w * 0.77, h * 0.48);
    ctx.bezierCurveTo(w * 0.76, h * 0.58, w * 0.7, h * 0.66, w * 0.68, h * 0.77);
    ctx.lineTo(w * 0.33, h * 0.77);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Forward fringe texture strokes
    ctx.strokeStyle = 'rgba(232, 221, 200, 0.72)';
    ctx.lineWidth = 3.2;
    const strokes = [
      [0.41, 0.31, 0.44, 0.38],
      [0.47, 0.285, 0.495, 0.375],
      [0.535, 0.28, 0.555, 0.37],
      [0.6, 0.295, 0.615, 0.38],
      [0.66, 0.32, 0.67, 0.39],
    ];
    strokes.forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(w * x1, h * y1);
      ctx.lineTo(w * x2, h * y2);
      ctx.stroke();
    });

    // Mid-drop fade arc
    ctx.strokeStyle = 'rgba(150, 153, 114, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 7]);
    ctx.beginPath();
    ctx.moveTo(w * 0.33, h * 0.51);
    ctx.quadraticCurveTo(w * 0.44, h * 0.46, w * 0.52, h * 0.63);
    ctx.stroke();
  } else if (item.id === 'classic-taper') {
    ctx.beginPath();
    ctx.moveTo(w * 0.31, h * 0.74);
    ctx.bezierCurveTo(w * 0.3, h * 0.56, w * 0.33, h * 0.39, w * 0.4, h * 0.31);
    ctx.bezierCurveTo(w * 0.48, h * 0.23, w * 0.62, h * 0.23, w * 0.69, h * 0.32);
    ctx.bezierCurveTo(w * 0.74, h * 0.4, w * 0.73, h * 0.56, w * 0.68, h * 0.74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Parallel taper gradation lines
    ctx.strokeStyle = 'rgba(232, 221, 200, 0.62)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const yOff = 0.44 + i * 0.036;
      ctx.beginPath();
      ctx.moveTo(w * (0.34 + i * 0.008), h * yOff);
      ctx.quadraticCurveTo(w * 0.43, h * (yOff - 0.025), w * 0.49, h * (yOff + 0.02));
      ctx.stroke();
    }
  } else if (item.id === 'modern-pompadour') {
    ctx.beginPath();
    ctx.moveTo(w * 0.3, h * 0.75);
    ctx.bezierCurveTo(w * 0.29, h * 0.55, w * 0.32, h * 0.36, w * 0.37, h * 0.28);
    ctx.bezierCurveTo(w * 0.43, h * 0.17, w * 0.65, h * 0.18, w * 0.73, h * 0.29);
    ctx.bezierCurveTo(w * 0.77, h * 0.37, w * 0.74, h * 0.55, w * 0.68, h * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Architectural high-volume sweep ribs
    ctx.strokeStyle = 'rgba(232, 221, 200, 0.75)';
    ctx.lineWidth = 2.8;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.38, h * (0.33 - i * 0.024));
      ctx.bezierCurveTo(
        w * 0.48,
        h * (0.21 - i * 0.02),
        w * 0.62,
        h * (0.22 - i * 0.015),
        w * 0.7,
        h * (0.32 + i * 0.015)
      );
      ctx.stroke();
    }
  } else if (item.id === 'precision-beard') {
    // Sculpted jaw & contoured beard silhouette
    ctx.beginPath();
    ctx.moveTo(w * 0.28, h * 0.31);
    ctx.lineTo(w * 0.72, h * 0.31);
    ctx.bezierCurveTo(w * 0.73, h * 0.5, w * 0.68, h * 0.66, w * 0.5, h * 0.75);
    ctx.bezierCurveTo(w * 0.32, h * 0.66, w * 0.27, h * 0.5, w * 0.28, h * 0.31);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Razor-defined cheek lines
    ctx.strokeStyle = 'rgba(232, 221, 200, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.3, h * 0.43);
    ctx.quadraticCurveTo(w * 0.39, h * 0.54, w * 0.5, h * 0.53);
    ctx.quadraticCurveTo(w * 0.61, h * 0.54, w * 0.7, h * 0.43);
    ctx.stroke();

    // Razor geometry caliper lines
    ctx.strokeStyle = 'rgba(150, 153, 114, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.26);
    ctx.lineTo(w * 0.5, h * 0.79);
    ctx.stroke();
  } else if (item.id === 'contemporary-styling') {
    ctx.beginPath();
    ctx.moveTo(w * 0.3, h * 0.74);
    ctx.bezierCurveTo(w * 0.27, h * 0.52, w * 0.32, h * 0.34, w * 0.43, h * 0.26);
    ctx.bezierCurveTo(w * 0.56, h * 0.22, w * 0.69, h * 0.28, w * 0.73, h * 0.42);
    ctx.bezierCurveTo(w * 0.75, h * 0.55, w * 0.71, h * 0.66, w * 0.68, h * 0.74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Organic diffused wave ribbons
    ctx.strokeStyle = 'rgba(232, 221, 200, 0.72)';
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 5; i++) {
      const yBase = 0.29 + i * 0.04;
      ctx.beginPath();
      ctx.moveTo(w * 0.35, h * yBase);
      ctx.bezierCurveTo(
        w * 0.45,
        h * (yBase - 0.04),
        w * 0.58,
        h * (yBase + 0.045),
        w * 0.69,
        h * (yBase - 0.01)
      );
      ctx.stroke();
    }
  } else {
    // Signature Transformation — golden-ratio facial geometry & bespoke cut
    ctx.beginPath();
    ctx.arc(cx, cy - h * 0.03, w * 0.23, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Golden ratio spiral arcs & elevation axis
    ctx.strokeStyle = 'rgba(232, 221, 200, 0.75)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy - h * 0.03, w * 0.16, h * 0.22, 0.28, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(150, 153, 114, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy - h * 0.03, w * 0.28, h * 0.12, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // 6. Top Atelier Masthead Plate Typography
  ctx.save();
  ctx.fillStyle = '#969972';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SANDY ATELIER · RAJKOT', 48, 62);

  ctx.fillStyle = '#E8DDC8';
  ctx.font = '700 22px "Outfit", sans-serif';
  ctx.fillText(item.categoryLabel, 48, 94);

  // Top-right look index
  ctx.fillStyle = 'rgba(232, 221, 200, 0.85)';
  ctx.font = '700 32px "Outfit", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(item.number, w - 48, 72);
  ctx.restore();

  // 7. Bottom Matte Plaque Footer
  ctx.save();
  ctx.fillStyle = 'rgba(14, 15, 17, 0.86)';
  ctx.fillRect(36, h - 142, w - 72, 106);
  ctx.strokeStyle = 'rgba(119, 121, 91, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, h - 142, w - 72, 106);

  ctx.fillStyle = '#969972';
  ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(item.craftTag, 60, h - 104);

  ctx.fillStyle = '#E8DDC8';
  ctx.font = '700 34px "Outfit", sans-serif';
  ctx.fillText(item.title.toUpperCase(), 60, h - 58);
  ctx.restore();

  // 8. Fine Outer Hairline Border
  ctx.strokeStyle = 'rgba(232, 221, 200, 0.2)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, w - 36, h - 36);
}

export function createLookbookPlateTexture(
  item: GalleryPortfolioItem,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 960;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawCutArtwork(ctx, item, canvas.width, canvas.height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

export function createPedestalShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.88)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.48)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFloorSpotlightTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 245);
    grad.addColorStop(0, 'rgba(232, 221, 200, 0.22)');
    grad.addColorStop(0.35, 'rgba(119, 121, 91, 0.14)');
    grad.addColorStop(0.75, 'rgba(20, 21, 23, 0.04)');
    grad.addColorStop(1, 'rgba(16, 17, 18, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
