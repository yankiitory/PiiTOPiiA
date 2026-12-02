import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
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
  renderer.toneMapping = THREE.LinearToneMapping;
  renderer.toneMappingExposure = 1.24;
  const scene = new THREE.Scene();
  const bands = new THREE.DataTexture(new Uint8Array([58, 142, 223, 255]), 4, 1, THREE.RedFormat);
  bands.needsUpdate = true;
  const light = new THREE.DirectionalLight(0xfff7f2, 1.9);
  light.position.set(7, 12, 6);
  scene.add(light, new THREE.AmbientLight(0xfff4ff, .91));

  const pastel = new THREE.Color('#fff4fc');
  const materials = new Map();
  function toon(source) {
    if (!materials.has(source)) {
      const material = new THREE.MeshToonMaterial({
        color: source.color.clone().lerp(pastel, .16),
        map: source.map, alphaMap: source.alphaMap, opacity: source.opacity,
        transparent: source.transparent, alphaTest: source.alphaTest,
        side: source.side, gradientMap: bands, flatShading: true,
      });
      material.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
          `#include <map_fragment>
          #ifdef USE_MAP
            float luminance = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(luminance), 0.08);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.89, 1.0), 0.07);
          #endif`);
      };
      materials.set(source, material);
    }
    return materials.get(source);
  }

  artwork.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(toon) : toon(mesh.material);
  });

  const planet = artwork.getObjectByName('Sphere');
  const tile = document.createElement('canvas');
  tile.width = tile.height = 128;
  const ink = tile.getContext('2d');
  ink.fillStyle = '#72e4b4';
  ink.fillRect(0, 0, 128, 128);
  ink.fillStyle = 'rgba(245, 255, 244, .47)';
  for (const [x, y] of [[32, 32], [96, 96]]) {
    ink.beginPath();
    ink.arc(x, y, 11, 0, Math.PI * 2);
    ink.fill();
  }
  const dots = new THREE.CanvasTexture(tile);
  dots.colorSpace = THREE.SRGBColorSpace;
  dots.wrapS = dots.wrapT = THREE.RepeatWrapping;
  dots.repeat.set(22, 11);
  planet.material = new THREE.MeshToonMaterial({ map: dots, gradientMap: bands, flatShading: true });
  const globe = new THREE.Group();
  artwork.position.y = -5.947;
  globe.add(artwork);
  scene.add(globe);
  const camera = new THREE.OrthographicCamera(-10.5, 10.5, 8.55, -8.55, .1, 100);
  camera.position.set(32, 3.6, 0);
  camera.lookAt(0, 2.05, 0);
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
