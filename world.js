import { addFloatingSpaceObjects, addIslandOrbit } from './space.js';
import { destinationPanel } from './destination.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createIsland } from './island.js';
export { drawPark as drawMenuPark } from './park.js';


// Project a square pixel grid onto the two molded iris caps using their own surface planes.
function pupilUV(geometry, matrix) {
  const normal = new THREE.Vector3(0,1,0).applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(matrix));
  if (normal.z < 0) normal.negate();
  const across = new THREE.Vector3(0,1,0).cross(normal).normalize();
  const up = normal.clone().cross(across).normalize();
  const center = new THREE.Vector3().setFromMatrixPosition(matrix);
  const vertex = new THREE.Vector3();
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i=0;i<position.count;i++) {
    vertex.fromBufferAttribute(position,i).sub(center);
    uv.setXY(i,.5+vertex.dot(across)/1.18,.5+vertex.dot(up)/1.18);
  }
}

function pupilFinish(base) {
  const canvas = document.createElement('canvas');
  canvas.width=canvas.height=24;
  const ink=canvas.getContext('2d');
  ink.fillStyle='#000';
  ink.fillRect(0,0,24,24);
  const star = new Path2D();
  for(let i=0;i<10;i++) {
    const a=-Math.PI/2+i*Math.PI/5, r=i%2?5.3:11.8;
    star[i?'lineTo':'moveTo'](12+r*Math.cos(a),12+r*Math.sin(a));
  }
  star.closePath();
  ink.fillStyle='#fff8dc';
  for(let y=0;y<24;y++) for(let x=0;x<24;x++) {
    if(ink.isPointInPath(star,x+.5,y+.5)) ink.fillRect(x,y,1,1);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.magFilter=map.minFilter=THREE.NearestFilter;
  map.generateMipmaps=false;
  const iris=base.clone();
  iris.emissive.set('#fff9df');
  iris.emissiveMap=map;
  return iris;
}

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
  const { island: globe, animate, buildings, hitTargets } = createIsland();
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
  const faceLayers = [[], [], []];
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
    const pupil = /^(Cylinder002|Cylinder010)$/.test(node.name.replaceAll('.', ''));
    if (pupil) pupilUV(geometry, node.matrixWorld);
    faceLayers[pupil ? 2 : layer > .05 ? 0 : 1].push(geometry);
  });
  const faceGeometry = mergeGeometries(faceLayers.map(layer => mergeGeometries(layer)), true);
  const faceFinish = ['#c294e8', '#f0e2fd'].map(color => new THREE.MeshPhysicalMaterial({
    color, metalness: .43, roughness: .28, clearcoat: .94, clearcoatRoughness: .16, envMapIntensity: 1.04,
    side: THREE.DoubleSide,
  }));
  const iris = pupilFinish(faceFinish[0]);
  faceFinish.push(iris);
  const joinedFace = new THREE.Mesh(faceGeometry, faceFinish);
  joinedFace.castShadow = true;
  joinedFace.receiveShadow = true;
  globe.add(joinedFace);
  scene.add(globe);
  const animateSpace = addFloatingSpaceObjects(scene);
  const animateOrbit = addIslandOrbit(scene);
  const camera = new THREE.OrthographicCamera(-7.3, 7.3, 6.05, -6.05, .1, 100);
  camera.position.set(0, 10.6, 32);
  camera.lookAt(0, -.13, 0);
  const scenery = canvas.parentElement;
  const page = scenery.parentElement;
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const destination = destinationPanel(page, motion);
  const zoomScale = 1.43;
  const defaultLabel = canvas.getAttribute('aria-label');
  function dismissZoom() {
    if (destination.element.contains(document.activeElement)) canvas.focus({preventScroll:true});
    destination.close();
    delete scenery.dataset.zoomSide;
    for (const property of ['--zoom-x','--zoom-y','--zoom-scale']) {
      scenery.style.removeProperty(property);
    }
    selected = undefined;
    canvas.setAttribute('aria-label',defaultLabel);
    schedule();
  }
  function setZoom(side, x, height, minimumY) {
    const width = page.clientWidth;
    // Keep the selected building in view to the left of the destination card.
    const center = side === 'left' ? .395 : .35;
    const offset = Math.min(width*(center-zoomScale*.5), width*.59-x*zoomScale);
    scenery.style.setProperty('--zoom-x', `${offset}px`);
    scenery.style.setProperty('--zoom-y', `${Math.max(minimumY,height*(1-zoomScale))}px`);
    scenery.style.setProperty('--zoom-scale', zoomScale);
    scenery.dataset.zoomSide = side;
  }
  function zoomTo(building) {
    // Project onto the unzoomed composition so repeated clicks never flip sides
    // merely because the scenery has already been enlarged.
    const center = building.group.getWorldPosition(new THREE.Vector3());
    center.y += 1.2;
    center.project(camera);
    const x = canvas.offsetLeft + (center.x+1)*canvas.clientWidth/2;
    const y = canvas.offsetTop + (1-center.y)*canvas.clientHeight/2;
    const bounds = new THREE.Box3().setFromObject(building.group);
    let top = Infinity;
    for (const bx of [bounds.min.x,bounds.max.x]) for (const bz of [bounds.min.z,bounds.max.z]) {
      const corner = new THREE.Vector3(bx,bounds.max.y,bz).project(camera);
      top = Math.min(top,canvas.offsetTop+(1-corner.y)*canvas.clientHeight/2);
    }
    const safeTop = page.clientHeight*.105;
    setZoom(x < page.clientWidth/2 ? 'left' : 'right', x,
      THREE.MathUtils.clamp(y,page.clientHeight*.23,page.clientHeight*.48),
      safeTop-top*zoomScale);
  }
  let frame = 0;
  const start = performance.now();
  let lastRender = -Infinity;
  let selected;
  let selectedAt = 0;
  let rotation;
  const tau = Math.PI * 2;
  function select(building, focus = false, direction = 0) {
    selected = building;
    selectedAt = performance.now();
    canvas.setAttribute('aria-label', `${building.label} 선택됨. 드래그하거나 방향키로 회전`);
    if (focus) {
      const from = globe.rotation.y;
      const {x,z} = building.group.position;
      const target = -Math.atan2(x,z);
      let delta = THREE.MathUtils.euclideanModulo(target-from+Math.PI,tau)-Math.PI;
      if (direction && delta*direction<0) delta += direction*tau;
      // Re-align the map horizontally so landmarks remain above the rim.
      if (motion) rotation = {from,delta,pitch:globe.rotation.x,start:selectedAt};
      else globe.rotation.set(0,from+delta,0);
    }
    schedule();
  }
  function openBuilding(building) {
    select(building);
    zoomTo(building);
    destination.open(building.site);
  }
  function render(now = performance.now()) {
    frame = 0;
    if (page.dataset.street || page.dataset.laboratory) return;
    if (motion) schedule();
    if (page.inert) return;
    if (motion && now - lastRender < 30) return;
    lastRender = now;
    const time = motion ? (now - start) / 1000 : 0;
    if (rotation) {
      const progress = Math.min(1,(now-rotation.start)/730);
      const eased = 1-(1-Math.max(0,progress))**3;
      globe.rotation.y = rotation.from + rotation.delta*eased;
      globe.rotation.x = rotation.pitch*(1-eased);
      if (progress === 1) rotation = undefined;
    }
    animate(time, motion, selected, Math.max(0,(now-selectedAt)/1000));
    animateSpace(time);
    animateOrbit(time);
    const blink = THREE.MathUtils.smoothstep(time % 3.15, 2.40, 2.68) *
      (1 - THREE.MathUtils.smoothstep(time % 3.15, 2.75, 3.08));
    iris.emissiveIntensity = 1.20 * (1 - blink);
    renderer.render(scene, camera);

  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function size() {
    const bounds = page.getBoundingClientRect();
    if (!bounds.width) return;
    const width = bounds.width * canvas.clientWidth/page.clientWidth;
    const height = bounds.height * canvas.clientHeight/page.clientHeight;
    const density = Math.min(devicePixelRatio, 563 / height);
    renderer.setSize(Math.round(width * density), Math.round(height * density), false);
    camera.right = camera.top * width / height;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    schedule();
  }
  canvas.addEventListener('world-resume',()=>{dismissZoom();schedule();});
  const observer = new ResizeObserver(size);
  observer.observe(document.querySelector('.stage'));
  size();
  let pointer;
  const ray = new THREE.Raycaster();
  const screenPoint = new THREE.Vector2();
  const intersections = [];
  function buildingAt(clientX, clientY) {
    const bounds = canvas.getBoundingClientRect();
    screenPoint.set(2*(clientX-bounds.left)/bounds.width-1,1-2*(clientY-bounds.top)/bounds.height);
    ray.setFromCamera(screenPoint,camera);
    intersections.length=0;
    ray.intersectObject(globe,true,intersections);
    const first = intersections.find(hit=>{
      for(let object=hit.object;object;object=object.parent) if (!object.visible) return false;
      return true;
    });
    return hitTargets.get(first?.object);
  }
  // The list follows the districts around the rim. Use the facing angle for the
  // first step, then use the selected district as the starting point.
  function nextBuilding(direction) {
    if (page.dataset.street || page.dataset.laboratory) return;
    const distances = buildings.filter(building=>building!==selected).map(building=>{
      const {x,z}=building.group.position;
      const delta=-Math.atan2(x,z)-(rotation ? rotation.from+rotation.delta : globe.rotation.y);
      return {building, distance:THREE.MathUtils.euclideanModulo(delta*direction,tau)};
    }).filter(({distance})=>distance>.001 && distance<tau-.001);
    distances.sort((a,b)=>a.distance-b.distance);
    select(distances[0].building,true,direction);
  }
  page.querySelector('.menu-move-left').addEventListener('click',()=>nextBuilding(-1));
  page.querySelector('.menu-move-right').addEventListener('click',()=>nextBuilding(1));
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
    rotation = undefined;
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
    pointer = {id:event.pointerId,startX:event.clientX,startY:event.clientY,x:event.clientX,y:event.clientY,dragging:false};
  });
  canvas.addEventListener('pointermove', event => {
    if (!pointer) {
      canvas.toggleAttribute('data-target',Boolean(buildingAt(event.clientX,event.clientY)));
      return;
    }
    if (pointer.id !== event.pointerId) return;
    if (!pointer.dragging && Math.hypot(event.clientX-pointer.startX,event.clientY-pointer.startY)<5) return;
    pointer.dragging = true;
    canvas.removeAttribute('data-target');
    if (event.clientX === pointer.x && event.clientY === pointer.y) return;
    const speed = 6.25 / canvas.getBoundingClientRect().width;
    turn((event.clientX - pointer.x) * speed, (pointer.y - event.clientY) * speed);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });
  canvas.addEventListener('pointerup', event => {
    if (pointer?.id !== event.pointerId || pointer.dragging) return;
    if (scenery.dataset.zoomSide) {
      dismissZoom();
      return;
    }
    const building = buildingAt(event.clientX,event.clientY);
    if (building) openBuilding(building);
  });
  canvas.addEventListener('pointerleave',()=>canvas.removeAttribute('data-target'));
  canvas.addEventListener('lostpointercapture', () => { pointer = null; });
  page.addEventListener('click', event => {
    if (!page.dataset.street && !page.dataset.laboratory && event.target !== canvas && scenery.dataset.zoomSide && !destination.element.contains(event.target)) {
      dismissZoom();
    }
  }, {capture:true});
  page.addEventListener('keydown', event => {
    if (event.key === 'Escape' && scenery.dataset.zoomSide) {
      event.preventDefault();
      dismissZoom();
    }
  });
  canvas.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (scenery.dataset.zoomSide) dismissZoom();
      else if (selected) openBuilding(selected);
      else nextBuilding(1);
      return;
    }
    const delta = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[event.key];
    if (delta) { event.preventDefault(); turn(...delta); }
  });
  render();
  canvas.classList.add('world-ready');
}
