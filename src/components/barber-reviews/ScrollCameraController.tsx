import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { computeStageCameraPose } from '../../utils/barberReviewChoreography';

export interface ScrollCameraControllerProps {
  scrollProgressRef: React.MutableRefObject<number>;
  isMobile: boolean;
  prefersReducedMotion: boolean;
}

const _lookTarget = new THREE.Vector3(0, 0.94, 0);

export const ScrollCameraController: React.FC<ScrollCameraControllerProps> = ({
  scrollProgressRef,
  isMobile,
  prefersReducedMotion,
}) => {
  const { camera } = useThree();
  const initializedRef = useRef(false);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const pose = computeStageCameraPose(scrollProgressRef.current, isMobile);
    const dampSpeed = prefersReducedMotion ? 24 : 6.2;

    if (!initializedRef.current) {
      camera.position.set(pose.position[0], pose.position[1], pose.position[2]);
      _lookTarget.set(pose.target[0], pose.target[1], pose.target[2]);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = pose.fov;
        camera.updateProjectionMatrix();
      }
      camera.lookAt(_lookTarget);
      initializedRef.current = true;
      return;
    }

    camera.position.x = THREE.MathUtils.damp(
      camera.position.x,
      pose.position[0],
      dampSpeed,
      dt
    );
    camera.position.y = THREE.MathUtils.damp(
      camera.position.y,
      pose.position[1],
      dampSpeed,
      dt
    );
    camera.position.z = THREE.MathUtils.damp(
      camera.position.z,
      pose.position[2],
      dampSpeed,
      dt
    );

    _lookTarget.x = THREE.MathUtils.damp(_lookTarget.x, pose.target[0], dampSpeed, dt);
    _lookTarget.y = THREE.MathUtils.damp(_lookTarget.y, pose.target[1], dampSpeed, dt);
    _lookTarget.z = THREE.MathUtils.damp(_lookTarget.z, pose.target[2], dampSpeed, dt);

    if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - pose.fov) > 0.05) {
      camera.fov = THREE.MathUtils.damp(camera.fov, pose.fov, dampSpeed, dt);
      camera.updateProjectionMatrix();
    }

    camera.lookAt(_lookTarget);
  });

  return null;
};
