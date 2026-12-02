import * as T from 'three';
import { displaySigns } from './signs.js';

export function drawPark(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: true });
  renderer.setSize(860, 484, false);
  const scene = new T.Scene();
  const sky = new T.Color('#eaf8ff');
  scene.background = sky;
  scene.fog = new T.FogExp2(sky, .018);
  const camera = new T.PerspectiveCamera(48, 16 / 9, .1, 180);
  camera.position.set(0, 4.4, 17);
  camera.lookAt(0, 3.8, -21);
  const tile = new T.DataTexture(new Uint8Array([255,255,255,255,207,248,250,255,207,248,250,255,255,255,255,255]), 2, 2);
  tile.colorSpace = T.SRGBColorSpace;
  tile.wrapS = tile.wrapT = T.RepeatWrapping;
  tile.repeat.set(34, 34);
  tile.needsUpdate = true;
  const floor = new T.Mesh(new T.PlaneGeometry(150,150), new T.MeshBasicMaterial({ map: tile }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -42;
  scene.add(floor);
  const shade = document.createElement('canvas');
  shade.width = shade.height = 128;
  const ink = shade.getContext('2d');
  const falloff = ink.createRadialGradient(64,64,6,64,64,64);
  falloff.addColorStop(0, 'rgba(83,120,162,.32)');
  falloff.addColorStop(.5, 'rgba(92,130,170,.21)');
  falloff.addColorStop(1, 'rgba(92,130,170,0)');
  ink.fillStyle = falloff;
  ink.fillRect(0,0,128,128);
  const shadowTexture = new T.CanvasTexture(shade);
  shadowTexture.colorSpace = T.SRGBColorSpace;
  const shadow = new T.Mesh(new T.PlaneGeometry(12.4,5.6),
    new T.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(.44,.014,3.8);
  scene.add(shadow);
  renderer.render(scene,camera);
  // Save the static floor and reuse the renderer for the animated signs.
  const bitmap = document.createElement('canvas');
  bitmap.width = canvas.width;
  bitmap.height = canvas.height;
  bitmap.getContext('2d').drawImage(canvas,0,0);
  bitmap.className = canvas.className;
  bitmap.setAttribute('aria-hidden', 'true');
  canvas.before(bitmap);
  scene.traverse(object => object.geometry?.dispose());
  shadow.material.dispose();
  shadowTexture.dispose();
  floor.material.dispose();
  tile.dispose();
  displaySigns(renderer, camera, canvas);
}
