import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { TrackedDisposal } from './HeroSalonProps';

const turn = 2 * Math.PI;

// Indian Standard Time is UTC+05:30, independent of the visitor's time zone.
export function clockAngles(now: number, reducedMotion = false) {
  const seconds = (now / 1000 + 5.5 * 3600) % 43200;
  const time = reducedMotion ? Math.floor(seconds / 60) * 60 : seconds;
  return {
    hour: -turn * time / 43200,
    minute: -turn * (time % 3600) / 3600,
    second: -turn * (time % 60) / 60,
  };
}

function paintDial() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(256, 256);
  const face = ctx.createRadialGradient(-80, -120, 0, 0, 0, 256);
  face.addColorStop(0, '#39332c');
  face.addColorStop(0.78, '#171512');
  face.addColorStop(1, '#050504');
  ctx.fillStyle = face;
  ctx.fillRect(-256, -256, 512, 512);
  ctx.fillStyle = '#f6cf89';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 70px Georgia, serif';
  for (let i = 0; i < 60; i++) {
    const angle = i * turn / 60;
    if (i % 15 === 0) {
      ctx.fillText(String(i / 5 || 12), 191 * Math.sin(angle), -191 * Math.cos(angle) + 4);
    } else {
      ctx.save();
      ctx.rotate(angle);
      if (i % 5 === 0) ctx.fillRect(-5, -226, 10, 36);
      else ctx.fillRect(-1, -229, 2, 9);
      ctx.restore();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function shearsGeometry() {
  const pieces: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const blade = new THREE.Shape();
    blade.moveTo(-0.011, -0.24);
    blade.lineTo(-0.034, 0.04);
    blade.lineTo(0, 0.49);
    blade.quadraticCurveTo(0.042, 0.2, 0.031, 0);
    blade.lineTo(0.011, -0.24);
    blade.closePath();
    const half = [
      new THREE.ExtrudeGeometry(blade, {
        depth: 0.012, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2,
      }),
      new THREE.TorusGeometry(0.085, 0.014, 10, 40).translate(0, -0.32, 0).toNonIndexed(),
    ];
    if (side === 1) {
      // Finger rest on the right handle.
      half.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, -0.4, 0), new THREE.Vector3(0, -0.49, 0),
        new THREE.Vector3(0.048, -0.51, 0)
      ), 10, 0.009, 8).toNonIndexed());
    } else {
      // Comb teeth along the outside of the right blade.
      for (let i = 0; i < 19; i++) {
        half.push(new THREE.BoxGeometry(0.13, 0.008, 0.012)
          .translate(0.063, 0.115 + i * 0.019, 0.005).toNonIndexed());
      }
    }
    for (const part of half) pieces.push(part.rotateZ(side * 0.65).translate(0, 0, side * 0.013));
  }
  const merged = mergeGeometries(pieces);
  pieces.forEach(part => part.dispose());
  return merged;
}

export function createWallDecor(tracker: TrackedDisposal) {
  const clock = new THREE.Group();
  const emblem = new THREE.Group();
  const brass = tracker.trackMat(new THREE.MeshStandardMaterial({
    color: 0xe8b869, metalness: 0.8, roughness: 0.26, emissive: 0x59340e,
  }));
  function mesh(geometry: THREE.BufferGeometry, material: THREE.Material = brass, z = 0) {
    const object = new THREE.Mesh(tracker.trackGeo(geometry), material);
    object.position.z = z;
    return object;
  }

  const gold = tracker.trackMat(brass.clone());
  gold.emissive.setHex(0xb07329);
  emblem.add(mesh(shearsGeometry(), gold), mesh(new THREE.SphereGeometry(0.032, 16, 12), brass, 0.033));
  const dial = tracker.trackMat(new THREE.MeshBasicMaterial({
    map: tracker.trackTex(paintDial()), toneMapped: false,
  }));
  clock.add(
    mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.07, 64).rotateX(Math.PI / 2), brass, -0.04),
    mesh(new THREE.CircleGeometry(0.397, 64), dial),
    mesh(new THREE.TorusGeometry(0.409, 0.023, 12, 64)),
    mesh(new THREE.TorusGeometry(0.38, 0.005, 8, 64), brass, 0.008),
    mesh(new THREE.SphereGeometry(0.032, 16, 12), brass, 0.045),
  );
  const ivory = tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0xffda93 }));
  const red = tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0xe5482b }));
  const hour = mesh(new THREE.BoxGeometry(0.028, 0.25, 0.008).translate(0, 0.097, 0), ivory, 0.015);
  const minute = mesh(new THREE.BoxGeometry(0.014, 0.36, 0.008).translate(0, 0.141, 0), ivory, 0.027);
  const second = mesh(new THREE.BoxGeometry(0.007, 0.414, 0.006).translate(0, 0.137, 0), red, 0.039);
  clock.add(hour, minute, second);

  // Local light pools on the slats without adding shadow passes.
  const glowMat = tracker.trackMat(new THREE.MeshBasicMaterial({
    color: 0xff9d36, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    alphaMap: tracker.trackTex(createFalloff()),
  }));
  const glow = mesh(new THREE.PlaneGeometry(1.5, 1.5), glowMat, -0.065);
  clock.add(glow);

  return {
    clock, emblem,
    reveal(amount: number, mobile: boolean) {
      glowMat.opacity = (mobile ? 0.43 : 0.67) * amount;
      gold.emissiveIntensity = (mobile ? 0.55 : 1.8) * amount;
      brass.emissiveIntensity = 1.4 * amount;
    },
    update(reducedMotion: boolean) {
      if (!clock.visible) return;
      const angles = clockAngles(Date.now(), reducedMotion);
      hour.rotation.z = angles.hour;
      minute.rotation.z = angles.minute;
      second.visible = !reducedMotion;
      second.rotation.z = angles.second;
    },
  };
}

function createFalloff() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  gradient.addColorStop(0, '#fff');
  gradient.addColorStop(0.65, '#444');
  gradient.addColorStop(1, '#000');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}
