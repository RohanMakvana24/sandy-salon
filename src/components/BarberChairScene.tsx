import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createStudioLighting } from './StudioLighting';
import { createBarberChairAssembly } from './BarberChairModel';
import { createHeroPlatformAndFloor } from './hero-3d/HeroPlatformAndFloor';
import { createHeroSalonEnvironment } from './hero-3d/HeroSalonEnvironment';
import {
  ChairViewPreset,
  computeTargetChairPose,
  dampValue,
  BASE_CHAIR_ROT_Y,
} from '../utils/heroKinematics';

export interface BarberChairSceneProps {
  pointerX: number;
  pointerY: number;
  scrollProgress: number;
  entranceProgress: number;
  activePreset: ChairViewPreset;
  isMobile: boolean;
  glbModelUrl?: string;
}

const _lookTarget = new THREE.Vector3(-1.04, 1.16, -0.18);

export const BarberChairScene: React.FC<BarberChairSceneProps> = ({
  pointerX,
  pointerY,
  scrollProgress,
  entranceProgress,
  activePreset,
  isMobile,
  glbModelUrl,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [webglSupported, setWebglSupported] = useState<boolean>(true);

  const liveParamsRef = useRef({
    pointerX,
    pointerY,
    scrollProgress,
    entranceProgress,
    activePreset,
    isMobile,
  });

  useEffect(() => {
    liveParamsRef.current.pointerX = pointerX;
    liveParamsRef.current.pointerY = pointerY;
    liveParamsRef.current.scrollProgress = scrollProgress;
    liveParamsRef.current.entranceProgress = entranceProgress;
    liveParamsRef.current.activePreset = activePreset;
    liveParamsRef.current.isMobile = isMobile;
  }, [pointerX, pointerY, scrollProgress, entranceProgress, activePreset, isMobile]);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    // 1. Software-WebGL detection & WebGL2 capability probe
    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl =
        probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!gl) {
        setWebglSupported(false);
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      setWebglSupported(false);
      return;
    }

    // 2. Initialize Renderer, Scene, and Camera
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglSupported(false);
      return;
    }

    renderer.setClearColor(0x101113, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    const isMobileViewport = typeof window !== 'undefined' && window.innerWidth < 1024;
    const targetDpr = isSoftwareGl
      ? 1
      : isMobileViewport
      ? Math.min(window.devicePixelRatio || 1, 1.25)
      : Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(targetDpr);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initialWidth = Math.max(1, container.clientWidth);
    const initialHeight = Math.max(1, container.clientHeight);
    renderer.setSize(initialWidth, initialHeight);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      34,
      initialWidth / initialHeight,
      0.1,
      40
    );
    const initialPose = computeTargetChairPose({
      pointerX: 0,
      pointerY: 0,
      scrollProgress: 0,
      isMobile: isMobileViewport,
      preset: 'signature',
    });
    camera.position.set(initialPose.cameraX, initialPose.cameraY, initialPose.cameraZ);
    _lookTarget.set(
      initialPose.lookTargetX,
      initialPose.lookTargetY,
      initialPose.lookTargetZ
    );
    camera.lookAt(_lookTarget);

    // 3. Build Lighting, Luxury Platform/Marble Floor, Architectural Studio & Barber Chair
    const studioLighting = createStudioLighting(
      scene,
      renderer,
      isSoftwareGl,
      isMobileViewport
    );
    const platformAndFloor = createHeroPlatformAndFloor(
      renderer,
      isSoftwareGl,
      isMobileViewport
    );
    scene.add(platformAndFloor.group);

    const salonEnvironment = createHeroSalonEnvironment(
      renderer,
      isSoftwareGl,
      isMobileViewport
    );
    scene.add(salonEnvironment.group);

    let isDisposed = false;
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;

    const renderScene = () => {
      if (composer && !isSoftwareGl) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };

    const chairAssembly = createBarberChairAssembly(
      renderer,
      isSoftwareGl,
      () => {
        if (!isDisposed) {
          renderScene();
        }
      }
    );
    scene.add(chairAssembly.rootGroup);

    if (glbModelUrl) {
      const loader = new GLTFLoader();
      loader.load(
        glbModelUrl,
        (gltf) => {
          chairAssembly.chairGroup.clear();
          chairAssembly.chairGroup.add(gltf.scene);
        },
        undefined,
        () => {}
      );
    }

    // 4. Controlled Selective Bloom Composer (Desktop Hardware GPUs Only)
    if (!isSoftwareGl && !isMobileViewport) {
      composer = new EffectComposer(renderer);
      const renderPass = new RenderPass(scene, camera);
      composer.addPass(renderPass);

      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(
          Math.max(1, Math.floor(initialWidth * 0.5)),
          Math.max(1, Math.floor(initialHeight * 0.5))
        ),
        0.30, // Subtle warm glow strength
        0.44, // Soft radius
        0.86  // High threshold: only emissive halo, LED rings, and lamp glow
      );
      composer.addPass(bloomPass);

      const outputPass = new OutputPass();
      composer.addPass(outputPass);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 5. WebGL Context Loss Recovery
    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    // 6. Responsive Resize Handler
    const handleResize = () => {
      if (!container || isDisposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) {
        composer.setSize(w, h);
      }
      if (bloomPass) {
        bloomPass.resolution.set(
          Math.max(1, Math.floor(w * 0.5)),
          Math.max(1, Math.floor(h * 0.5))
        );
      }
      renderScene();
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    // 7. Damped Kinematic State & Animation Loop
    const currentPose = {
      chairRotY: BASE_CHAIR_ROT_Y - 0.16,
      chairRotX: 0,
      cameraX: initialPose.cameraX,
      cameraY: initialPose.cameraY,
      cameraZ: initialPose.cameraZ + 0.35,
      lookTargetX: initialPose.lookTargetX,
      lookTargetY: initialPose.lookTargetY,
      lookTargetZ: initialPose.lookTargetZ,
      spotlightX: initialPose.spotlightX,
      spotlightY: initialPose.spotlightY,
      reclineAngle: 0.18,
    };

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let frameId = 0;
    let lastTimeSec = performance.now() * 0.001;
    const startTimeSec = lastTimeSec;

    function afterDraw(cb: () => void) {
      if (isDisposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (isDisposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    let isVisible = true;
    let isTabVisible = typeof document !== 'undefined' ? !document.hidden : true;

    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible && isVisible && !isDisposed) {
        lastTimeSec = performance.now() * 0.001;
        cancelAnimationFrame(frameId);
        frameId = requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        const prevVisible = isVisible;
        isVisible = entry.isIntersecting;
        if (isVisible && !prevVisible && isTabVisible && !isDisposed) {
          lastTimeSec = performance.now() * 0.001;
          cancelAnimationFrame(frameId);
          frameId = requestAnimationFrame(tick);
        }
      },
      { rootMargin: '120px 0px 120px 0px', threshold: 0 }
    );
    intersectionObserver.observe(container);

    function tick() {
      if (isDisposed || !isVisible || !isTabVisible) return;
      const nowSec = performance.now() * 0.001;
      const dt = Math.min(Math.max(0.001, nowSec - lastTimeSec), 0.1);
      lastTimeSec = nowSec;
      const elapsed = nowSec - startTimeSec;
      const params = liveParamsRef.current;

      const target = computeTargetChairPose({
        pointerX: params.pointerX,
        pointerY: params.pointerY,
        scrollProgress: params.scrollProgress,
        isMobile: params.isMobile,
        preset: params.activePreset,
      });

      const dampLambda = prefersReducedMotion ? 25 : 6.2;

      currentPose.chairRotY = dampValue(currentPose.chairRotY, target.chairRotY, dampLambda, dt);
      currentPose.chairRotX = dampValue(currentPose.chairRotX, target.chairRotX, dampLambda, dt);
      currentPose.cameraX = dampValue(currentPose.cameraX, target.cameraX, dampLambda, dt);
      currentPose.cameraY = dampValue(currentPose.cameraY, target.cameraY, dampLambda, dt);
      currentPose.cameraZ = dampValue(currentPose.cameraZ, target.cameraZ, dampLambda, dt);
      currentPose.lookTargetX = dampValue(currentPose.lookTargetX, target.lookTargetX, dampLambda, dt);
      currentPose.lookTargetY = dampValue(currentPose.lookTargetY, target.lookTargetY, dampLambda, dt);
      currentPose.lookTargetZ = dampValue(currentPose.lookTargetZ, target.lookTargetZ, dampLambda, dt);
      currentPose.spotlightX = dampValue(currentPose.spotlightX, target.spotlightX, dampLambda, dt);
      currentPose.spotlightY = dampValue(currentPose.spotlightY, target.spotlightY, dampLambda, dt);
      currentPose.reclineAngle = dampValue(currentPose.reclineAngle, target.reclineAngle, dampLambda, dt);

      // Apply smooth chair orientation & backrest recline
      chairAssembly.chairGroup.rotation.y = currentPose.chairRotY;
      chairAssembly.chairGroup.rotation.x = currentPose.chairRotX;
      chairAssembly.reclinePivot.rotation.x = -currentPose.reclineAngle;

      // Sync seated gentleman's spine, arms, hands, fingers & breathing with chair recline
      chairAssembly.clientRig.updatePose({
        reclineAngle: currentPose.reclineAngle,
        elapsed,
        pointerX: params.pointerX,
        pointerY: params.pointerY,
        reducedMotion: prefersReducedMotion,
      });

      // Entrance reveal for lights, halo, LED rings, and environment animations
      const entrance = Math.max(0.15, Math.min(1, params.entranceProgress));
      studioLighting.setReveal(entrance);
      platformAndFloor.setReveal(entrance);
      salonEnvironment.setReveal(entrance);
      salonEnvironment.update(elapsed, params.pointerX, params.pointerY, prefersReducedMotion);

      // Subtle dynamic lighting response
      studioLighting.keySpotLight.position.x =
        currentPose.spotlightX + (prefersReducedMotion ? 0 : Math.sin(elapsed * 0.6) * 0.08);
      studioLighting.keySpotLight.position.y = currentPose.spotlightY;

      camera.position.set(
        currentPose.cameraX,
        currentPose.cameraY,
        currentPose.cameraZ + (1 - entrance) * 0.45
      );
      _lookTarget.set(
        currentPose.lookTargetX,
        currentPose.lookTargetY,
        currentPose.lookTargetZ
      );
      camera.lookAt(_lookTarget);

      renderScene();

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener(
        'webglcontextlost',
        handleContextLost
      );
      composer?.dispose();
      studioLighting.dispose();
      platformAndFloor.dispose();
      salonEnvironment.dispose();
      chairAssembly.dispose();
      renderer.dispose();
    };
  }, [glbModelUrl]);

  if (!webglSupported) {
    return (
      <div
        data-testid="chair-webgl-fallback"
        className="w-full h-full flex flex-col items-center justify-center p-8 bg-[#121315]"
      >
        <p className="text-xs uppercase tracking-[0.2em] text-[#989B74] mb-2">
          Sandy Men&apos;s Salon Studio
        </p>
        <p className="text-lg font-semibold text-[#E8DDC8] text-center">
          3D Bespoke Hydraulic Grooming Chair
        </p>
        <p className="text-xs text-[#E8DDC8]/60 mt-1 text-center max-w-xs">
          Hand-stitched quilted onyx leather with brushed chrome and anodized olive hardware.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full select-none">
      <div
        ref={canvasMountRef}
        data-testid="barber-chair-canvas"
        aria-label="Interactive 3D Luxury Barber Chair Studio"
        role="img"
        className="w-full h-full"
      />
    </div>
  );
};
