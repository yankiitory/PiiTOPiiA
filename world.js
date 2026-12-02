import * as THREE from 'three';
import { createIsland } from './island.js';

export function showWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0xffffff, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight(0xfff3dd, 2.22);
  key.position.set(-7, 14, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 46 });
  key.shadow.normalBias = .018;
  key.shadow.bias = -.00022;
  scene.add(key, new THREE.HemisphereLight(0xfff7ff, 0xd5d7ee, 1.63));
  const globe = createIsland();
  scene.add(globe);
  const camera = new THREE.OrthographicCamera(-7.3, 7.3, 6.05, -6.05, .1, 100);
  camera.position.set(0, 12.4, 32);
  camera.lookAt(0, -.13, 0);
  // Sample just the rendered silhouette for cloud opacity. The cloud RGB stays untouched.
  const silhouette = document.createElement('canvas');
  silhouette.width = 360;
  silhouette.height = 288;
  const mask = silhouette.getContext('2d');
  mask.globalAlpha = .29;
  const clouds = canvas.parentElement.querySelector('.menu-clouds');
  let frame = 0;
  function render() {
    frame = 0;
    renderer.render(scene, camera);
    mask.clearRect(0, 0, silhouette.width, silhouette.height);
    mask.drawImage(canvas, 0, 0, silhouette.width, silhouette.height);
    mask.save();
    mask.globalAlpha = 1;
    mask.globalCompositeOperation = 'source-in';
    mask.fillRect(0, 0, silhouette.width, silhouette.height);
    mask.restore();
    clouds.style.setProperty('--world-cloud-mask', `url(${silhouette.toDataURL()})`);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function size() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width) return;
    const density = Math.min(devicePixelRatio, 2);
    renderer.setSize(Math.round(bounds.width * density), Math.round(bounds.height * density), false);
    camera.right = camera.top * bounds.width / bounds.height;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    schedule();
  }
  const observer = new ResizeObserver(size);
  observer.observe(document.querySelector('.stage'));
  size();
  let pointer;
  const turn = (dx, dy) => {
    globe.rotation.order = 'XYZ';
    globe.rotation.y += dx;
    globe.rotation.x = THREE.MathUtils.clamp(globe.rotation.x - dy, -1.05, 1.05);
    schedule();
  };
  canvas.addEventListener('pointerdown', event => {
    if (pointer || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId) return;
    const speed = 5 / canvas.getBoundingClientRect().width;
    turn((event.clientX - pointer.x) * speed, (pointer.y - event.clientY) * speed);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });
  canvas.addEventListener('lostpointercapture', () => { pointer = null; });
  canvas.addEventListener('keydown', event => {
    const delta = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[event.key];
    if (delta) { event.preventDefault(); turn(...delta); }
  });
  render();
  canvas.classList.add('world-ready');
}
