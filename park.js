import * as T from 'three';
import { displaySigns } from './signs.js';
import { addSpaceBackdrop } from './space.js';

export function drawPark(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: true });
  renderer.setSize(860, 484, false);
  const camera = new T.PerspectiveCamera(48, 16 / 9, .1, 180);
  camera.position.set(0, 4.4, 17);
  camera.lookAt(0, 3.8, -21);
  displaySigns(renderer, camera, canvas, addSpaceBackdrop);
}
