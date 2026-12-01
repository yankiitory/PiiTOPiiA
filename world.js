import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

let loading;
export function loadWorld() {
  loading ??= new GLTFLoader().loadAsync('./assets/menu/world/world.gltf').catch(error => {
    loading = undefined;
    throw error;
  });
  return loading;
}

export async function showWorld(canvas) {
  const { scene: artwork } = await loadWorld();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0xffffff, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const studio = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio, .045).texture;
  scene.environmentIntensity = .8;
  studio.dispose();
  pmrem.dispose();
  const key = new THREE.DirectionalLight(0xfff6ed, 2.2);
  key.position.set(6, 12, 7);
  const rim = new THREE.DirectionalLight(0xe0d7ff, 1.5);
  rim.position.set(-6, 7, -8);
  scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0xecddff, 1.15));

  // The globe exports with a neutral material. Match its mint surface to the menu artwork.
  const planet = artwork.getObjectByName('Sphere');
  planet.material = planet.material.clone();
  planet.material.color.set('#56e6a7');
  planet.material.metalness = .08;
  planet.material.roughness = .7;
  const radialNormals = planet.geometry.getAttribute('position').clone();
  const normal = new THREE.Vector3();
  for (let i = 0; i < radialNormals.count; i++) {
    normal.fromBufferAttribute(radialNormals, i).normalize();
    radialNormals.setXYZ(i, normal.x, normal.y, normal.z);
  }
  planet.geometry.setAttribute('normal', radialNormals);
  const globe = new THREE.Group();
  artwork.position.y = -5.947;
  globe.add(artwork);
  scene.add(globe);
  const camera = new THREE.OrthographicCamera(-10.5, 10.5, 8.55, -8.55, .1, 100);
  camera.position.set(32, 3.6, 0);
  camera.lookAt(0, 2.05, 0);
  let frame = 0;
  function render() {
    frame = 0;
    renderer.render(scene, camera);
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
    globe.rotation.order = 'ZYX';
    globe.rotation.y += dx;
    globe.rotation.z = THREE.MathUtils.clamp(globe.rotation.z + dy, -1.2, 1.2);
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
