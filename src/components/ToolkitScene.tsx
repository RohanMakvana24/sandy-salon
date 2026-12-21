import React, { useEffect, useRef, useState } from 'react';
import { useInView } from 'motion/react';
import * as T from 'three';
import { makeToolkit } from './BarberToolkit';
import { SERVICE_ESTIMATES, type Service3DObjectType } from '../utils/servicesKinematics';

interface Props {
  active: Service3DObjectType;
  onSelect: (type: Service3DObjectType) => void;
}

export function ToolkitScene({ active, onSelect }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLSpanElement>(null);
  const nearby = useInView(host, { once: true, margin: '180px 0px' });
  const select = useRef(onSelect);
  const [failed, setFailed] = useState(false);
  const request = useRef<() => void>(() => {});
  const current = useRef(active);
  useEffect(() => {
    select.current = onSelect;
  }, [onSelect]);
  useEffect(() => {
    current.current = active;
    request.current();
  }, [active]);

  useEffect(() => {
    const el = host.current;
    if (!nearby || !el || failed) return;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      setFailed(true);
      return;
    }
    const canvas = renderer.domElement;
    el.appendChild(canvas);
    const gl = renderer.getContext();
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const software =
      info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-5, 5, 4, -4, 0.1, 45);
    camera.position.z = 16;
    // Studio softboxes for metal reflections without a photographic environment.
    const room = new T.Scene();
    room.background = new T.Color(0x25211f);
    function panel(x: number, y: number, z: number, w: number, h: number, power: number) {
      const softbox = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({
          color: new T.Color(power, power * 0.93, power * 0.85),
          side: T.DoubleSide,
        }),
      );
      softbox.position.set(x, y, z);
      softbox.lookAt(0, 0, 0);
      room.add(softbox);
    }
    panel(-3, 3, 3, 2, 7, 6);
    panel(0, -4, 0.25, 4, 2, 3);
    panel(0, 4, 0, 3, 1.6, 2.2);
    panel(4, 2, 1, 1, 8, 7);
    panel(0, -2, 4, 7, 0.6, 3);
    panel(-1, 3, -3, 6, 2, 3);
    panel(-4, -2, -1, 0.5, 4, 5);
    const generator = new T.PMREMGenerator(renderer);
    const env = generator.fromScene(room, 0.03);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.78;
    generator.dispose();
    room.children.forEach((child) => {
      if (child instanceof T.Mesh) {
        child.geometry.dispose();
        child.material.dispose();
      }
    });
    const key = new T.DirectionalLight(0xffe0b3, 2.55);
    key.position.set(-4, 6, 9);
    key.castShadow = true;
    key.shadow.mapSize.setScalar(software ? 512 : 1024);
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.2, far: 25 });
    key.shadow.normalBias = 0.012;
    key.shadow.bias = -0.0002;
    key.shadow.radius = 5;
    const rim = new T.DirectionalLight(0xffdfb6, 1.65);
    rim.position.set(4, -3, 2);
    const kit = makeToolkit(renderer);
    scene.add(key, rim, kit.root);
    kit.root.rotation.set(-0.79, 0.08, -0.035, 'ZXY');
    kit.root.position.y = -0.82;
    const floor = new T.Mesh(new T.PlaneGeometry(32, 25), new T.ShadowMaterial({ opacity: 0.43 }));
    floor.position.z = -0.956;
    floor.receiveShadow = true;
    kit.root.add(floor);

    const ray = new T.Raycaster();
    const tools = Array.from(kit.tools.values());
    const pointer = new T.Vector2();
    let hoverFrame = 0;
    let shadowTime = -Infinity;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false,
      frame = 0,
      last = 0,
      opening = 0;
    let hover: Service3DObjectType | undefined;
    let down: T.Vector2 | undefined;
    function schedule() {
      if (visible && !frame) frame = requestAnimationFrame(render);
    }
    function render(now: number) {
      frame = 0;
      if (!visible) return;
      // An idle interval is not elapsed motion. Ease in from the current pose.
      const dt = last ? Math.min(1 / 30, (now - last) / 1000) : 1 / 60;
      last = now;
      opening = reduce.matches || software ? 1 : Math.min(1, opening + dt / 1.25);
      const open = T.MathUtils.smootherstep(opening, 0, 1);
      kit.lid.rotation.x = -1.235 * open;
      // Keep the contents inside the tray until the lid clears the tallest tool.
      const reveal = T.MathUtils.smoothstep(open, 0, 0.57);
      let moving = opening < 1;
      kit.tools.forEach((tool, type) => {
        const active = type === current.current;
        tool.visible = reveal > 0;
        tool.scale.z = Math.max(.01, reveal);
        const aim = (active ? 0.29 : 0) + (hover === type ? 0.15 : 0);
        const delta = aim - tool.position.z;
        const settling = !reduce.matches && Math.abs(delta) > 0.001;
        tool.position.z = settling ? T.MathUtils.damp(tool.position.z, aim, 10, dt) : aim;
        const light = kit.lights.get(type)!;
        const brightness = active ? 1 : hover === type ? 0.65 : 0;
        const fading = !reduce.matches && Math.abs(light.opacity - brightness) > 0.01;
        light.opacity = fading ? T.MathUtils.damp(light.opacity, brightness, 18, dt) : brightness;
        light.visible = light.opacity > 0;
        if (settling || fading) moving = true;
      });
      // Throttle shadow updates during motion and refresh at rest.
      if (shadowTime === -Infinity || !moving || now - shadowTime >= (software ? 120 : 50)) {
        renderer.shadowMap.needsUpdate = true;
        shadowTime = now;
      }
      renderer.render(scene, camera);
      if (!moving) last = 0;
      if (moving) schedule();
    }
    request.current = schedule;
    function resize() {
      const { clientWidth: w, clientHeight: h } = el!;
      if (!w || !h) return;
      const scale = Math.max(9.85 / w, 7.9 / h) / 0.9;
      camera.left = (-w * scale) / 2;
      camera.right = -camera.left;
      camera.top = (h * scale) / 2;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      const ratio = Math.min(software ? 0.85 : 1.6, window.devicePixelRatio, Math.sqrt(1100000 / (w * h)));
      renderer.setDrawingBufferSize(w, h, ratio);
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      schedule();
    }
    function pick(e: PointerEvent) {
      if (opening < 0.5) return;
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera(
        pointer.set(
          ((e.clientX - r.left) * 2) / r.width - 1,
          1 - ((e.clientY - r.top) * 2) / r.height,
        ),
        camera,
      );
      // Prefer a direct hit (including the brush and dryer handle) to the pocket below it.
      const contact = ray.intersectObjects(tools, true)[0];
      if (contact) {
        let node = contact.object;
        while (node.parent && node.parent !== kit.root) node = node.parent;
        return node.userData.type as Service3DObjectType;
      }
      return ray.intersectObjects(kit.targets, false)[0]?.object.userData.type as
        | Service3DObjectType
        | undefined;
    }
    function highlight(type?: Service3DObjectType) {
      if (type === hover) return;
      hover = type;
      if (hint.current) {
        hint.current.textContent = type ? SERVICE_ESTIMATES[type].label : '';
      }
      canvas.style.cursor = type ? 'pointer' : 'default';
      schedule();
    }
    canvas.onpointermove = (e) => {
      if (e.pointerType !== 'mouse') return;
      cancelAnimationFrame(hoverFrame);
      hoverFrame = requestAnimationFrame(() => {
        const type = pick(e);
        highlight(type);
        if (type && hint.current) {
          const rect = canvas.getBoundingClientRect();
          hint.current.style.left = T.MathUtils.clamp(e.clientX - rect.left, 72, rect.width - 72) + 'px';
          hint.current.style.top = Math.max(48, e.clientY - rect.top) + 'px';
        }
      });
    };
    canvas.onpointercancel = canvas.onpointerleave = () => {
      cancelAnimationFrame(hoverFrame);
      highlight();
      down = undefined;
    };
    canvas.onpointerdown = (e) => {
      if (e.button === 0) down = new T.Vector2(e.clientX, e.clientY);
    };
    canvas.onpointerup = (e) => {
      if (down && down.distanceTo(new T.Vector2(e.clientX, e.clientY)) < 10) {
        const type = pick(e);
        if (type) select.current(type);
      }
      down = undefined;
    };
    const lost = () => setFailed(true);
    canvas.addEventListener('webglcontextlost', lost);
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.16;
        schedule();
      },
      { threshold: 0.16 },
    );
    const sizing = new ResizeObserver(resize);
    sizing.observe(el);
    observer.observe(el);
    resize();
    return () => {
      request.current = () => {};
      observer.disconnect();
      sizing.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(hoverFrame);
      canvas.removeEventListener('webglcontextlost', lost);
      kit.dispose();
      key.shadow.dispose();
      env.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [failed, nearby]);
  return failed ? null : (
    <div ref={host} className="station-view" aria-hidden="true">
      <span ref={hint} className="station-hint" />
    </div>
  );
}
