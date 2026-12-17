import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

export interface ReviewOrbitProps {
  scrollProgressRef: React.MutableRefObject<number>;
  isMobile: boolean;
}

/**
 * Renders the subtle architectural 3D elliptical floor track around the barber chair
 * during Stages 03-05. HTML review card projection is handled reliably in the
 * host experience layer so cards remain responsive even if WebGL pauses.
 */
export const ReviewOrbit: React.FC<ReviewOrbitProps> = ({
  scrollProgressRef,
  isMobile,
}) => {
  const orbitRingRef = useRef<THREE.Mesh | null>(null);

  const ellipticalCurvePts = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const rx = isMobile ? 1.65 : 2.58;
    const rz = isMobile ? 1.45 : 2.02;
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * rx, -0.025, Math.sin(a) * rz));
    }
    return pts;
  }, [isMobile]);

  const orbitTrackGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(ellipticalCurvePts, true);
    return new THREE.TubeGeometry(curve, 72, 0.004, 6, true);
  }, [ellipticalCurvePts]);

  useEffect(() => {
    return () => {
      orbitTrackGeo.dispose();
    };
  }, [orbitTrackGeo]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const p = scrollProgressRef.current;

    if (orbitRingRef.current) {
      const ringAlpha =
        p > 0.25 && p < 0.92
          ? Math.min(1, (p - 0.25) / 0.1) * (1 - Math.max(0, (p - 0.82) / 0.1))
          : 0;
      const mat = orbitRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, ringAlpha * 0.26, 6, dt);
    }
  });

  return (
    <mesh ref={orbitRingRef} geometry={orbitTrackGeo}>
      <meshBasicMaterial color="#77795B" transparent opacity={0} depthWrite={false} />
    </mesh>
  );
};
