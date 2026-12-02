import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createIsland } from './island.js';
export { drawPark as drawMenuPark } from './park.js';

export async function showWorld(canvas) {
  const { scene: face } = await new GLTFLoader().loadAsync('./assets/menu/pii-face.glb');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
  renderer.toneMapping = THREE.LinearToneMapping;
  renderer.toneMappingExposure = 1.10;
  renderer.setClearColor(0xffffff, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const studio = new RoomEnvironment();
  const reflection = new THREE.PMREMGenerator(renderer);
  scene.environment = reflection.fromScene(studio, .09).texture;
  scene.environmentIntensity = .42;
  studio.dispose();
  reflection.dispose();
  const key = new THREE.DirectionalLight(0xfffdff, 2.65);
  key.position.set(-7, 10, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 46 });
  key.shadow.normalBias = .018;
  key.shadow.bias = -.00022;
  const rim = new THREE.DirectionalLight(0xc6dfff, 1.65);
  rim.position.set(5, 8, -7);
  scene.add(key, rim, new THREE.HemisphereLight(0xf5fbff, 0xc0b5eb, 1.19));
  const bounce = new THREE.PointLight(0xe8e0ff, 24, 26);
  bounce.position.set(3, -1, 9);
  scene.add(bounce);
  const { island: globe, animate } = createIsland();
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
  // Keep the molded GLB silhouette and consolidate its layers into one mesh with two finishes.
  // An opaque glass coat keeps the buried overlap between lashes and eyes hidden.
  const faceLayers = [[], []];
  mount.updateMatrixWorld(true);
  face.traverse(node => {
    if (!node.isMesh) return;
    const layer = node.material.color.r - node.material.color.g;
    const geometry = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
    geometry.applyMatrix4(node.matrixWorld);
    const position = geometry.attributes.position;
    if (node.matrixWorld.determinant() < 0) {
      const vertex = new THREE.Vector3();
      const next = new THREE.Vector3();
      for (const attribute of Object.values(geometry.attributes)) {
        for (let i = 0; i < position.count; i += 3) {
          vertex.fromBufferAttribute(attribute, i + 1);
          next.fromBufferAttribute(attribute, i + 2);
          if (attribute.itemSize === 2) {
            attribute.setXY(i + 1, next.x, next.y);
            attribute.setXY(i + 2, vertex.x, vertex.y);
          } else {
            attribute.setXYZ(i + 1, next.x, next.y, next.z);
            attribute.setXYZ(i + 2, vertex.x, vertex.y, vertex.z);
          }
        }
      }
    }
    faceLayers[layer > .05 ? 0 : 1].push(geometry);
  });
  const faceGeometry = mergeGeometries(faceLayers.map(layer => mergeGeometries(layer)), true);
  const faceFinish = ['#c294e8', '#f0e2fd'].map(color => new THREE.MeshPhysicalMaterial({
    color, metalness: .43, roughness: .28, clearcoat: .94, clearcoatRoughness: .16, envMapIntensity: 1.04,
    side: THREE.DoubleSide,
  }));
  const joinedFace = new THREE.Mesh(faceGeometry, faceFinish);
  joinedFace.castShadow = true;
  joinedFace.receiveShadow = true;
  globe.add(joinedFace);
  scene.add(globe);
  const camera = new THREE.OrthographicCamera(-7.3, 7.3, 6.05, -6.05, .1, 100);
  camera.position.set(0, 10.6, 32);
  camera.lookAt(0, -.13, 0);
  let frame = 0;
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = performance.now();
  let lastRender = -Infinity;
  function render(now = performance.now()) {
    frame = 0;
    if (motion) schedule();
    if (canvas.parentElement.inert) return;
    if (motion && now - lastRender < 30) return;
    lastRender = now;
    animate(motion ? (now - start) / 1000 : 0);
    renderer.render(scene, camera);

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
  let lastSpark = -Infinity;
  const sparks = canvas.parentElement.querySelector('.menu-spin-sparks');
  function sparkle(dx, dy) {
    const now = performance.now();
    if (!motion || now - lastSpark < 118) return;
    lastSpark = now;
    const direction = Math.sign(dx || dy);
    const height = Math.abs(dx) >= Math.abs(dy) ? .6 : direction * 2;
    const origin = new THREE.Vector3(direction * 4.5, height, 1.3).project(camera);
    const x = canvas.offsetLeft + (origin.x + 1) * canvas.clientWidth / 2;
    const float = parseFloat(getComputedStyle(canvas).getPropertyValue('--world-float'));
    const y = canvas.offsetTop + float + (1 - origin.y) * canvas.clientHeight / 2;
    for (const [shape, drift] of [['star',1], ['note',.69]]) {
      const particle = document.createElement('span');
      particle.className = `pixel-spark-${shape}`;
      particle.style.cssText = `left:${x}px;top:${y}px;`;
      sparks.append(particle);
      const side = direction * drift;
      const rise = drift === 1 ? -1 : 1;
      particle.animate([
        { transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 },
        { transform: `translate(${side*56-27}px,${rise*29-27}px) scale(1.12)`, opacity: 1, offset: .27 },
        { transform: `translate(${side*150-27}px,${rise*52-37}px) rotate(${side*34}deg) scale(.58)`, opacity: 0 },
      ], { duration: 770, easing: 'ease-out' }).finished.then(() => particle.remove());
    }
  }
  const turn = (dx, dy) => {
    globe.rotation.order = 'XYZ';
    const pitch = globe.rotation.x;
    globe.rotation.y += dx;
    globe.rotation.x = THREE.MathUtils.clamp(pitch - dy, -1.05, 1.05);
    const pitchChange = pitch - globe.rotation.x;
    if (dx || pitchChange) sparkle(dx, pitchChange);
    schedule();
  };
  canvas.addEventListener('pointerdown', event => {
    if (pointer || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId) return;
    if (event.clientX === pointer.x && event.clientY === pointer.y) return;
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
