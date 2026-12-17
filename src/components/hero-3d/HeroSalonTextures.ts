import * as THREE from 'three';

function createSeededRandom(seedInit: number): () => number {
  let seed = seedInit >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/**
 * Generates procedural dark luxury marble albedo + roughness CanvasTextures
 * with subtle warm champagne-gold and ivory mineral veins (zero external images).
 */
export function createLuxuryMarbleTextures(maxAnisotropy: number): {
  albedoMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const size = 1024;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  const rand = createSeededRandom(9173);

  if (aCtx && rCtx) {
    // Deep obsidian-charcoal base
    aCtx.fillStyle = '#0c0d0f';
    aCtx.fillRect(0, 0, size, size);

    // Polished dark stone roughness base (darker = glossier)
    rCtx.fillStyle = '#383838';
    rCtx.fillRect(0, 0, size, size);

    // Soft smoky mineral strata clouds
    for (let i = 0; i < 42; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const rad = 90 + rand() * 220;
      const grad = aCtx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      const tone = 16 + Math.floor(rand() * 14);
      grad.addColorStop(0, `rgba(${tone + 2}, ${tone + 2}, ${tone + 4}, 0.22)`);
      grad.addColorStop(1, 'rgba(12, 13, 15, 0)');
      aCtx.fillStyle = grad;
      aCtx.fillRect(0, 0, size, size);

      const rGrad = rCtx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      const rTone = 42 + Math.floor(rand() * 34);
      rGrad.addColorStop(0, `rgba(${rTone}, ${rTone}, ${rTone}, 0.26)`);
      rGrad.addColorStop(1, 'rgba(56, 56, 56, 0)');
      rCtx.fillStyle = rGrad;
      rCtx.fillRect(0, 0, size, size);
    }

    // Helper to draw organic fractured marble veins seamlessly (wrap around edges)
    const drawVeinChain = (
      startX: number,
      startY: number,
      angleInit: number,
      steps: number,
      stepLen: number,
      color: string,
      width: number,
      roughColor: string
    ) => {
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          let x = startX + ox;
          let y = startY + oy;
          let angle = angleInit;

          aCtx.save();
          aCtx.strokeStyle = color;
          aCtx.lineWidth = width;
          aCtx.lineCap = 'round';
          aCtx.lineJoin = 'round';
          aCtx.beginPath();
          aCtx.moveTo(x, y);

          rCtx.save();
          rCtx.strokeStyle = roughColor;
          rCtx.lineWidth = width * 1.6;
          rCtx.lineCap = 'round';
          rCtx.beginPath();
          rCtx.moveTo(x, y);

          // Deterministic local PRNG copy per chain pass would match; use smooth harmonic wobble
          for (let s = 0; s < steps; s++) {
            angle += Math.sin(s * 0.65 + startX * 0.03) * 0.34 + Math.cos(s * 1.13 + startY * 0.02) * 0.22;
            x += Math.cos(angle) * stepLen;
            y += Math.sin(angle) * stepLen;
            aCtx.lineTo(x, y);
            rCtx.lineTo(x, y);
          }

          aCtx.stroke();
          aCtx.restore();
          rCtx.stroke();
          rCtx.restore();
        }
      }
    };

    // Subtle ivory-grey primary mineral fractures
    for (let v = 0; v < 22; v++) {
      const sx = rand() * size;
      const sy = rand() * size;
      const ang = rand() * Math.PI * 2;
      drawVeinChain(
        sx,
        sy,
        ang,
        36,
        14 + rand() * 8,
        `rgba(165, 152, 130, ${(0.05 + rand() * 0.08).toFixed(3)})`,
        1.1 + rand() * 1.6,
        'rgba(82, 82, 82, 0.35)'
      );
    }

    // Warm champagne-gold hairline veins matching reference image
    for (let g = 0; g < 16; g++) {
      const sx = rand() * size;
      const sy = rand() * size;
      const ang = -0.35 + (rand() - 0.5) * 1.4;
      drawVeinChain(
        sx,
        sy,
        ang,
        40,
        12 + rand() * 10,
        `rgba(222, 184, 114, ${(0.10 + rand() * 0.14).toFixed(3)})`,
        0.75 + rand() * 1.15,
        'rgba(32, 32, 32, 0.4)'
      );
    }
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.repeat.set(3.2, 3.2);
  albedoMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3.2, 3.2);
  roughnessMap.anisotropy = maxAnisotropy;

  return {
    albedoMap,
    roughnessMap,
    dispose: () => {
      albedoMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates procedural diagonal olive-green (#77795B) & warm ivory (#E8DDC8)
 * spiral barber pole texture + matching emissive mask.
 */
export function createBarberPoleTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const w = 512;
  const h = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const aCtx = albedoCanvas.getContext('2d');

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = w;
  emissiveCanvas.height = h;
  const eCtx = emissiveCanvas.getContext('2d');

  if (aCtx && eCtx) {
    // Ivory base
    aCtx.fillStyle = '#eadec9';
    aCtx.fillRect(0, 0, w, h);

    eCtx.fillStyle = '#ffebc6';
    eCtx.fillRect(0, 0, w, h);

    // Seamless diagonal olive stripes (wraps identically along X and Y)
    const numStripes = 2;
    const stripePitch = w / numStripes;

    for (let rep = -3; rep <= 5; rep++) {
      const startX = rep * stripePitch;

      // Olive stripe
      aCtx.fillStyle = '#686b4c';
      aCtx.beginPath();
      aCtx.moveTo(startX, 0);
      aCtx.lineTo(startX + stripePitch * 0.44, 0);
      aCtx.lineTo(startX + w + stripePitch * 0.44, h);
      aCtx.lineTo(startX + w, h);
      aCtx.closePath();
      aCtx.fill();

      // Thin warm-gold border lines along stripe edges
      aCtx.strokeStyle = '#c8aa74';
      aCtx.lineWidth = 4;
      aCtx.beginPath();
      aCtx.moveTo(startX, 0);
      aCtx.lineTo(startX + w, h);
      aCtx.moveTo(startX + stripePitch * 0.44, 0);
      aCtx.lineTo(startX + w + stripePitch * 0.44, h);
      aCtx.stroke();

      // Dim olive stripe on emissive map so ivory bands glow warmest
      eCtx.fillStyle = '#4e5038';
      eCtx.beginPath();
      eCtx.moveTo(startX, 0);
      eCtx.lineTo(startX + stripePitch * 0.44, 0);
      eCtx.lineTo(startX + w + stripePitch * 0.44, h);
      eCtx.lineTo(startX + w, h);
      eCtx.closePath();
      eCtx.fill();
    }
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 2.2);
  map.anisotropy = maxAnisotropy;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.repeat.set(1, 2.2);
  emissiveMap.anisotropy = maxAnisotropy;

  return {
    map,
    emissiveMap,
    dispose: () => {
      map.dispose();
      emissiveMap.dispose();
    },
  };
}

/**
 * Generates dark architectural walnut/ebony wood grain texture for background slats & shelf cabinets.
 */
export function createDarkWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = createSeededRandom(5519);

  if (ctx) {
    ctx.fillStyle = '#181716';
    ctx.fillRect(0, 0, size, size);

    for (let x = 0; x < size; x += 2) {
      const shade = 20 + Math.floor(rand() * 14);
      ctx.fillStyle = `rgb(${shade + 2}, ${shade + 1}, ${shade})`;
      ctx.fillRect(x, 0, 2, size);
    }

    for (let g = 0; g < 60; g++) {
      const gx = rand() * size;
      ctx.strokeStyle = `rgba(38, 34, 28, ${(0.12 + rand() * 0.22).toFixed(2)})`;
      ctx.lineWidth = 1 + rand() * 1.5;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.bezierCurveTo(
        gx + (rand() - 0.5) * 8,
        size * 0.33,
        gx + (rand() - 0.5) * 8,
        size * 0.66,
        gx,
        size
      );
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
