import * as T from 'three';
import { addSpaceBackdrop } from './space.js';

export function drawPark(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: true });
  renderer.setSize(860, 484, false);
  const camera = new T.PerspectiveCamera(48, 16 / 9, .1, 180);
  camera.position.set(0, 4.4, 17);
  camera.lookAt(0, 3.8, -21);
  const scene = new T.Scene();
  const animate = addSpaceBackdrop(scene);
  const page = canvas.closest('.menu-page');
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const key = new T.DirectionalLight(0xffffff, 2.05);
  key.position.set(-5,8,7);
  scene.add(key, new T.HemisphereLight(0xf5fdff, 0x8bc1de, 2.1));
  renderer.setClearColor(0x000000,0);
  const start = performance.now();
  let last = -Infinity;
  function render(now) {
    if (page.dataset.street) return;
    if (motion) requestAnimationFrame(render);
    if (page.inert || (motion && now-last < 64)) return;
    last = now;
    animate(motion ? (now-start)/1000 : 0);
    renderer.render(scene,camera);
  }
  requestAnimationFrame(render);
}
