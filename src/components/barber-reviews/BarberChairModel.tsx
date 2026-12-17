import React, { Component, Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { computeStageChairPose } from '../../utils/barberReviewChoreography';

/**
 * Expected path for replacing the procedural chair with a production GLB asset.
 * Drop a valid file at `/public/models/barber-chair.glb` and pass `enableGlbModel`.
 */
export const BARBER_CHAIR_GLB_PATH = '/models/barber-chair.glb';

export interface BarberChairModelProps {
  scrollProgressRef: React.MutableRefObject<number>;
  isSoftwareGl: boolean;
  /** Opt-in flag when `/public/models/barber-chair.glb` has been added to `/public/models/`. */
  enableGlbModel?: boolean;
  glbModelPath?: string;
}

function createLeatherTextures(maxAnisotropy: number): {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  if (aCtx && bCtx && rCtx) {
    aCtx.fillStyle = '#141517';
    aCtx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#d6d6d6';
    bCtx.fillRect(0, 0, size, size);

    rCtx.fillStyle = '#707070';
    rCtx.fillRect(0, 0, size, size);

    // Deterministic full-grain pebble leather micro-texture
    let seed = 137;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < 5400; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 0.8 + rand() * 1.9;
      const shade = Math.floor(175 + rand() * 58);
      bCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
      bCtx.beginPath();
      bCtx.arc(x, y, r, 0, Math.PI * 2);
      bCtx.fill();

      const rShade = Math.floor(95 + rand() * 45);
      rCtx.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
      rCtx.beginPath();
      rCtx.arc(x, y, r * 1.1, 0, Math.PI * 2);
      rCtx.fill();
    }

    // Bespoke diamond quilting channels
    const step = 64;
    bCtx.strokeStyle = '#303030';
    bCtx.lineWidth = 4.5;
    aCtx.strokeStyle = '#0c0d0e';
    aCtx.lineWidth = 2.5;
    rCtx.strokeStyle = '#c8c8c8';
    rCtx.lineWidth = 4;

    for (let offset = -size; offset <= size * 2; offset += step) {
      bCtx.beginPath();
      bCtx.moveTo(offset, 0);
      bCtx.lineTo(offset + size, size);
      bCtx.stroke();

      aCtx.beginPath();
      aCtx.moveTo(offset, 0);
      aCtx.lineTo(offset + size, size);
      aCtx.stroke();

      rCtx.beginPath();
      rCtx.moveTo(offset, 0);
      rCtx.lineTo(offset + size, size);
      rCtx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(offset, size);
      bCtx.lineTo(offset + size, 0);
      bCtx.stroke();

      aCtx.beginPath();
      aCtx.moveTo(offset, size);
      aCtx.lineTo(offset + size, 0);
      aCtx.stroke();

      rCtx.beginPath();
      rCtx.moveTo(offset, size);
      rCtx.lineTo(offset + size, 0);
      rCtx.stroke();
    }

    // Subtle olive-champagne double saddle stitching
    aCtx.strokeStyle = 'rgba(155, 158, 122, 0.34)';
    aCtx.lineWidth = 1;
    aCtx.setLineDash([3.5, 4]);
    for (let offset = -size; offset <= size * 2; offset += step) {
      aCtx.beginPath();
      aCtx.moveTo(offset + 3, 0);
      aCtx.lineTo(offset + size + 3, size);
      aCtx.stroke();
    }
    aCtx.setLineDash([]);
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.repeat.set(2.5, 2.5);
  albedoMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2.5, 2.5);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2.5, 2.5);
  roughnessMap.anisotropy = maxAnisotropy;

  return { albedoMap, bumpMap, roughnessMap };
}

function createRoundedBox(
  width: number,
  height: number,
  depth: number,
  radius: number,
  bevelThickness = 0.024
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const w = width / 2 - radius;
  const h = height / 2 - radius;

  shape.moveTo(-w, -height / 2);
  shape.lineTo(w, -height / 2);
  shape.quadraticCurveTo(width / 2, -height / 2, width / 2, -h);
  shape.lineTo(width / 2, h);
  shape.quadraticCurveTo(width / 2, height / 2, w, height / 2);
  shape.lineTo(-w, height / 2);
  shape.quadraticCurveTo(-width / 2, height / 2, -width / 2, h);
  shape.lineTo(-width / 2, -h);
  shape.quadraticCurveTo(-width / 2, -height / 2, -w, -height / 2);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, depth - bevelThickness * 2),
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: radius * 0.65,
    bevelThickness,
    curveSegments: 14,
  });
  geo.center();
  return geo;
}

class GlbErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

const GlbBarberChairAsset: React.FC<{
  modelPath: string;
  isSoftwareGl: boolean;
}> = ({ modelPath, isSoftwareGl }) => {
  const gltf = useGLTF(modelPath);
  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const targetHeight = 1.65;
    const scaleFactor = size.y > 0 ? targetHeight / size.y : 1;

    clone.scale.setScalar(scaleFactor);
    clone.position.set(
      -center.x * scaleFactor,
      -box.min.y * scaleFactor,
      -center.z * scaleFactor
    );

    clone.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh;
        mesh.castShadow = !isSoftwareGl;
        mesh.receiveShadow = !isSoftwareGl;
      }
    });
    return clone;
  }, [gltf.scene, isSoftwareGl]);

  return <primitive object={clonedScene} />;
};

const ProceduralLuxuryBarberChair: React.FC<{
  isSoftwareGl: boolean;
  reclinePivotRef: React.MutableRefObject<THREE.Group | null>;
}> = ({ isSoftwareGl, reclinePivotRef }) => {
  const { gl } = useThree();
  const maxAnisotropy = useMemo(
    () => Math.min(8, gl.capabilities.getMaxAnisotropy()),
    [gl]
  );

  const assets = useMemo(() => {
    const { albedoMap, bumpMap, roughnessMap } = createLeatherTextures(maxAnisotropy);

    const quiltedLeatherMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: albedoMap,
      bumpMap,
      bumpScale: 0.019,
      roughnessMap,
      roughness: 0.44,
      metalness: 0.05,
      clearcoat: 0.28,
      clearcoatRoughness: 0.36,
    });

    const smoothLeatherMat = new THREE.MeshPhysicalMaterial({
      color: 0x151618,
      bumpMap,
      bumpScale: 0.006,
      roughness: 0.35,
      metalness: 0.08,
      clearcoat: 0.38,
      clearcoatRoughness: 0.28,
    });

    const brushedChromeMat = new THREE.MeshPhysicalMaterial({
      color: 0xebe4d8,
      metalness: 0.97,
      roughness: 0.13,
      anisotropy: 0.65,
      clearcoat: 0.5,
      clearcoatRoughness: 0.08,
    });

    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x1b1d1f,
      metalness: 0.86,
      roughness: 0.26,
    });

    const oliveMetalMat = new THREE.MeshPhysicalMaterial({
      color: 0x77795b,
      metalness: 0.68,
      roughness: 0.28,
      clearcoat: 0.3,
      clearcoatRoughness: 0.25,
    });

    const champagneBrassMat = new THREE.MeshStandardMaterial({
      color: 0xdcccb0,
      metalness: 0.92,
      roughness: 0.18,
    });

    const basePoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.7, 0.0),
      new THREE.Vector2(0.7, 0.024),
      new THREE.Vector2(0.64, 0.056),
      new THREE.Vector2(0.43, 0.115),
      new THREE.Vector2(0.22, 0.165),
      new THREE.Vector2(0.16, 0.235),
      new THREE.Vector2(0.145, 0.255),
      new THREE.Vector2(0.0, 0.255),
    ];

    const geos = {
      basePlate: new THREE.LatheGeometry(basePoints, 56),
      gasket: new THREE.TorusGeometry(0.695, 0.018, 12, 56),
      baseRing: new THREE.TorusGeometry(0.43, 0.012, 12, 56),
      baseCollar: new THREE.CylinderGeometry(0.155, 0.165, 0.045, 36),
      outerCol: new THREE.CylinderGeometry(0.125, 0.138, 0.34, 36),
      innerPiston: new THREE.CylinderGeometry(0.085, 0.085, 0.34, 36),
      pumpRod: new THREE.CylinderGeometry(0.016, 0.016, 0.44, 16),
      pumpPedal: new THREE.CylinderGeometry(0.046, 0.046, 0.12, 24),
      yoke: createRoundedBox(0.7, 0.11, 0.64, 0.04, 0.02),
      caliperBracket: createRoundedBox(0.055, 0.24, 0.14, 0.02, 0.01),
      mainSeat: createRoundedBox(0.84, 0.16, 0.78, 0.07, 0.035),
      thighBolster: createRoundedBox(0.145, 0.195, 0.77, 0.055, 0.025),
      seatWelt: createRoundedBox(0.96, 0.022, 0.81, 0.04, 0.01),
      rearPillar: new THREE.CylinderGeometry(0.032, 0.038, 0.42, 24),
      frontPillar: new THREE.CylinderGeometry(0.034, 0.042, 0.4, 24),
      sidePlate: createRoundedBox(0.058, 0.135, 0.7, 0.03, 0.015),
      sideInlay: createRoundedBox(0.064, 0.04, 0.46, 0.015, 0.008),
      armPad: createRoundedBox(0.15, 0.085, 0.75, 0.042, 0.022),
      knuckle: new THREE.SphereGeometry(0.06, 24, 24),
      stud: new THREE.CylinderGeometry(0.022, 0.022, 0.1, 20),
      leverShaft: new THREE.CylinderGeometry(0.012, 0.012, 0.3, 16),
      leverKnob: new THREE.SphereGeometry(0.03, 20, 20),
      rearShell: createRoundedBox(0.87, 0.87, 0.11, 0.09, 0.025),
      backOliveFrame: createRoundedBox(0.9, 0.89, 0.06, 0.09, 0.015),
      backCushion: createRoundedBox(0.8, 0.82, 0.14, 0.08, 0.035),
      backRib: createRoundedBox(0.72, 0.145, 0.078, 0.04, 0.022),
      backBar: new THREE.CylinderGeometry(0.026, 0.032, 0.8, 24),
      bushing: new THREE.CylinderGeometry(0.025, 0.029, 0.044, 24),
      headRod: new THREE.CylinderGeometry(0.014, 0.014, 0.22, 16),
      headPillow: createRoundedBox(0.51, 0.21, 0.135, 0.06, 0.03),
      headBand: createRoundedBox(0.525, 0.032, 0.142, 0.02, 0.008),
      calfStrut: new THREE.CylinderGeometry(0.022, 0.02, 0.68, 20),
      calfPad: createRoundedBox(0.68, 0.26, 0.09, 0.04, 0.022),
      footplate: createRoundedBox(0.7, 0.044, 0.35, 0.04, 0.012),
      footTrim: createRoundedBox(0.72, 0.018, 0.365, 0.04, 0.006),
      tread: new THREE.BoxGeometry(0.54, 0.012, 0.024),
      frontPeg: new THREE.CylinderGeometry(0.018, 0.028, 0.14, 20),
    };

    return {
      albedoMap,
      bumpMap,
      roughnessMap,
      mats: {
        quiltedLeatherMat,
        smoothLeatherMat,
        brushedChromeMat,
        darkSteelMat,
        oliveMetalMat,
        champagneBrassMat,
      },
      geos,
    };
  }, [maxAnisotropy]);

  useEffect(() => {
    return () => {
      assets.albedoMap.dispose();
      assets.bumpMap.dispose();
      assets.roughnessMap.dispose();
      Object.values(assets.mats).forEach((m) => m.dispose());
      Object.values(assets.geos).forEach((g) => g.dispose());
    };
  }, [assets]);

  const cast = !isSoftwareGl;
  const recv = !isSoftwareGl;
  const { geos, mats } = assets;

  return (
    <group>
      {/* 1. Hydraulic Chrome Base & Pump Assembly (Grounded at y = 0) */}
      <mesh geometry={geos.basePlate} material={mats.brushedChromeMat} castShadow={cast} receiveShadow={recv} />
      <mesh geometry={geos.gasket} material={mats.darkSteelMat} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.018, 0]} />
      <mesh geometry={geos.baseRing} material={mats.oliveMetalMat} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.116, 0]} />
      <mesh geometry={geos.baseCollar} material={mats.champagneBrassMat} position={[0, 0.24, 0]} />
      <mesh geometry={geos.outerCol} material={mats.darkSteelMat} position={[0, 0.36, 0]} castShadow={cast} receiveShadow={recv} />
      <mesh geometry={geos.innerPiston} material={mats.brushedChromeMat} position={[0, 0.56, 0]} castShadow={cast} receiveShadow={recv} />

      <mesh
        geometry={geos.pumpRod}
        material={mats.brushedChromeMat}
        position={[-0.24, 0.31, -0.18]}
        rotation={[0, -0.55, Math.PI / 3.1]}
        castShadow={cast}
      />
      <mesh
        geometry={geos.pumpPedal}
        material={mats.oliveMetalMat}
        position={[-0.39, 0.22, -0.29]}
        rotation={[Math.PI / 2, 0, -0.55]}
        castShadow={cast}
      />
      <mesh geometry={geos.yoke} material={mats.darkSteelMat} position={[0, 0.69, -0.02]} castShadow={cast} receiveShadow={recv} />

      {/* 2. Quilted Black Leather Seat Cushion & Side Bolsters */}
      <group position={[0, 0.81, 0.02]}>
        <mesh geometry={geos.mainSeat} material={mats.quiltedLeatherMat} castShadow={cast} receiveShadow={recv} />
        <mesh geometry={geos.thighBolster} material={mats.smoothLeatherMat} position={[-0.41, 0.025, 0]} castShadow={cast} receiveShadow={recv} />
        <mesh geometry={geos.thighBolster} material={mats.smoothLeatherMat} position={[0.41, 0.025, 0]} castShadow={cast} receiveShadow={recv} />
        <mesh geometry={geos.seatWelt} material={mats.oliveMetalMat} position={[0, -0.068, 0]} />
      </group>

      {/* 3. Sculpted Metallic Armrests & Caliper Hinge Brackets */}
      {([-1, 1] as const).map((side) => {
        const x = side * 0.54;
        return (
          <group key={side}>
            <mesh geometry={geos.rearPillar} material={mats.brushedChromeMat} position={[x, 0.98, -0.24]} castShadow={cast} />
            <mesh geometry={geos.frontPillar} material={mats.brushedChromeMat} position={[x, 0.97, 0.25]} rotation={[0.14, 0, 0]} castShadow={cast} />
            <mesh geometry={geos.sidePlate} material={mats.brushedChromeMat} position={[x, 0.8, 0]} castShadow={cast} />
            <mesh geometry={geos.sideInlay} material={mats.oliveMetalMat} position={[x, 0.8, 0]} />
            <mesh geometry={geos.caliperBracket} material={mats.brushedChromeMat} position={[side * 0.43, 0.84, -0.3]} castShadow={cast} />
            <mesh geometry={geos.armPad} material={mats.smoothLeatherMat} position={[x, 1.19, 0.03]} castShadow={cast} receiveShadow={recv} />
            <mesh geometry={geos.knuckle} material={mats.brushedChromeMat} position={[x, 1.165, 0.39]} scale={[1.1, 0.85, 1.3]} castShadow={cast} />
            <mesh geometry={geos.stud} material={mats.champagneBrassMat} position={[x, 1.165, 0.41]} rotation={[0, 0, Math.PI / 2]} />
          </group>
        );
      })}

      {/* Recline Lever */}
      <mesh geometry={geos.leverShaft} material={mats.brushedChromeMat} position={[0.61, 0.92, -0.12]} rotation={[-Math.PI / 5, 0, 0]} castShadow={cast} />
      <mesh geometry={geos.leverKnob} material={mats.oliveMetalMat} position={[0.61, 1.04, -0.21]} castShadow={cast} />

      {/* 4. Articulated Reclining Backrest & Headrest */}
      <group ref={reclinePivotRef} position={[0, 0.88, -0.34]} rotation={[-0.18, 0, 0]}>
        <mesh geometry={geos.rearShell} material={mats.darkSteelMat} position={[0, 0.46, -0.05]} castShadow={cast} receiveShadow={recv} />
        <mesh geometry={geos.backOliveFrame} material={mats.oliveMetalMat} position={[0, 0.46, -0.025]} castShadow={cast} />
        <mesh geometry={geos.backCushion} material={mats.quiltedLeatherMat} position={[0, 0.46, 0.04]} castShadow={cast} receiveShadow={recv} />
        {[0, 1, 2, 3].map((i) => (
          <mesh
            key={i}
            geometry={geos.backRib}
            material={mats.quiltedLeatherMat}
            position={[0, 0.18 + i * 0.185, 0.095]}
            castShadow={cast}
            receiveShadow={recv}
          />
        ))}
        {([-1, 1] as const).map((side) => (
          <mesh
            key={side}
            geometry={geos.backBar}
            material={mats.brushedChromeMat}
            position={[side * 0.445, 0.45, -0.01]}
            castShadow={cast}
          />
        ))}

        {/* Adjustable Headrest */}
        <group position={[0, 0.8, 0.01]}>
          {([-1, 1] as const).map((side) => (
            <group key={side}>
              <mesh geometry={geos.bushing} material={mats.champagneBrassMat} position={[side * 0.16, 0, 0]} />
              <mesh geometry={geos.headRod} material={mats.brushedChromeMat} position={[side * 0.16, 0.1, 0]} castShadow={cast} />
            </group>
          ))}
          <mesh geometry={geos.headPillow} material={mats.smoothLeatherMat} position={[0, 0.22, 0.03]} castShadow={cast} receiveShadow={recv} />
          <mesh geometry={geos.headBand} material={mats.oliveMetalMat} position={[0, 0.22, 0.028]} />
        </group>
      </group>

      {/* 5. Calf Support & Cast-Chrome Footrest */}
      <group position={[0, 0.73, 0.42]}>
        {([-1, 1] as const).map((side) => (
          <mesh
            key={side}
            geometry={geos.calfStrut}
            material={mats.brushedChromeMat}
            position={[side * 0.31, -0.28, 0.16]}
            rotation={[-0.48, 0, 0]}
            castShadow={cast}
          />
        ))}
        <mesh geometry={geos.calfPad} material={mats.quiltedLeatherMat} position={[0, -0.18, 0.12]} rotation={[-0.48, 0, 0]} castShadow={cast} receiveShadow={recv} />
        <mesh geometry={geos.footplate} material={mats.brushedChromeMat} position={[0, -0.58, 0.42]} rotation={[0.08, 0, 0]} castShadow={cast} receiveShadow={recv} />
        <mesh geometry={geos.footTrim} material={mats.darkSteelMat} position={[0, -0.602, 0.42]} rotation={[0.08, 0, 0]} />
        {[-2, -1, 0, 1, 2].map((r) => (
          <mesh
            key={r}
            geometry={geos.tread}
            material={r === 0 ? mats.oliveMetalMat : mats.darkSteelMat}
            position={[0, -0.556 - r * 0.004, 0.42 + r * 0.048]}
            rotation={[0.08, 0, 0]}
          />
        ))}
        <mesh geometry={geos.frontPeg} material={mats.brushedChromeMat} position={[0, -0.66, 0.52]} castShadow={cast} />
      </group>
    </group>
  );
};

export const BarberChairModel: React.FC<BarberChairModelProps> = ({
  scrollProgressRef,
  isSoftwareGl,
  enableGlbModel = false,
  glbModelPath = BARBER_CHAIR_GLB_PATH,
}) => {
  const chairGroupRef = useRef<THREE.Group | null>(null);
  const reclinePivotRef = useRef<THREE.Group | null>(null);
  const smoothedRotY = useRef(-0.32);
  const smoothedRecline = useRef(0.16);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const pose = computeStageChairPose(scrollProgressRef.current);

    smoothedRotY.current = THREE.MathUtils.damp(
      smoothedRotY.current,
      pose.rotationY,
      6.5,
      dt
    );
    smoothedRecline.current = THREE.MathUtils.damp(
      smoothedRecline.current,
      pose.reclineAngle,
      6.5,
      dt
    );

    if (chairGroupRef.current) {
      chairGroupRef.current.rotation.y = smoothedRotY.current;
    }
    if (reclinePivotRef.current) {
      reclinePivotRef.current.rotation.x = -smoothedRecline.current;
    }
  });

  const proceduralFallback = (
    <ProceduralLuxuryBarberChair
      isSoftwareGl={isSoftwareGl}
      reclinePivotRef={reclinePivotRef}
    />
  );

  return (
    <group ref={chairGroupRef} position={[0, 0, 0]}>
      {enableGlbModel ? (
        <GlbErrorBoundary fallback={proceduralFallback}>
          <Suspense fallback={proceduralFallback}>
            <GlbBarberChairAsset modelPath={glbModelPath} isSoftwareGl={isSoftwareGl} />
          </Suspense>
        </GlbErrorBoundary>
      ) : (
        proceduralFallback
      )}
    </group>
  );
};
