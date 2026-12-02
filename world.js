import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createIsland } from './island.js';

export async function showWorld(canvas) {
  const { scene: face } = await new GLTFLoader().loadAsync('./assets/menu/pii-face.glb');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
  renderer.toneMapping = THREE.LinearToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.setClearColor(0xffffff, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight(0xfffbff, 2.65);
  key.position.set(-7, 10, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 46 });
  key.shadow.normalBias = .018;
  key.shadow.bias = -.00022;
  const rim = new THREE.DirectionalLight(0xc6dfff, 1.82);
  rim.position.set(5, 8, -7);
  scene.add(key, rim, new THREE.HemisphereLight(0xe9f2ff, 0xad99d9, .96));
  const bounce = new THREE.PointLight(0xe1d7ff, 27, 26);
  bounce.position.set(3, -1, 9);
  scene.add(bounce);
  const globe = createIsland();
  // Recenter the unmodified GLB nodes on their original sphere, then lower the assembly.
  // Shrink across the face plane while retaining the depth of the molded eyes.
  const faceScale = .93;
  const originalCenterY = 5.9469780921936035;
  face.scale.set(1, faceScale, faceScale);
  face.position.set(.012, -originalCenterY * faceScale - .095, 0);
  const tilt = new THREE.Group();
  tilt.add(face);
  tilt.rotation.z = -.235;
  const mount = new THREE.Group();
  mount.rotation.y = -Math.PI / 2;
  mount.scale.set(5.6 / 5.222075, 5.05 / 5.222075, 5.6 / 5.222075);
  mount.add(tilt);
  globe.add(mount);
  face.traverse(node => { if (node.isMesh) { node.castShadow = true; node.receiveShadow = true;
    node.material.roughness = .45; } });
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
    const density = Math.min(devicePixelRatio, 704 / bounds.width);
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
