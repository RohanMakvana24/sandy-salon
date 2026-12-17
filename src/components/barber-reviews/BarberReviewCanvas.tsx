import React from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { BarberChairModel } from './BarberChairModel';
import { ReviewSceneLighting } from './ReviewSceneLighting';
import { ScrollCameraController } from './ScrollCameraController';
import { ReviewOrbit } from './ReviewOrbit';

export interface BarberReviewCanvasProps {
  scrollProgressRef: React.MutableRefObject<number>;
  isMobile: boolean;
  isSoftwareGl: boolean;
  prefersReducedMotion: boolean;
  isActive: boolean;
  onContextLost: () => void;
}

export const BarberReviewCanvas: React.FC<BarberReviewCanvasProps> = ({
  scrollProgressRef,
  isMobile,
  isSoftwareGl,
  prefersReducedMotion,
  isActive,
  onContextLost,
}) => {
  const maxDpr: [number, number] | number = isSoftwareGl
    ? 1
    : isMobile
    ? [1, 1.35]
    : [1, 1.75];

  return (
    <Canvas
      dpr={maxDpr}
      shadows={!isSoftwareGl && !isMobile}
      frameloop={isActive ? 'always' : 'demand'}
      camera={{
        position: [0, 1.92, isMobile ? 7.35 : 6.2],
        fov: isMobile ? 42 : 35,
        near: 0.1,
        far: 45,
      }}
      gl={{
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.15,
      }}
      onCreated={({ gl }) => {
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.domElement.addEventListener(
          'webglcontextlost',
          (e) => {
            e.preventDefault();
            onContextLost();
          },
          { passive: false }
        );
      }}
      className="w-full h-full block"
    >
      <ReviewSceneLighting
        scrollProgressRef={scrollProgressRef}
        isSoftwareGl={isSoftwareGl}
        isMobile={isMobile}
      />

      <BarberChairModel
        scrollProgressRef={scrollProgressRef}
        isSoftwareGl={isSoftwareGl}
      />

      <ScrollCameraController
        scrollProgressRef={scrollProgressRef}
        isMobile={isMobile}
        prefersReducedMotion={prefersReducedMotion}
      />

      <ReviewOrbit
        scrollProgressRef={scrollProgressRef}
        isMobile={isMobile}
      />
    </Canvas>
  );
};

export default BarberReviewCanvas;
