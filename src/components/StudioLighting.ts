import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface StudioLightingRig {
  keySpotLight: THREE.SpotLight;
  keySpotTarget: THREE.Object3D;
  oliveRimLight: THREE.SpotLight;
  warmFillLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  haloGlowLight: THREE.PointLight;
  shelfAccentLight: THREE.PointLight;
  poleAccentLight: THREE.PointLight;
  setReveal: (reveal: number) => void;
  dispose: () => void;
}

export function createStudioLighting(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  isMobile: boolean
): StudioLightingRig {
  // Subtle depth fog blending deep periphery cleanly into studio darkness
  scene.fog = new THREE.FogExp2(0x101113, 0.036);

  // 1. Studio PBR Environment Map for realistic chrome, gold, glass & leather reflections
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  scene.environmentIntensity = 0.62;
  pmremGenerator.dispose();

  // 2. Hemisphere Fill Light (Warm Ivory sky / Deep Charcoal studio ground)
  const hemiLight = new THREE.HemisphereLight(0xeadec8, 0x141517, 0.46);
  hemiLight.position.set(0, 6, 0);
  scene.add(hemiLight);

  // 3. Overhead Warm Key Spotlight from the suspended ceiling lamp
  const keySpotLight = new THREE.SpotLight(0xffe1ae, 34, 15, Math.PI / 4.2, 0.62, 1.4);
  keySpotLight.position.set(0.35, 3.15, 0.85);
  const keySpotTarget = new THREE.Object3D();
  keySpotTarget.position.set(0, 0.92, 0.05);
  scene.add(keySpotTarget);
  keySpotLight.target = keySpotTarget;

  if (!isSoftwareGl) {
    keySpotLight.castShadow = true;
    keySpotLight.shadow.mapSize.width = isMobile ? 512 : 1024;
    keySpotLight.shadow.mapSize.height = isMobile ? 512 : 1024;
    keySpotLight.shadow.camera.near = 1.0;
    keySpotLight.shadow.camera.far = 8.5;
    keySpotLight.shadow.bias = -0.0005;
    keySpotLight.shadow.normalBias = 0.02;
  }
  scene.add(keySpotLight);

  // 4. Golden Rim Spotlight behind character & chair (kisses hat brim, shoulders, chrome)
  const oliveRimLight = new THREE.SpotLight(0xffcb74, 24, 12, Math.PI / 3.0, 0.72, 1.3);
  oliveRimLight.position.set(-1.55, 2.35, -1.85);
  const rimTarget = new THREE.Object3D();
  rimTarget.position.set(0, 1.12, 0);
  scene.add(rimTarget);
  oliveRimLight.target = rimTarget;
  scene.add(oliveRimLight);

  // 5. Soft Frontal Fill Light so face, hands, olive waistcoat & quilted leather read clearly
  const warmFillLight = new THREE.DirectionalLight(0xefe4d0, 1.32);
  warmFillLight.position.set(-2.6, 1.95, 3.9);
  scene.add(warmFillLight);

  // 6. Localized Warm Architectural Accents (halo backglow, barber pole, left shelf)
  const haloGlowLight = new THREE.PointLight(0xffc96b, 3.6, 4.8, 1.6);
  haloGlowLight.position.set(0, 1.35, -0.78);
  scene.add(haloGlowLight);

  const poleAccentLight = new THREE.PointLight(0xffdca0, 2.4, 3.6, 1.6);
  poleAccentLight.position.set(1.88, 1.62, -0.72);
  scene.add(poleAccentLight);

  const shelfAccentLight = new THREE.PointLight(0xffcf78, isMobile ? 0 : 2.8, 3.8, 1.6);
  shelfAccentLight.position.set(-3.25, 1.32, -0.58);
  scene.add(shelfAccentLight);

  const setReveal = (reveal: number) => {
    const r = Math.max(0.1, Math.min(1, reveal));
    keySpotLight.intensity = 34 * r;
    oliveRimLight.intensity = 24 * r;
    warmFillLight.intensity = 1.32 * (0.35 + 0.65 * r);
    hemiLight.intensity = 0.46 * (0.35 + 0.65 * r);
    haloGlowLight.intensity = 3.6 * r;
    poleAccentLight.intensity = 2.4 * r;
    shelfAccentLight.intensity = (isMobile ? 0 : 2.8) * r;
  };

  return {
    keySpotLight,
    keySpotTarget,
    oliveRimLight,
    warmFillLight,
    hemiLight,
    haloGlowLight,
    shelfAccentLight,
    poleAccentLight,
    setReveal,
    dispose: () => {
      envTexture.dispose();
    },
  };
}
