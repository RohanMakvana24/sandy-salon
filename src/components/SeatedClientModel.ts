import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export interface SeatedClientRig {
  lowerBodyGroup: THREE.Group;
  upperBodyGroup: THREE.Group;
  chestBreathGroup: THREE.Group;
  headGroup: THREE.Group;
  updatePose: (params: {
    reclineAngle: number;
    elapsed: number;
    pointerX: number;
    pointerY: number;
    reducedMotion: boolean;
  }) => void;
  dispose: () => void;
}

/**
 * Rotates `bone` in world space so the vector from `bone` to `childBone`
 * aligns with `targetWorldDir`.
 */
function aimBoneWorld(
  root: THREE.Object3D,
  bone: THREE.Object3D | undefined,
  childBone: THREE.Object3D | undefined,
  targetWorldDir: THREE.Vector3
): void {
  if (!bone || !childBone) return;
  root.updateMatrixWorld(true);

  const p0 = new THREE.Vector3();
  const p1 = new THREE.Vector3();
  bone.getWorldPosition(p0);
  childBone.getWorldPosition(p1);

  const curDir = p1.sub(p0);
  if (curDir.lengthSq() < 1e-8) return;
  curDir.normalize();

  const desired = targetWorldDir.clone();
  if (desired.lengthSq() < 1e-8) return;
  desired.normalize();

  const rotWorld = new THREE.Quaternion().setFromUnitVectors(curDir, desired);

  const parentQuat = new THREE.Quaternion();
  if (bone.parent) {
    bone.parent.getWorldQuaternion(parentQuat);
  }
  const boneWorldQuat = new THREE.Quaternion();
  bone.getWorldQuaternion(boneWorldQuat);

  const newWorldQuat = rotWorld.multiply(boneWorldQuat);
  bone.quaternion.copy(parentQuat.invert().multiply(newWorldQuat));
  root.updateMatrixWorld(true);
}

/**
 * Orients `bone` in world space using explicit Y (along-bone) and Z (palm/up) axes.
 */
function orientBoneBasisWorld(
  root: THREE.Object3D,
  bone: THREE.Object3D | undefined,
  yDir: THREE.Vector3,
  zDir: THREE.Vector3
): void {
  if (!bone) return;
  root.updateMatrixWorld(true);

  const y = yDir.clone().normalize();
  const zOrtho = zDir
    .clone()
    .sub(y.clone().multiplyScalar(zDir.dot(y)))
    .normalize();
  const x = new THREE.Vector3().crossVectors(y, zOrtho).normalize();

  const basisMatrix = new THREE.Matrix4().makeBasis(x, y, zOrtho);
  const targetWorldQuat = new THREE.Quaternion().setFromRotationMatrix(basisMatrix);

  const parentQuat = new THREE.Quaternion();
  if (bone.parent) {
    bone.parent.getWorldQuaternion(parentQuat);
  }
  bone.quaternion.copy(parentQuat.invert().multiply(targetWorldQuat));
  root.updateMatrixWorld(true);
}

/**
 * Recolors the embedded suit/footwear/headwear texture on a 2D canvas so garment
 * pixels match Sandy Men's Salon palette (Charcoal-Black, Muted Olive #77795B, Warm Ivory #E8DDC8)
 * while preserving every real fabric wrinkle, button, stitch, and shirt collar.
 */
function recolorGarmentTextureToBrandPalette(
  origTex: THREE.Texture,
  mode: 'top' | 'bottom' | 'footwear' | 'headwear',
  maxAnisotropy: number
): THREE.CanvasTexture | null {
  const img = origTex.image as HTMLImageElement | HTMLCanvasElement | ImageBitmap | undefined;
  if (!img || !('width' in img) || img.width === 0) return null;

  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(img as CanvasImageSource, 0, 0);
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

    if (mode === 'headwear') {
      // Muted Olive Fedora Hat with deep espresso-charcoal hatband/hair
      if (g >= r * 0.9 && lum > 0.14) {
        const scale = 0.42 + lum * 0.72;
        data[i] = Math.min(255, Math.floor(118 * scale));
        data[i + 1] = Math.min(255, Math.floor(121 * scale));
        data[i + 2] = Math.min(255, Math.floor(86 * scale));
      } else {
        const v = Math.floor(lum * 42 + 12);
        data[i] = v + 2;
        data[i + 1] = v + 1;
        data[i + 2] = v;
      }
      continue;
    }

    if (mode === 'footwear') {
      // Polished onyx-black leather dress shoes
      const v = Math.floor(lum * 44 + 10);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v + 2;
      continue;
    }

    if (mode === 'bottom') {
      // Tailored charcoal-black wool trousers
      const v = Math.floor(lum * 54 + 16);
      data[i] = v;
      data[i + 1] = v + 1;
      data[i + 2] = v + 3;
      continue;
    }

    // For 'top': distinguish white shirt vs vest vs jacket
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;

    if (lum > 0.78 && sat < 0.16) {
      // Crisp warm ivory dress shirt (#E8DDC8)
      data[i] = Math.min(255, Math.floor(lum * 246));
      data[i + 1] = Math.min(255, Math.floor(lum * 240));
      data[i + 2] = Math.min(255, Math.floor(lum * 230));
    } else if (b > g + 8 && r > g + 25) {
      // Waistcoat / Vest & Bowtie -> Muted Olive Green (#77795B)
      const scale = 0.42 + lum * 0.85;
      data[i] = Math.min(255, Math.floor(124 * scale));
      data[i + 1] = Math.min(255, Math.floor(127 * scale));
      data[i + 2] = Math.min(255, Math.floor(94 * scale));
    } else {
      // Bespoke Charcoal-Black Suit Jacket
      const v = Math.floor(lum * 56 + 15);
      data[i] = v;
      data[i + 1] = v + 1;
      data[i + 2] = v + 2;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const newTex = new THREE.CanvasTexture(canvas);
  newTex.colorSpace = THREE.SRGBColorSpace;
  newTex.flipY = origTex.flipY;
  newTex.wrapS = origTex.wrapS;
  newTex.wrapT = origTex.wrapT;
  newTex.anisotropy = maxAnisotropy;
  newTex.needsUpdate = true;
  return newTex;
}

const POSE_BONE_NAMES = [
  'Hips',
  'Spine',
  'Spine1',
  'Spine2',
  'Neck',
  'Head',
  'LeftShoulder',
  'LeftArm',
  'LeftForeArm',
  'LeftHand',
  'LeftHandThumb1',
  'LeftHandThumb2',
  'LeftHandThumb3',
  'LeftHandIndex1',
  'LeftHandIndex2',
  'LeftHandIndex3',
  'LeftHandMiddle1',
  'LeftHandMiddle2',
  'LeftHandMiddle3',
  'LeftHandRing1',
  'LeftHandRing2',
  'LeftHandRing3',
  'LeftHandPinky1',
  'LeftHandPinky2',
  'LeftHandPinky3',
  'RightShoulder',
  'RightArm',
  'RightForeArm',
  'RightHand',
  'RightHandThumb1',
  'RightHandThumb2',
  'RightHandThumb3',
  'RightHandIndex1',
  'RightHandIndex2',
  'RightHandIndex3',
  'RightHandMiddle1',
  'RightHandMiddle2',
  'RightHandMiddle3',
  'RightHandRing1',
  'RightHandRing2',
  'RightHandRing3',
  'RightHandPinky1',
  'RightHandPinky2',
  'RightHandPinky3',
  'LeftUpLeg',
  'LeftLeg',
  'LeftFoot',
  'LeftToeBase',
  'RightUpLeg',
  'RightLeg',
  'RightFoot',
  'RightToeBase',
] as const;

/**
 * Loads the real rigged 3D gentleman model (/models/readyplayer.glb),
 * styles his bespoke suit in Sandy Men's Salon brand colors,
 * and poses his humanoid skeleton cleanly inside the barber chair across all presets.
 */
export function createSeatedClientRig(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  onModelLoaded?: () => void
): SeatedClientRig {
  const lowerBodyGroup = new THREE.Group();
  const upperBodyGroup = new THREE.Group();
  const chestBreathGroup = new THREE.Group();
  const headGroup = new THREE.Group();

  const customTextures: THREE.Texture[] = [];

  let loadedScene: THREE.Group | null = null;
  const bones = new Map<string, THREE.Object3D>();
  const restQuats = new Map<string, THREE.Quaternion>();
  let baseHeadQuat: THREE.Quaternion | null = null;
  let lastSolvedRecline = -999;
  let isDisposed = false;

  const solveFullSeatedPose = (reclineAngle: number) => {
    if (!loadedScene) return;

    // Reset posed bones to bind/rest quaternions before solving
    for (const [name, q] of restQuats.entries()) {
      const b = bones.get(name);
      if (b) b.quaternion.copy(q);
    }

    const extraRecline = Math.max(-0.1, reclineAngle - 0.18);

    const hips = bones.get('Hips');
    const spine = bones.get('Spine');
    const spine1 = bones.get('Spine1');
    const spine2 = bones.get('Spine2');
    const neck = bones.get('Neck');
    const head = bones.get('Head');

    // Align hips & torso with backrest cushion across Signature (0.18) -> Royal Recline (0.52)
    if (hips) hips.rotateX(-0.14 - extraRecline * 0.16);
    if (spine) spine.rotateX(-0.04 - extraRecline * 0.26);
    if (spine1) spine1.rotateX(-0.04 - extraRecline * 0.26);
    if (spine2) spine2.rotateX(-0.02 - extraRecline * 0.22);
    if (neck) neck.rotateX(0.14 + extraRecline * 0.22);
    if (head) head.rotateX(0.05 + extraRecline * 0.12);

    // Legs & feet planted squarely on the chrome footrest tread
    aimBoneWorld(
      loadedScene,
      bones.get('LeftUpLeg'),
      bones.get('LeftLeg'),
      new THREE.Vector3(0.08, -0.09, 0.99)
    );
    aimBoneWorld(
      loadedScene,
      bones.get('RightUpLeg'),
      bones.get('RightLeg'),
      new THREE.Vector3(-0.08, -0.09, 0.99)
    );
    aimBoneWorld(
      loadedScene,
      bones.get('LeftLeg'),
      bones.get('LeftFoot'),
      new THREE.Vector3(0.01, -0.93, 0.37)
    );
    aimBoneWorld(
      loadedScene,
      bones.get('RightLeg'),
      bones.get('RightFoot'),
      new THREE.Vector3(-0.01, -0.93, 0.37)
    );

    // Align both dress shoes flat with the slight tilt of the chrome footrest
    orientBoneBasisWorld(
      loadedScene,
      bones.get('LeftFoot'),
      new THREE.Vector3(0.04, -0.08, 0.995),
      new THREE.Vector3(0, 0.995, 0.08)
    );
    orientBoneBasisWorld(
      loadedScene,
      bones.get('RightFoot'),
      new THREE.Vector3(-0.04, -0.08, 0.995),
      new THREE.Vector3(0, 0.995, 0.08)
    );

    // Slightly widen shoulder abduction so elbows sit centered over the armrests (x = ±0.54)
    aimBoneWorld(
      loadedScene,
      bones.get('LeftShoulder'),
      bones.get('LeftArm'),
      new THREE.Vector3(0.97, -0.10, 0.14)
    );
    aimBoneWorld(
      loadedScene,
      bones.get('RightShoulder'),
      bones.get('RightArm'),
      new THREE.Vector3(-0.97, -0.10, 0.14)
    );

    loadedScene.updateMatrixWorld(true);

    // Aim upper arms so elbows rest flush on the padded leather armrests (y_top = 1.2325)
    const elbowZ = -0.05 - extraRecline * 0.16;
    const elbowTargetL = new THREE.Vector3(0.515, 1.278, elbowZ);
    const elbowTargetR = new THREE.Vector3(-0.515, 1.278, elbowZ);

    const armPosL = new THREE.Vector3();
    const armPosR = new THREE.Vector3();
    bones.get('LeftArm')?.getWorldPosition(armPosL);
    bones.get('RightArm')?.getWorldPosition(armPosR);

    aimBoneWorld(
      loadedScene,
      bones.get('LeftArm'),
      bones.get('LeftForeArm'),
      elbowTargetL.sub(armPosL)
    );
    aimBoneWorld(
      loadedScene,
      bones.get('RightArm'),
      bones.get('RightForeArm'),
      elbowTargetR.sub(armPosR)
    );

    // Aim forearms forward along the armrests so wrists stay centered on top (x = ±0.54, y = 1.270)
    const wristZ = 0.25 - extraRecline * 0.04;
    const wristTargetL = new THREE.Vector3(0.54, 1.270, wristZ);
    const wristTargetR = new THREE.Vector3(-0.54, 1.270, wristZ);

    const forearmPosL = new THREE.Vector3();
    const forearmPosR = new THREE.Vector3();
    bones.get('LeftForeArm')?.getWorldPosition(forearmPosL);
    bones.get('RightForeArm')?.getWorldPosition(forearmPosR);

    aimBoneWorld(
      loadedScene,
      bones.get('LeftForeArm'),
      bones.get('LeftHand'),
      wristTargetL.sub(forearmPosL)
    );
    aimBoneWorld(
      loadedScene,
      bones.get('RightForeArm'),
      bones.get('RightHand'),
      wristTargetR.sub(forearmPosR)
    );

    // Orient both hands palm-down onto the leather armrest surface without unnatural wrist twists
    orientBoneBasisWorld(
      loadedScene,
      bones.get('LeftHand'),
      new THREE.Vector3(0.01, -0.01, 0.9999),
      new THREE.Vector3(-0.14, -0.99, -0.01)
    );
    orientBoneBasisWorld(
      loadedScene,
      bones.get('RightHand'),
      new THREE.Vector3(-0.01, -0.01, 0.9999),
      new THREE.Vector3(0.14, -0.99, -0.01)
    );

    // Gentle relaxed finger curve resting cleanly atop the front leather pad (no intersection)
    for (const side of ['Left', 'Right'] as const) {
      for (const finger of ['Index', 'Middle', 'Ring', 'Pinky'] as const) {
        bones.get(`${side}Hand${finger}1`)?.rotateX(0.09);
        bones.get(`${side}Hand${finger}2`)?.rotateX(0.15);
        bones.get(`${side}Hand${finger}3`)?.rotateX(0.10);
      }
      bones.get(`${side}HandThumb1`)?.rotateX(0.06);
      bones.get(`${side}HandThumb2`)?.rotateX(0.10);
    }

    loadedScene.updateMatrixWorld(true);

    if (head) {
      baseHeadQuat = head.quaternion.clone();
    }
    lastSolvedRecline = reclineAngle;
  };

  const loader = new GLTFLoader();
  loader.load(
    '/models/readyplayer.glb',
    (gltf) => {
      if (isDisposed) return;

      const model = gltf.scene;
      loadedScene = model;

      const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

      model.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.frustumCulled = false;
          if (!isSoftwareGl) {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
          }

          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (!mat) return;

          if (mat.name === 'Wolf3D_Headwear' && mat.map) {
            const recolored = recolorGarmentTextureToBrandPalette(
              mat.map,
              'headwear',
              maxAnisotropy
            );
            if (recolored) {
              customTextures.push(recolored);
              mat.map = recolored;
            }
          } else if (mat.name === 'Wolf3D_Beard') {
            mat.color.setHex(0x231d19);
            mat.roughness = 0.5;
          } else if (mat.name === 'Wolf3D_Outfit_Top' && mat.map) {
            const recolored = recolorGarmentTextureToBrandPalette(
              mat.map,
              'top',
              maxAnisotropy
            );
            if (recolored) {
              customTextures.push(recolored);
              mat.map = recolored;
            }
          } else if (mat.name === 'Wolf3D_Outfit_Bottom' && mat.map) {
            const recolored = recolorGarmentTextureToBrandPalette(
              mat.map,
              'bottom',
              maxAnisotropy
            );
            if (recolored) {
              customTextures.push(recolored);
              mat.map = recolored;
            }
          } else if (mat.name === 'Wolf3D_Outfit_Footwear' && mat.map) {
            const recolored = recolorGarmentTextureToBrandPalette(
              mat.map,
              'footwear',
              maxAnisotropy
            );
            if (recolored) {
              customTextures.push(recolored);
              mat.map = recolored;
            }
            mat.roughness = 0.24;
            mat.metalness = 0.12;
          }

          if (mat.map) mat.map.anisotropy = maxAnisotropy;
          if (mat.normalMap) mat.normalMap.anisotropy = maxAnisotropy;
          if (mat.roughnessMap) mat.roughnessMap.anisotropy = maxAnisotropy;
          mat.needsUpdate = true;
        }
      });

      // Scale & seat the gentleman cleanly onto the seat cushion (top y = 0.89)
      model.scale.setScalar(1.24);
      model.position.set(0, -0.36, -0.06);

      for (const boneName of POSE_BONE_NAMES) {
        const node = model.getObjectByName(boneName);
        if (node) {
          bones.set(boneName, node);
          restQuats.set(boneName, node.quaternion.clone());
        }
      }

      solveFullSeatedPose(0.18);
      lowerBodyGroup.add(model);

      if (onModelLoaded) {
        onModelLoaded();
      }
    },
    undefined,
    () => {
      // Fallback handled gracefully if asset fails
    }
  );

  const updatePose: SeatedClientRig['updatePose'] = ({
    reclineAngle,
    elapsed,
    pointerX,
    pointerY,
    reducedMotion,
  }) => {
    if (!loadedScene) return;

    if (Math.abs(reclineAngle - lastSolvedRecline) > 0.0015) {
      solveFullSeatedPose(reclineAngle);
    }

    const headBone = bones.get('Head');
    const spine2Bone = bones.get('Spine2');

    if (!reducedMotion) {
      const breathWave = Math.sin(elapsed * 2.0);
      chestBreathGroup.scale.set(
        1 + breathWave * 0.006,
        1 + breathWave * 0.004,
        1 + breathWave * 0.016
      );
      if (spine2Bone) {
        spine2Bone.scale.set(
          chestBreathGroup.scale.x,
          chestBreathGroup.scale.y,
          chestBreathGroup.scale.z
        );
      }

      const yaw = pointerX * 0.14 + Math.sin(elapsed * 0.85) * 0.025;
      const pitch = 0.02 - (reclineAngle - 0.18) * 0.18 - pointerY * 0.06;
      headGroup.rotation.set(pitch, yaw, 0);

      if (headBone && baseHeadQuat) {
        const eulerOffset = new THREE.Euler(pitch * 0.65, yaw * 0.85, 0, 'YXZ');
        const qOffset = new THREE.Quaternion().setFromEuler(eulerOffset);
        headBone.quaternion.copy(baseHeadQuat).multiply(qOffset);
      }
    } else if (headBone && baseHeadQuat) {
      headBone.quaternion.copy(baseHeadQuat);
    }
  };

  return {
    lowerBodyGroup,
    upperBodyGroup,
    chestBreathGroup,
    headGroup,
    updatePose,
    dispose: () => {
      isDisposed = true;
      customTextures.forEach((t) => t.dispose());
      if (loadedScene) {
        loadedScene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            m.geometry?.dispose();
            if (Array.isArray(m.material)) {
              m.material.forEach((mat) => mat.dispose());
            } else {
              m.material?.dispose();
            }
          }
        });
      }
    },
  };
}
