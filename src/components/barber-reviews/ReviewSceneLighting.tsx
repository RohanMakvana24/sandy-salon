import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { computeStageLighting } from '../../utils/barberReviewChoreography';

export interface ReviewSceneLightingProps {
  scrollProgressRef: React.MutableRefObject<number>;
  isSoftwareGl: boolean;
  isMobile: boolean;
}

function createContactAndReflectionTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);

    // Subtle olive-ivory studio floor spotlight reflection pool
    const poolGrad = ctx.createRadialGradient(256, 256, 24, 256, 256, 248);
    poolGrad.addColorStop(0, 'rgba(155, 158, 120, 0.24)');
    poolGrad.addColorStop(0.38, 'rgba(119, 121, 91, 0.11)');
    poolGrad.addColorStop(0.72, 'rgba(24, 25, 26, 0.04)');
    poolGrad.addColorStop(1, 'rgba(16, 17, 18, 0)');
    ctx.fillStyle = poolGrad;
    ctx.fillRect(0, 0, 512, 512);

    // Deep grounding contact shadow directly under hydraulic base
    const shadowGrad = ctx.createRadialGradient(256, 256, 12, 256, 256, 130);
    shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.92)');
    shadowGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0.68)');
    shadowGrad.addColorStop(0.82, 'rgba(0, 0, 0, 0.2)');
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.fillRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const ReviewSceneLighting: React.FC<ReviewSceneLightingProps> = ({
  scrollProgressRef,
  isSoftwareGl,
  isMobile,
}) => {
  const { gl, scene } = useThree();
  const spotRef = useRef<THREE.SpotLight | null>(null);
  const rimRef = useRef<THREE.SpotLight | null>(null);
  const kickerRef = useRef<THREE.DirectionalLight | null>(null);
  const fillRef = useRef<THREE.DirectionalLight | null>(null);
  const floorGlowRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const coneRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const dustRef = useRef<THREE.Points | null>(null);

  // Zero-dependency procedural RoomEnvironment PBR map (identical to reliable studio scenes)
  useEffect(() => {
    const pmremGenerator = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    return () => {
      if (scene.environment === envTarget.texture) {
        scene.environment = null;
      }
      envTarget.dispose();
    };
  }, [gl, scene]);

  const spotTarget = useMemo(() => {
    const obj = new THREE.Object3D();
    obj.position.set(0, 0.85, 0);
    return obj;
  }, []);

  const rimTarget = useMemo(() => {
    const obj = new THREE.Object3D();
    obj.position.set(0, 1.0, 0);
    return obj;
  }, []);

  const floorSpotTexture = useMemo(() => createContactAndReflectionTexture(), []);

  // Subtle floating studio dust motes catching the overhead spotlight
  const dustGeo = useMemo(() => {
    const count = isMobile ? 45 : 85;
    const positions = new Float32Array(count * 3);
    let seed = 73;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < count; i++) {
      const r = 0.6 + rand() * 3.4;
      const theta = rand() * Math.PI * 2;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = 0.25 + rand() * 2.8;
      positions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [isMobile]);

  useEffect(() => {
    return () => {
      floorSpotTexture.dispose();
      dustGeo.dispose();
    };
  }, [floorSpotTexture, dustGeo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const levels = computeStageLighting(scrollProgressRef.current);

    if (spotRef.current) {
      spotRef.current.intensity = THREE.MathUtils.damp(
        spotRef.current.intensity,
        levels.spotlightIntensity,
        6,
        dt
      );
    }
    if (rimRef.current) {
      rimRef.current.intensity = THREE.MathUtils.damp(
        rimRef.current.intensity,
        levels.rimIntensity,
        6,
        dt
      );
    }
    if (fillRef.current) {
      fillRef.current.intensity = THREE.MathUtils.damp(
        fillRef.current.intensity,
        levels.fillIntensity,
        6,
        dt
      );
    }
    if (kickerRef.current) {
      kickerRef.current.intensity = THREE.MathUtils.damp(
        kickerRef.current.intensity,
        levels.fillIntensity * 0.65,
        6,
        dt
      );
    }
    if (floorGlowRef.current) {
      floorGlowRef.current.opacity = THREE.MathUtils.damp(
        floorGlowRef.current.opacity,
        levels.floorReflectionOpacity,
        6,
        dt
      );
    }
    if (coneRef.current) {
      const targetCone = (levels.spotlightIntensity / 38) * 0.032;
      coneRef.current.opacity = THREE.MathUtils.damp(
        coneRef.current.opacity,
        targetCone,
        6,
        dt
      );
    }
    if (dustRef.current) {
      dustRef.current.rotation.y = state.clock.elapsedTime * 0.018;
    }
    scene.environmentIntensity = THREE.MathUtils.damp(
      scene.environmentIntensity,
      levels.environmentIntensity,
      6,
      dt
    );
  });

  return (
    <>
      <color attach="background" args={['#101112']} />
      <fogExp2 attach="fog" args={['#101112', 0.072]} />

      <hemisphereLight args={['#E8DDC8', '#121315', 0.42]} />

      {/* Soft overhead warm ivory key spotlight */}
      <primitive object={spotTarget} />
      <spotLight
        ref={spotRef}
        color="#EFE5D2"
        position={[1.7, 5.3, 2.3]}
        target={spotTarget}
        angle={Math.PI / 4.2}
        penumbra={0.78}
        distance={16}
        decay={1.4}
        intensity={18}
        castShadow={!isSoftwareGl && !isMobile}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />

      {/* Subtle volumetric studio overhead cone */}
      <mesh position={[0, 2.75, 0]}>
        <cylinderGeometry args={[0.55, 2.35, 5.5, 40, 1, true]} />
        <meshBasicMaterial
          ref={coneRef}
          color="#E8DDC8"
          transparent
          opacity={0.02}
          side={THREE.BackSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Subtle olive-green architectural rim light */}
      <primitive object={rimTarget} />
      <spotLight
        ref={rimRef}
        color="#92966e"
        position={[-3.2, 2.9, -2.6]}
        target={rimTarget}
        angle={Math.PI / 3}
        penumbra={0.85}
        distance={15}
        decay={1.3}
        intensity={16}
      />

      {/* Cool slate right-rear kicker for realistic chrome/leather edge separation */}
      <directionalLight
        ref={kickerRef}
        color="#b8c4d4"
        position={[3.4, 2.4, -2.8]}
        intensity={0.65}
      />

      {/* Soft warm fill light for quilted leather definition */}
      <directionalLight
        ref={fillRef}
        color="#E8DDC8"
        position={[-2.4, 2.1, 3.6]}
        intensity={0.8}
      />

      {/* Floating ambient studio dust motes */}
      <points ref={dustRef} geometry={dustGeo}>
        <pointsMaterial
          color="#E8DDC8"
          size={0.016}
          transparent
          opacity={0.28}
          sizeAttenuation
          depthWrite={false}
        />
      </points>

      {/* Architectural beveled obsidian podium beneath the barber chair */}
      <group position={[0, -0.022, 0]}>
        <mesh receiveShadow={!isSoftwareGl}>
          <cylinderGeometry args={[1.08, 1.15, 0.044, 64]} />
          <meshStandardMaterial color="#151618" roughness={0.32} metalness={0.62} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.023, 0]}>
          <torusGeometry args={[1.08, 0.006, 10, 64]} />
          <meshStandardMaterial color="#77795B" metalness={0.78} roughness={0.24} />
        </mesh>
      </group>

      {/* Glossy Obsidian Clearcoat Floor (Single-Pass PBR, Zero Extra FBO Risk) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.044, 0]} receiveShadow={!isSoftwareGl}>
        <circleGeometry args={[10, 64]} />
        <meshPhysicalMaterial
          color="#121315"
          roughness={0.26}
          metalness={0.62}
          clearcoat={0.88}
          clearcoatRoughness={0.14}
          envMapIntensity={1.15}
        />
      </mesh>

      {/* Grounding Contact Shadow & Subtle Olive Reflection Pool */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <planeGeometry args={[4.4, 4.4]} />
        <meshBasicMaterial
          ref={floorGlowRef}
          map={floorSpotTexture}
          transparent
          opacity={0.75}
          depthWrite={false}
        />
      </mesh>

      {/* Architectural outer calibration floor inlay */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.038, 0]}>
        <ringGeometry args={[1.42, 1.435, 72]} />
        <meshBasicMaterial color="#77795B" transparent opacity={0.3} depthWrite={false} />
      </mesh>
    </>
  );
};
