import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import type { GalleryPortfolioItem } from '../../utils/galleryConfig';
import { HALL, hallPose, isPortrait, stationAngle, type HallPose } from '../../utils/hallWalk';
import { getCutPortraitUrl } from './lookbookImages';

export interface HallWalkStageProps {
  items: readonly GalleryPortfolioItem[];
  /** The stage puts its draw function here; call it with the scroll progress. */
  drawRef: RefObject<((progress: number) => void) | null>;
  onPose: (pose: HallPose) => void;
  onOpen: (item: GalleryPortfolioItem) => void;
  onUnavailable: () => void;
}

const MAX_PIXELS = 3_200_000;
const FOG = '#0c0b08';
const { outer, inner, height: H, photo } = HALL;

function canvasTexture(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Rounded timber slats with a dark gap, eight to a tile. */
const paintSlats = (ctx: CanvasRenderingContext2D) => {
  for (let i = 0; i < 8; i++) {
    const x = i * 64;
    const tone = [0, 5, -4, 3, -6, 6, -2, 2][i];
    const wood = ctx.createLinearGradient(x, 0, x + 64, 0);
    const shade = (r: number, g: number, b: number) => `rgb(${r + tone},${g + tone},${b + tone})`;
    wood.addColorStop(0, '#0a0705');
    wood.addColorStop(0.1, shade(40, 26, 17));
    wood.addColorStop(0.34, shade(142, 98, 62));
    wood.addColorStop(0.52, shade(122, 82, 51));
    wood.addColorStop(0.82, shade(54, 35, 22));
    wood.addColorStop(0.92, '#0a0705');
    wood.addColorStop(1, '#0a0705');
    ctx.fillStyle = wood;
    ctx.fillRect(x, 0, 64, 512);
    for (let g = 0; g < 9; g++) {
      ctx.fillStyle = g % 2 ? '#0000001c' : '#ffd9a00e';
      ctx.fillRect(x + 9 + ((g * 37 + i * 13) % 46), 0, 1 + (g % 2), 512);
    }
  }
};

/** Walls are lit in the shader: a dim room, a cove light on top and a pool per look. */
const wallMaterial = (map: THREE.Texture, repeat: number, lights: { value: number[] }, looks: number) =>
  new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, repeat: { value: repeat }, lights, fog: { value: new THREE.Color(FOG) } },
    vertexShader: `
      varying vec2 vUv; varying vec3 vAt; varying float vDepth;
      void main() {
        vUv = uv; vAt = position;
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        vDepth = -eye.z;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform sampler2D map; uniform float repeat; uniform float lights[${looks}]; uniform vec3 fog;
      varying vec2 vUv; varying vec3 vAt; varying float vDepth;
      void main() {
        vec3 wood = texture2D(map, vec2(vUv.x * repeat, vUv.y)).rgb;
        float y = vAt.y + ${(H / 2).toFixed(2)};
        float angle = atan(vAt.z, vAt.x);
        float cove = exp(-(${H.toFixed(2)} - y) * 1.5) * 0.85;
        float pool = 0.0;
        for (int i = 0; i < ${looks}; i++) {
          float d = angle + float(i) * ${HALL.step.toFixed(6)};
          d = atan(sin(d), cos(d)) * ${outer.toFixed(1)};
          float drop = ${(photo.y + photo.height / 2 + 0.35).toFixed(2)} - y;
          float spread = 1.25 + max(drop, 0.0) * 0.34;
          float fall = drop > 0.0 ? exp(-drop * 0.34) : exp(drop * 2.6);
          pool += lights[i] * exp(-d * d / (spread * spread)) * fall;
        }
        vec3 lit = wood * (vec3(0.10, 0.095, 0.08) + vec3(1.0, 0.74, 0.42) * cove + vec3(1.0, 0.76, 0.46) * pool * POOL);
        float haze = smoothstep(7.0, 30.0, vDepth);
        gl_FragColor = vec4(mix(lit, fog, haze), 1.0);
        #include <colorspace_fragment>
      }`,
  });

/** The hall itself. Draws only when asked, so it costs nothing while the page is still. */
export function HallWalkStage({ items, drawRef, onPose, onOpen, onUnavailable }: HallWalkStageProps) {
  const mount = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onPose, onOpen, onUnavailable });
  callbacks.current = { onPose, onOpen, onUnavailable };

  useEffect(() => {
    const box = mount.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      callbacks.current.onUnavailable();
      return;
    }
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const software = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
      String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    );
    const canvas = renderer.domElement;
    canvas.className = 'hall-canvas';
    box.append(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(FOG);
    scene.fog = new THREE.Fog(FOG, 7, 30);
    const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 60);
    const trash: { dispose: () => void }[] = [];
    const keep = <T extends { dispose: () => void }>(thing: T) => {
      trash.push(thing);
      return thing;
    };
    let disposed = false;
    let progress = 0;
    let frame = 0;
    let fence: WebGLSync | null = null;

    // Room
    const slats = keep(canvasTexture(512, 512, paintSlats));
    slats.wrapS = THREE.RepeatWrapping;
    slats.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const lights = { value: items.map(() => 0.4) };
    const room = new THREE.Group();
    const cylinder = (radius: number, height: number, y: number, material: THREE.Material) => {
      const mesh = new THREE.Mesh(keep(new THREE.CylinderGeometry(radius, radius, height, 180, 1, true)), material);
      mesh.position.y = y;
      room.add(mesh);
    };
    const outerWood = keep(wallMaterial(slats, 74, lights, items.length));
    const innerWood = keep(wallMaterial(slats, 41, lights, items.length));
    outerWood.defines = { POOL: '1.9' };
    innerWood.defines = { POOL: '0.0' };
    outerWood.side = THREE.BackSide;
    cylinder(outer, H, H / 2, outerWood);
    cylinder(inner, H, H / 2, innerWood);
    const brassLine = keep(new THREE.MeshBasicMaterial({ color: '#8a6331', side: THREE.DoubleSide }));
    const cove = keep(new THREE.MeshBasicMaterial({ color: '#ffd79a', side: THREE.DoubleSide }));
    for (const radius of [outer - 0.04, inner + 0.04]) {
      cylinder(radius, 0.05, H - 0.06, cove);
      cylinder(radius, 0.05, 0.16, brassLine);
    }
    const ceiling = new THREE.Mesh(
      keep(new THREE.RingGeometry(inner, outer, 120)),
      keep(new THREE.MeshBasicMaterial({ color: '#100f0b' }))
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = H;
    room.add(ceiling);

    // Looks
    const brass = keep(new THREE.MeshBasicMaterial({
      map: keep(canvasTexture(8, 256, (ctx) => {
        const g = ctx.createLinearGradient(0, 0, 0, 256);
        g.addColorStop(0, '#ffe2a0');
        g.addColorStop(0.3, '#c08a41');
        g.addColorStop(0.62, '#8b5d28');
        g.addColorStop(1, '#5e3d19');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 8, 256);
      })),
    }));
    const shadow = keep(new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: keep(canvasTexture(256, 320, (ctx) => {
        ctx.filter = 'blur(20px)';
        ctx.fillStyle = '#000000d0';
        ctx.fillRect(38, 38, 180, 244);
      })),
    }));
    const bulb = keep(new THREE.MeshBasicMaterial({ color: '#fff0c9' }));
    const plane = keep(new THREE.PlaneGeometry(photo.width, photo.height));
    const border = keep(new THREE.BoxGeometry(photo.width + 0.1, photo.height + 0.1, 0.1));
    const shade = keep(new THREE.PlaneGeometry(photo.width * 1.42, photo.height * 1.32));
    const bar = keep(new THREE.BoxGeometry(1.15, 0.07, 0.12));
    const glow = keep(new THREE.BoxGeometry(1.05, 0.025, 0.08));
    const arm = keep(new THREE.BoxGeometry(0.04, 0.05, 0.34));
    // Photos are decoded off the main thread and sent to the GPU one per frame, so none of them holds up the scroll.
    const loader = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none' });
    const arrived: (() => void)[] = [];
    let unpacking = 0;
    const unpack = () => {
      unpacking = 0;
      if (disposed) return;
      arrived.shift()?.();
      if (arrived.length) unpacking = requestAnimationFrame(unpack);
      request();
    };
    const arts = items.map((item, i) => {
      const art = keep(new THREE.MeshBasicMaterial({ color: '#15130f' }));
      loader.load(getCutPortraitUrl(item.id, item.imageUrl), (bitmap) => {
        if (disposed) return bitmap.close();
        arrived.push(() => {
          const texture = keep(new THREE.Texture(bitmap));
          texture.flipY = false;
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.anisotropy = slats.anisotropy;
          texture.needsUpdate = true;
          renderer.initTexture(texture);
          art.map = texture;
          art.needsUpdate = true;
        });
        if (!unpacking) unpacking = requestAnimationFrame(unpack);
      });
      const look = new THREE.Group();
      const angle = stationAngle(i);
      look.position.set(outer * Math.cos(angle), 0, outer * Math.sin(angle));
      look.lookAt(0, 0, 0);
      const add = (geometry: THREE.BufferGeometry, material: THREE.Material, y: number, z: number) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(0, y, z);
        look.add(mesh);
        return mesh;
      };
      const top = photo.y + photo.height / 2;
      add(shade, shadow, photo.y - 0.12, 0.12);
      add(border, brass, photo.y, 0.18);
      add(plane, art, photo.y, 0.235).userData.item = item;
      add(arm, brass, top + 0.24, 0.24);
      add(bar, brass, top + 0.24, 0.42);
      add(glow, bulb, top + 0.195, 0.42);
      room.add(look);
      return art;
    });
    scene.add(room);

    // Polished floor: the same room upside down, seen through dark lacquer.
    const reflection = room.clone();
    reflection.scale.y = -1;
    scene.add(reflection);
    const floor = new THREE.Mesh(
      keep(new THREE.RingGeometry(inner, outer, 120)),
      keep(new THREE.MeshBasicMaterial({ color: '#0d0c09', transparent: true, opacity: 0.8 }))
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const target = new THREE.Vector3();
    const render = () => {
      frame = 0;
      if (disposed) return;
      // Software renderers fall behind the page; wait for the last picture first.
      if (fence) {
        if (gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.UNSIGNALED) return request();
        gl.deleteSync(fence);
        fence = null;
      }
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (!w || !h) return;
      const aspect = w / h;
      const pose = hallPose(progress, items.length, aspect);
      const [cos, sin] = [Math.cos(pose.angle), Math.sin(pose.angle)];
      camera.position.set(pose.radius * cos, pose.y, pose.radius * sin);
      target.set(
        camera.position.x + Math.cos(pose.yaw) * sin + Math.sin(pose.yaw) * cos,
        pose.y,
        camera.position.z - Math.cos(pose.yaw) * cos + Math.sin(pose.yaw) * sin
      );
      camera.lookAt(target);
      camera.fov = pose.fov;
      camera.aspect = aspect;
      // Slides the picture aside for the caption without skewing it.
      const portrait = isPortrait(aspect);
      camera.setViewOffset(w, h, portrait ? 0 : -w * 0.17 * pose.focus, portrait ? h * 0.1 * pose.focus : 0, w, h);
      items.forEach((_, i) => {
        const away = Math.abs(pose.angle - stationAngle(i)) / HALL.step;
        const light = 1 - THREE.MathUtils.smoothstep(away, 0.35, 1.7) * 0.72;
        lights.value[i] = light;
        if (arts[i].map) arts[i].color.setScalar(0.12 + 0.88 * light);
      });
      renderer.render(scene, camera);
      if (software) {
        fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
      }
      callbacks.current.onPose(pose);
    };
    function request() {
      if (!frame && !disposed) frame = requestAnimationFrame(render);
    }
    drawRef.current = (next) => {
      progress = next;
      request();
    };

    // The photo itself opens the look.
    const ray = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const hit = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((event.clientY - rect.top) / rect.height) * 2);
      ray.setFromCamera(pointer, camera);
      return ray.intersectObject(room, true)[0]?.object.userData.item as GalleryPortfolioItem | undefined;
    };
    const click = (event: MouseEvent) => {
      const item = hit(event);
      if (item) callbacks.current.onOpen(item);
    };
    const hover = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') canvas.style.cursor = hit(event) ? 'pointer' : '';
    };
    const lost = (event: Event) => {
      event.preventDefault();
      callbacks.current.onUnavailable();
    };
    canvas.addEventListener('click', click);
    canvas.addEventListener('pointermove', hover);
    canvas.addEventListener('webglcontextlost', lost);
    const resize = new ResizeObserver(() => {
      const [w, h] = [box.clientWidth, box.clientHeight];
      if (!w || !h) return;
      // A pixel budget keeps big high-density screens fluid on modest graphics.
      const sharp = Math.min(window.devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(MAX_PIXELS / (w * h))));
      renderer.setPixelRatio(software ? 1 : sharp);
      renderer.setSize(w, h);
      request();
    });
    resize.observe(box);

    return () => {
      disposed = true;
      drawRef.current = null;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(unpacking);
      resize.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      trash.forEach((thing) => thing.dispose());
      renderer.dispose();
      canvas.remove();
    };
  }, [items, drawRef]);

  return <div ref={mount} className="hall-stage" aria-hidden="true" />;
}
