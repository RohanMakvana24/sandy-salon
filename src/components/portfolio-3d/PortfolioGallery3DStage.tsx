import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  GalleryCategoryId,
  GalleryPortfolioItem,
} from '../../utils/galleryConfig';
import { createLookbookPlateTexture } from './lookbookTextureBuilder';
import { getCutPortraitUrl } from './lookbookImages';

export interface FocusedPillState {
  visible: boolean;
  x: number;
  y: number;
}

export interface PortfolioGallery3DStageProps {
  items: readonly GalleryPortfolioItem[];
  activeCategory: GalleryCategoryId;
  prefersReducedMotion: boolean;
  stepCommand: { nonce: number; dir: -1 | 1 };
  focusCategoryCommand: { nonce: number; category: GalleryCategoryId };
  stepBackNonce: number;
  onActiveItemChange: (item: GalleryPortfolioItem, isFocused: boolean) => void;
  onFocusStateChange: (
    isFocused: boolean,
    focusedItem: GalleryPortfolioItem | null
  ) => void;
  onPillChange: (pill: FocusedPillState) => void;
  onInspectItem: (item: GalleryPortfolioItem) => void;
  onWebglFallback: () => void;
}

interface Pose {
  th: number;
  r: number;
  yaw: number;
  y: number;
  pitch: number;
}

interface FrameEntry {
  group: THREE.Group;
  artMesh: THREE.Mesh;
  wall: 'outer' | 'inner';
  angle: number;
  itemIndex: number;
}

interface GlideState {
  active: boolean;
  elapsed: number;
  duration: number;
  from: Pose;
  to: Pose;
  toFocused: boolean;
  targetFrame: FrameEntry | null;
}

const OUTER_RADIUS = 18;
const INNER_RADIUS = 12.2;
const WALL_HEIGHT = 6.2;
const OUTER_COUNT = 36;
const INNER_COUNT = 24;
const STEP_ANGLE = (Math.PI * 2) / OUTER_COUNT;
const PW = 1.36;
const PH = PW * (4 / 3);
const PY = 1.95;

const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();
const _lookTarget = new THREE.Vector3();
const _projCorner = new THREE.Vector3();

function shortestAngleNear(target: number, reference: number): number {
  let a = target;
  while (a - reference > Math.PI) a -= Math.PI * 2;
  while (a - reference < -Math.PI) a += Math.PI * 2;
  return a;
}

function createWallGradientTexture(
  stops: ReadonlyArray<[number, string]>
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    stops.forEach(([pos, col]) => grad.addColorStop(pos, col));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorGradientTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const r0 = (512 * INNER_RADIUS) / OUTER_RADIUS;
    const grad = ctx.createRadialGradient(512, 512, r0, 512, 512, 512);
    grad.addColorStop(0, '#131218');
    grad.addColorStop(0.52, '#1f1d24');
    grad.addColorStop(1, '#141319');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPictureLightGlowTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.save();
    ctx.translate(128, 186);
    ctx.scale(1, 1.3);
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 128);
    grad.addColorStop(0, 'rgba(255, 198, 122, 0.94)');
    grad.addColorStop(0.32, 'rgba(255, 198, 122, 0.58)');
    grad.addColorStop(0.66, 'rgba(240, 185, 114, 0.18)');
    grad.addColorStop(1, 'rgba(255, 198, 122, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 128, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Vertical downward mask so light pours strictly from above the frame
    ctx.globalCompositeOperation = 'destination-in';
    const mask = ctx.createLinearGradient(0, 0, 0, h);
    mask.addColorStop(0, 'rgba(255,255,255,1)');
    mask.addColorStop(0.4, 'rgba(255,255,255,1)');
    mask.addColorStop(0.7, 'rgba(255,255,255,0.16)');
    mask.addColorStop(0.9, 'rgba(255,255,255,0)');
    mask.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, w, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWallShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 32, 128, 128, 126);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.54)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMuseumLabelTexture(
  item: GalleryPortfolioItem,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 260;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 640, 260);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#F2ECE2';
    ctx.font = '500 54px "Outfit", sans-serif';
    ctx.fillText(item.craftTag, 24, 78);

    ctx.fillStyle = '#E8DDC8';
    ctx.font = 'italic 400 52px Georgia, serif';
    ctx.fillText(item.title, 24, 148);

    ctx.fillStyle = 'rgba(242, 236, 226, 0.68)';
    ctx.font = '400 28px ui-monospace, monospace';
    ctx.fillText(`${item.number} · SANDY ATELIER`, 24, 212);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

function createBentGlowGeometry(
  width: number,
  height: number,
  wallRadius: number,
  sign: 1 | -1
): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 32, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z =
      sign * (wallRadius - Math.sqrt(Math.max(0, wallRadius * wallRadius - x * x)));
    pos.setZ(i, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export const PortfolioGallery3DStage: React.FC<PortfolioGallery3DStageProps> = ({
  items,
  activeCategory,
  prefersReducedMotion,
  stepCommand,
  focusCategoryCommand,
  stepBackNonce,
  onActiveItemChange,
  onFocusStateChange,
  onPillChange,
  onInspectItem,
  onWebglFallback,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const callbacksRef = useRef({
    onActiveItemChange,
    onFocusStateChange,
    onPillChange,
    onInspectItem,
    onWebglFallback,
  });

  useEffect(() => {
    callbacksRef.current = {
      onActiveItemChange,
      onFocusStateChange,
      onPillChange,
      onInspectItem,
      onWebglFallback,
    };
  }, [
    onActiveItemChange,
    onFocusStateChange,
    onPillChange,
    onInspectItem,
    onWebglFallback,
  ]);

  const commandsRef = useRef<{
    step: ((dir: -1 | 1) => void) | null;
    focusCategory: ((cat: GalleryCategoryId) => void) | null;
    stepBack: (() => void) | null;
    reducedMotion: boolean;
  }>({
    step: null,
    focusCategory: null,
    stepBack: null,
    reducedMotion: prefersReducedMotion,
  });

  useEffect(() => {
    commandsRef.current.reducedMotion = prefersReducedMotion;
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (stepCommand.nonce > 0) {
      commandsRef.current.step?.(stepCommand.dir);
    }
  }, [stepCommand]);

  useEffect(() => {
    if (focusCategoryCommand.nonce > 0) {
      commandsRef.current.focusCategory?.(focusCategoryCommand.category);
    }
  }, [focusCategoryCommand]);

  useEffect(() => {
    if (stepBackNonce > 0) {
      commandsRef.current.stepBack?.();
    }
  }, [stepBackNonce]);

  // Keep activeCategory synced without tearing down WebGL
  const activeCategoryRef = useRef<GalleryCategoryId>(activeCategory);
  useEffect(() => {
    activeCategoryRef.current = activeCategory;
  }, [activeCategory]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || items.length === 0) return;

    // 1. Software-WebGL probe
    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl =
        probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!gl) {
        callbacksRef.current.onWebglFallback();
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
        gpu
      );
    } catch {
      callbacksRef.current.onWebglFallback();
      return;
    }

    // 2. Renderer setup (Unlit gradient aesthetic matching Haunted Hall)
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      callbacksRef.current.onWebglFallback();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );

    const initW = Math.max(1, container.clientWidth);
    const initH = Math.max(1, container.clientHeight);
    renderer.setSize(initW, initH);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // 3. Scene & Camera
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1b1921);
    scene.fog = new THREE.Fog(0x1b1921, 10, 46);

    const isPortraitSmall = () =>
      window.innerWidth < 820 && window.innerHeight > window.innerWidth;

    const getWalkOffset = () =>
      isPortraitSmall() ? 0.14 + 0.9 * STEP_ANGLE : 0.14;

    const getWalkPoseBase = () =>
      isPortraitSmall()
        ? { r: 15.4, yaw: -0.42, y: 1.9, pitch: -0.1 }
        : { r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 };

    const getFocusDistanceOffset = () => (isPortraitSmall() ? 5.2 : 4.26);
    const getFocusY = () => (isPortraitSmall() ? PY - 0.88 : PY - 0.44);

    const camera = new THREE.PerspectiveCamera(
      initW >= initH ? 56 : 70,
      initW / initH,
      0.05,
      100
    );

    const disposables: Array<{ dispose: () => void }> = [];

    // 4. Curved Corridor Architecture (Outer Wall, Inner Pillar, Floor, Ceiling)
    const outerWallTex = createWallGradientTexture([
      [0, '#141319'],
      [0.2, '#222029'],
      [0.6, '#211f27'],
      [0.86, '#1b1921'],
      [1, '#121116'],
    ]);
    const outerWallGeo = new THREE.CylinderGeometry(
      OUTER_RADIUS,
      OUTER_RADIUS,
      WALL_HEIGHT,
      160,
      1,
      true
    );
    const outerWallMat = new THREE.MeshBasicMaterial({
      map: outerWallTex,
      side: THREE.BackSide,
    });
    const outerWallMesh = new THREE.Mesh(outerWallGeo, outerWallMat);
    outerWallMesh.position.y = WALL_HEIGHT / 2;
    scene.add(outerWallMesh);

    const innerWallTex = createWallGradientTexture([
      [0, '#16151b'],
      [0.3, '#26242d'],
      [0.8, '#211f27'],
      [1, '#141318'],
    ]);
    const innerWallGeo = new THREE.CylinderGeometry(
      INNER_RADIUS,
      INNER_RADIUS,
      WALL_HEIGHT,
      120,
      1,
      true
    );
    const innerWallMat = new THREE.MeshBasicMaterial({
      map: innerWallTex,
      side: THREE.FrontSide,
    });
    const innerWallMesh = new THREE.Mesh(innerWallGeo, innerWallMat);
    innerWallMesh.position.y = WALL_HEIGHT / 2;
    scene.add(innerWallMesh);

    const floorTex = createFloorGradientTexture();
    const floorGeo = new THREE.CircleGeometry(OUTER_RADIUS, 160);
    const floorMat = new THREE.MeshBasicMaterial({ map: floorTex });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    scene.add(floorMesh);

    const ceilingGeo = new THREE.CircleGeometry(OUTER_RADIUS, 160);
    const ceilingMat = new THREE.MeshBasicMaterial({
      color: 0x19171e,
      side: THREE.BackSide,
    });
    const ceilingMesh = new THREE.Mesh(ceilingGeo, ceilingMat);
    ceilingMesh.rotation.x = -Math.PI / 2;
    ceilingMesh.position.y = WALL_HEIGHT;
    scene.add(ceilingMesh);

    disposables.push(
      outerWallTex,
      outerWallGeo,
      outerWallMat,
      innerWallTex,
      innerWallGeo,
      innerWallMat,
      floorTex,
      floorGeo,
      floorMat,
      ceilingGeo,
      ceilingMat
    );

    // 5. Shared Frame Assets & Portrait Textures (6 Cuts, Reused Across 60 Frames)
    const glowTex = createPictureLightGlowTexture();
    const shadowTex = createWallShadowTexture();
    const outerGlowGeo = createBentGlowGeometry(
      1.75 * PW,
      1.6 * PH,
      OUTER_RADIUS - 0.02,
      1
    );
    const innerGlowGeo = createBentGlowGeometry(
      1.75 * PW,
      1.6 * PH,
      INNER_RADIUS + 0.02,
      -1
    );
    const glowMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      depthWrite: false,
      fog: true,
    });
    const pictureLights = items.map(() => glowMat.clone());
    disposables.push(...pictureLights);
    const shadowGeo = new THREE.PlaneGeometry(1.25 * PW, 1.18 * PH);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      fog: true,
    });
    const frameGeo = new THREE.BoxGeometry(PW + 0.075, PH + 0.075, 0.06);
    const frameMat = new THREE.MeshBasicMaterial({ color: 0xb8893e });
    const artGeo = new THREE.PlaneGeometry(PW, PH);
    const labelW = 0.94;
    const labelH = labelW * (260 / 640);
    const labelGeo = new THREE.PlaneGeometry(labelW, labelH);

    disposables.push(
      glowTex,
      shadowTex,
      outerGlowGeo,
      innerGlowGeo,
      glowMat,
      shadowGeo,
      shadowMat,
      frameGeo,
      frameMat,
      artGeo,
      labelGeo
    );

    const artMaterials: THREE.MeshBasicMaterial[] = [];
    const labelMaterials: THREE.MeshBasicMaterial[] = [];
    const textureLoader = new THREE.TextureLoader();

    items.forEach((item, idx) => {
      // Immediate fallback procedural canvas texture so zero black frames appear
      const fallbackTex = createLookbookPlateTexture(item, maxAnisotropy);
      const artMat = new THREE.MeshBasicMaterial({ map: fallbackTex });
      artMaterials.push(artMat);
      disposables.push(fallbackTex, artMat);

      // Upgrade to photorealistic portrait once loaded
      const portraitUrl = getCutPortraitUrl(item.id, item.imageUrl);
      textureLoader.load(portraitUrl, (loadedTex) => {
        if (disposed) {
          loadedTex.dispose();
          return;
        }
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
        artMaterials[idx].map = loadedTex;
        artMaterials[idx].needsUpdate = true;
        disposables.push(loadedTex);
      });

      const labelTex = createMuseumLabelTexture(item, maxAnisotropy);
      const labelMat = new THREE.MeshBasicMaterial({
        map: labelTex,
        transparent: true,
        depthWrite: false,
        fog: true,
      });
      labelMaterials.push(labelMat);
      disposables.push(labelTex, labelMat);
    });

    // 6. Populate Outer Wall (36 Frames) & Inner Pillar (24 Frames)
    const frames: FrameEntry[] = [];
    const clickableArtMeshes: THREE.Mesh[] = [];

    const addFrame = (
      wall: 'outer' | 'inner',
      angle: number,
      itemIndex: number
    ) => {
      const group = new THREE.Group();
      const radius = wall === 'outer' ? OUTER_RADIUS - 0.02 : INNER_RADIUS + 0.02;
      const gx = radius * Math.cos(angle);
      const gz = radius * Math.sin(angle);
      group.position.set(gx, 0, gz);

      if (wall === 'outer') {
        group.lookAt(0, 0, 0);
      } else {
        group.lookAt(gx * 2, 0, gz * 2);
      }

      // 1. Curved top-down picture-light glow
      const glowMesh = new THREE.Mesh(
        wall === 'outer' ? outerGlowGeo : innerGlowGeo,
        pictureLights[itemIndex]
      );
      glowMesh.position.set(0, PY + 0.276 * PH, 0.005);
      group.add(glowMesh);

      // 2. Soft wall drop shadow
      const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
      shadowMesh.position.set(0.05, PY - 0.06, 0.01);
      group.add(shadowMesh);

      // 3. Gold/Bronze Frame
      const frameMesh = new THREE.Mesh(frameGeo, frameMat);
      frameMesh.position.set(0, PY, 0.045);
      group.add(frameMesh);

      // 4. Portrait Plane
      const artMesh = new THREE.Mesh(artGeo, artMaterials[itemIndex]);
      artMesh.position.set(0, PY, 0.077);
      group.add(artMesh);

      // 5. Museum Wall Plaque Label
      const labelMesh = new THREE.Mesh(labelGeo, labelMaterials[itemIndex]);
      labelMesh.position.set(-PW / 2 + labelW / 2, PY - PH / 2 - 0.42, 0.02);
      group.add(labelMesh);

      scene.add(group);

      const entry: FrameEntry = {
        group,
        artMesh,
        wall,
        angle,
        itemIndex,
      };
      artMesh.userData.frameEntry = entry;
      frames.push(entry);
      clickableArtMeshes.push(artMesh);
    };

    for (let s = 0; s < OUTER_COUNT; s++) {
      addFrame('outer', (s * Math.PI * 2) / OUTER_COUNT, s % items.length);
    }

    for (let k = 0; k < INNER_COUNT; k++) {
      addFrame(
        'inner',
        ((k + 0.5) * Math.PI * 2) / INNER_COUNT,
        (k + 3) % items.length
      );
    }

    // 7. Camera Pose, Walk Smoothing, Focus Glide & Intro Reveal
    const walkBase = getWalkPoseBase();
    const startTh = getWalkOffset();

    const pose: Pose = {
      th: startTh + (commandsRef.current.reducedMotion ? 0 : 0.16),
      r: walkBase.r - (commandsRef.current.reducedMotion ? 0 : 0.35),
      yaw: walkBase.yaw,
      y: walkBase.y,
      pitch: walkBase.pitch,
    };

    let targetWalkTh = startTh;
    let isFocused = false;
    let focusedFrame: FrameEntry | null = null;
    let lastReportedIndex = -1;
    let lastReportedFocus = false;

    const introState = {
      active: !commandsRef.current.reducedMotion,
      elapsed: 0,
      duration: 1.4,
      fromTh: pose.th,
      fromR: pose.r,
    };

    const glide: GlideState = {
      active: false,
      elapsed: 0,
      duration: 0.95,
      from: { ...pose },
      to: { ...pose },
      toFocused: false,
      targetFrame: null,
    };

    const applyCameraPose = (p: Pose) => {
      const cx = p.r * Math.cos(p.th);
      const cz = p.r * Math.sin(p.th);
      camera.position.set(cx, p.y, cz);

      const tanX = Math.sin(p.th);
      const tanZ = -Math.cos(p.th);
      const normX = Math.cos(p.th);
      const normZ = Math.sin(p.th);

      const dirX = Math.cos(p.yaw) * tanX + Math.sin(p.yaw) * normX;
      const dirZ = Math.cos(p.yaw) * tanZ + Math.sin(p.yaw) * normZ;

      _lookTarget.set(cx + dirX, p.y + p.pitch, cz + dirZ);
      camera.lookAt(_lookTarget);
    };

    const startFocusGlide = (frame: FrameEntry) => {
      introState.active = false;
      const dist = getFocusDistanceOffset();
      const targetTh = shortestAngleNear(frame.angle, pose.th);
      const targetR =
        frame.wall === 'outer' ? OUTER_RADIUS - dist : INNER_RADIUS + dist;
      const targetYaw = frame.wall === 'outer' ? Math.PI / 2 : -Math.PI / 2;

      const targetPose: Pose = {
        th: targetTh,
        r: targetR,
        yaw: targetYaw,
        y: getFocusY(),
        pitch: 0,
      };

      if (commandsRef.current.reducedMotion) {
        Object.assign(pose, targetPose);
        isFocused = true;
        focusedFrame = frame;
        glide.active = false;
        const item = items[frame.itemIndex];
        callbacksRef.current.onFocusStateChange(true, item ?? null);
        if (item) callbacksRef.current.onActiveItemChange(item, true);
        return;
      }

      glide.active = true;
      glide.elapsed = 0;
      glide.duration = 0.95;
      glide.from = { ...pose };
      glide.to = targetPose;
      glide.toFocused = true;
      glide.targetFrame = frame;
      isFocused = true;
      focusedFrame = frame;

      const item = items[frame.itemIndex];
      callbacksRef.current.onFocusStateChange(true, item ?? null);
      if (item) callbacksRef.current.onActiveItemChange(item, true);
    };

    const stepBackToWalk = () => {
      if (!isFocused && !glide.toFocused) return;
      isFocused = false;
      focusedFrame = null;
      callbacksRef.current.onPillChange({ visible: false, x: 0, y: 0 });
      callbacksRef.current.onFocusStateChange(false, null);

      const walk = getWalkPoseBase();
      const nextWalkTh = pose.th + getWalkOffset();
      targetWalkTh = nextWalkTh;

      const targetPose: Pose = {
        th: nextWalkTh,
        r: walk.r,
        yaw: walk.yaw,
        y: walk.y,
        pitch: walk.pitch,
      };

      if (commandsRef.current.reducedMotion) {
        Object.assign(pose, targetPose);
        glide.active = false;
        return;
      }

      glide.active = true;
      glide.elapsed = 0;
      glide.duration = 0.95;
      glide.from = { ...pose };
      glide.to = targetPose;
      glide.toFocused = false;
      glide.targetFrame = null;
    };

    // Imperative external command hooks
    commandsRef.current.step = (dir: -1 | 1) => {
      if (isFocused) stepBackToWalk();
      introState.active = false;
      const d = getWalkOffset();
      targetWalkTh =
        (Math.round((targetWalkTh - d) / STEP_ANGLE) - dir) * STEP_ANGLE + d;
    };

    commandsRef.current.stepBack = () => {
      stepBackToWalk();
    };

    commandsRef.current.focusCategory = (cat: GalleryCategoryId) => {
      if (cat === 'all') {
        if (isFocused) stepBackToWalk();
        return;
      }
      // Find nearest outer-wall frame matching this category
      const matchingFrames = frames.filter(
        (f) => f.wall === 'outer' && items[f.itemIndex]?.category === cat
      );
      if (matchingFrames.length === 0) return;

      let best = matchingFrames[0];
      let bestDist = Infinity;
      matchingFrames.forEach((f) => {
        const near = shortestAngleNear(f.angle, pose.th);
        const dist = Math.abs(near - pose.th);
        if (dist < bestDist) {
          bestDist = dist;
          best = f;
        }
      });
      startFocusGlide(best);
    };

    // 8. Pointer & Keyboard Interactions
    const canvas = renderer.domElement;
    canvas.style.touchAction = 'pan-y';
    canvas.style.cursor = 'grab';

    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragStartTh = targetWalkTh;
    let dragMovedPx = 0;
    let lastHoverCheck = 0;

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      return rect;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragStartTh = targetWalkTh;
      dragMovedPx = 0;
      canvas.style.cursor = 'grabbing';
      canvas.setPointerCapture?.(e.pointerId);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = updatePointerNdc(e.clientX, e.clientY);
      if (!rect) return;

      if (isDragging) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        dragMovedPx = Math.max(dragMovedPx, Math.hypot(dx, dy));
        if (dragMovedPx > 6) {
          if (isFocused) stepBackToWalk();
          introState.active = false;
          const primaryDelta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
          const sensitivity = window.innerWidth < 820 ? 0.0042 : 0.0024;
          targetWalkTh = dragStartTh + primaryDelta * sensitivity;
        }
        return;
      }

      const now = performance.now();
      if (now - lastHoverCheck < 45) return;
      lastHoverCheck = now;

      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(clickableArtMeshes, false);

      if (hits.length > 0) {
        const hitFrame = hits[0].object.userData.frameEntry as FrameEntry;
        canvas.style.cursor = 'pointer';
        if (isFocused && focusedFrame === hitFrame) {
          callbacksRef.current.onPillChange({
            visible: true,
            x: e.clientX,
            y: e.clientY,
          });
        } else {
          callbacksRef.current.onPillChange({ visible: false, x: 0, y: 0 });
        }
      } else {
        canvas.style.cursor = 'grab';
        callbacksRef.current.onPillChange({ visible: false, x: 0, y: 0 });
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      canvas.releasePointerCapture?.(e.pointerId);
      canvas.style.cursor = 'grab';

      if (dragMovedPx > 6) return;

      const rect = updatePointerNdc(e.clientX, e.clientY);
      if (!rect) return;

      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(clickableArtMeshes, false);
      if (hits.length > 0) {
        const clickedFrame = hits[0].object.userData.frameEntry as FrameEntry;
        if (isFocused && focusedFrame === clickedFrame) {
          const item = items[clickedFrame.itemIndex];
          if (item) callbacksRef.current.onInspectItem(item);
        } else {
          startFocusGlide(clickedFrame);
        }
      } else if (isFocused) {
        stepBackToWalk();
      }
    };

    const handlePointerLeave = () => {
      callbacksRef.current.onPillChange({ visible: false, x: 0, y: 0 });
    };

    // Horizontal trackpad swipe walking (leaves vertical page scrolling 100% free)
    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2) {
        e.preventDefault();
        if (isFocused) stepBackToWalk();
        introState.active = false;
        targetWalkTh -= e.deltaX * 0.0016;
      }
    };

    canvas.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    canvas.addEventListener('wheel', handleWheel, { passive: false });

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      callbacksRef.current.onWebglFallback();
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, {
      passive: false,
    });

    // 9. Resize & Intersection Observers
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.fov = w >= h ? 56 : 70;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    let isInView = true;
    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    // 10. Render Loop with Software-WebGL afterDraw Pacing
    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        timerId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          timerId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          timerId = window.setTimeout(cb, 80);
        }
      };
      timerId = window.setTimeout(poll, 5);
    }

    const animate = () => {
      if (disposed) return;

      const dt = Math.min(clock.getDelta(), 0.08);

      if (isInView) {
        if (glide.active) {
          glide.elapsed += dt;
          const t = Math.min(1, glide.elapsed / glide.duration);
          const easeQuart = 1 - Math.pow(1 - t, 4);
          const easeCubic = 1 - Math.pow(1 - t, 3);
          const easeQuad = 1 - Math.pow(1 - t, 2);

          pose.th = glide.from.th + (glide.to.th - glide.from.th) * easeQuart;
          pose.yaw = glide.from.yaw + (glide.to.yaw - glide.from.yaw) * easeQuad;
          pose.r = glide.from.r + (glide.to.r - glide.from.r) * easeCubic;
          pose.y = glide.from.y + (glide.to.y - glide.from.y) * easeCubic;
          pose.pitch =
            glide.from.pitch + (glide.to.pitch - glide.from.pitch) * easeCubic;

          if (t >= 1) {
            glide.active = false;
            Object.assign(pose, glide.to);
          }
        } else if (introState.active) {
          introState.elapsed += dt;
          const t = Math.min(1, introState.elapsed / introState.duration);
          const easeExpo = t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
          const walk = getWalkPoseBase();
          pose.th = introState.fromTh + (targetWalkTh - introState.fromTh) * easeExpo;
          pose.r = introState.fromR + (walk.r - introState.fromR) * easeExpo;
          pose.yaw = walk.yaw;
          pose.y = walk.y;
          pose.pitch = walk.pitch;
          if (t >= 1) {
            introState.active = false;
          }
        } else if (!isFocused) {
          if (commandsRef.current.reducedMotion) {
            pose.th = targetWalkTh;
          } else {
            pose.th += (targetWalkTh - pose.th) * (1 - Math.exp(-dt / 0.36));
          }
          const walk = getWalkPoseBase();
          pose.r = walk.r;
          pose.yaw = walk.yaw;
          pose.y = walk.y;
          pose.pitch = walk.pitch;
        }

        applyCameraPose(pose);

        // Determine nearest outer-wall item for live caption display
        let reportedIdx = focusedFrame ? focusedFrame.itemIndex : -1;
        if (reportedIdx < 0) {
          const walkRefAngle = pose.th - getWalkOffset();
          const slot =
            ((Math.round(walkRefAngle / STEP_ANGLE) % OUTER_COUNT) + OUTER_COUNT) %
            OUTER_COUNT;
          reportedIdx = slot % items.length;
        }

        pictureLights.forEach((light, index) => {
          const target = index === reportedIdx ? 1 : 0.62;
          light.opacity = commandsRef.current.reducedMotion
            ? target
            : THREE.MathUtils.damp(light.opacity, target, 6, dt);
        });

        if (
          reportedIdx !== lastReportedIndex ||
          isFocused !== lastReportedFocus
        ) {
          lastReportedIndex = reportedIdx;
          lastReportedFocus = isFocused;
          const activeItem = items[reportedIdx];
          if (activeItem) {
            callbacksRef.current.onActiveItemChange(activeItem, isFocused);
          }
        }

        // Small-screen automatic "OPEN THE LOOK" pill positioning when focused
        if (
          isFocused &&
          focusedFrame &&
          !glide.active &&
          window.innerWidth < 820
        ) {
          _projCorner.set(0, PY - PH * 0.06, 0.08);
          focusedFrame.group.localToWorld(_projCorner);
          _projCorner.project(camera);
          const rect = canvas.getBoundingClientRect();
          const sx = rect.left + ((_projCorner.x + 1) / 2) * rect.width;
          const sy = rect.top + (-(_projCorner.y - 1) / 2) * rect.height;
          callbacksRef.current.onPillChange({ visible: true, x: sx, y: sy });
        }

        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(animate);
      } else {
        rafId = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      canvas.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('wheel', handleWheel);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [items]);

  return (
    <div
      ref={mountRef}
      aria-label="Interactive 3D Curved Grooming Gallery Corridor"
      className="w-full h-full relative"
    />
  );
};
