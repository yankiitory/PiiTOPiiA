import { clonePii } from './avatar.js';
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildCafe, buildArcade, buildBoutique } from './street-shops.js';

const limit = T.MathUtils.clamp;
const materials = new Map();
const enamel = { roughness: .46, flatShading: true, clearcoat: .58, clearcoatRoughness: .32 };
let bakedPaint;
function pixelFinish() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const pixels = ['#fdfbff', '#fff', '#eeebfa', '#f6f4ff'];
  for (let y=0;y<32;y++) for(let x=0;x<32;x++){
    const index = ((x*37 ^ y*19 ^ (x>>1)*(y>>1)*13) >>> 0) % 16;
    ctx.fillStyle = pixels[index<7?1:index<12?0:index<15?3:2];
    ctx.fillRect(x,y,1,1);
  }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.NearestFilter;
  map.minFilter = T.NearestMipmapLinearFilter;
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshPhysicalMaterial({...enamel,vertexColors:true,map});
}
function material(color) {
  if (color?.isMaterial) return color;
  if (!materials.has(color)) materials.set(color,new T.MeshPhysicalMaterial({...enamel,color}));
  return materials.get(color);
}
const cube = new T.BoxGeometry(1,1,1);
const globe = new T.SphereGeometry(1,16,10);
function mesh(parent, geometry, color, x,y,z) {
  const m = new T.Mesh(geometry,material(color));
  m.position.set(x,y,z);
  parent.add(m);
  return m;
}
function box(parent,x,y,z,w,h,d,color) {
  const m = mesh(parent,cube,color,x,y,z);
  m.scale.set(w,h,d);
  return m;
}
function ball(parent,x,y,z,rx,ry,rz,color) {
  const m = mesh(parent,globe,color,x,y,z);
  m.scale.set(rx,ry,rz);
  return m;
}
function cyl(parent,x,y,z,rt,rb,h,color,sides=16) {
  return mesh(parent,new T.CylinderGeometry(rt,rb,h,sides),color,x,y,z);
}
function label(parent,text,x,y,z,w,h,opts={}) {
  const surface = document.createElement('canvas');
  surface.width = Math.min(1200,Math.max(128,Math.round(w/h*96)));
  surface.height = 180;
  const g = surface.getContext('2d');
  if (opts.bg) { g.fillStyle = opts.bg; g.fillRect(0,0,surface.width,180); }
  g.font = opts.font || 'bold 96px Georgia';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (opts.stroke) {
    g.lineJoin='round'; g.lineWidth=5; g.strokeStyle=opts.stroke;
    g.strokeText(text,surface.width/2,92,surface.width*.95);
  }
  g.fillStyle=opts.ink || '#65445e';
  g.fillText(text,surface.width/2,92,surface.width*.95);
  const tex=new T.CanvasTexture(surface);
  tex.colorSpace=T.SRGBColorSpace;
  tex.magFilter=T.NearestFilter;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  m.position.set(x,y,z); parent.add(m); return m;
}
function rod(parent,a,b,r,color) {
  const from=new T.Vector3(...a),to=new T.Vector3(...b);
  const mid=from.clone().lerp(to,.5);
  const m=cyl(parent,mid.x,mid.y,mid.z,r,r,from.distanceTo(to),color,10);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),to.sub(from).normalize());
  return m;
}
const kit = {box,ball,cyl,label};

// Batch opaque set dressing by district. All the pastel solids share one draw
// material with vertex colors, while painted signs and glazing keep their maps.
function bake(group) {
  group.updateWorldMatrix(true,true);
  const inverse=group.matrixWorld.clone().invert();
  const pieces=[], originals=[];
  group.traverse(m=>{
    if (!m.isMesh || m.isInstancedMesh || !m.visible || !m.material?.isMeshStandardMaterial ||
        m.material.transparent || m.material.map || m.material.emissive?.getHex() ||
        m.material.side!==T.FrontSide || m.material.vertexColors) return;
    const geom=m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    if (!geom.attributes.normal) geom.computeVertexNormals();
    for (const key of Object.keys(geom.attributes)) if (!['position','normal'].includes(key)) geom.deleteAttribute(key);
    geom.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld));
    const colors=new Float32Array(geom.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3) m.material.color.toArray(colors,i);
    geom.setAttribute('color',new T.BufferAttribute(colors,3));
    const positions = geom.attributes.position;
    const normals = geom.attributes.normal;
    const uv = new Float32Array(positions.count*2);
    for (let i=0;i<positions.count;i++){
      const side = Math.abs(normals.getX(i)) > Math.abs(normals.getZ(i));
      const top = Math.abs(normals.getY(i)) > .7;
      uv[i*2] = (side && !top ? positions.getZ(i) : positions.getX(i))*.36;
      uv[i*2+1] = (top ? positions.getZ(i) : positions.getY(i))*.36;
    }
    geom.setAttribute('uv',new T.BufferAttribute(uv,2));
    pieces.push(geom); originals.push(m);
  });
  if (!pieces.length) return;
  const joined=mergeGeometries(pieces);
  const model=new T.Mesh(joined,bakedPaint ??= pixelFinish());
  for (const original of originals) {
    // Keep any nested decorative geometry at its world transform.
    for(const child of [...original.children]) group.attach(child);
    original.removeFromParent();
  }
  pieces.forEach(g=>g.dispose());
  model.castShadow=model.receiveShadow=true; group.add(model);
}
function sidewalk(root) {
  box(root,0,-.27,.9,110,.5,9.4,'#c8abc3');
  // Soft rose and cream pavers make the walking lane continuous across blocks.
  const peach=['#e4c4ef','#f3d9ed','#d9caf9','#f7e6f6'];
  for(let row=0;row<6;row++) for(let i=-23;i<24;i++) {
    box(root,i*1.9+(row%2)*.95,-.006,-.35+row*.98,1.875,.056,.95,peach[Math.abs(i*3+row)%4]);
  }
  for(let i=-34;i<=34;i++) box(root,i*1.32,-.09,5.19,1.3,.27,.42,i%2?'#c6dbe1':'#fff0d8');
  box(root,0,-.43,9.6,115,.4,8.5,'#a298c1');
  for(let i=-18;i<=18;i++) box(root,i*3.1,-.214,9.3,1.65,.015,.13,'#ffefcc');
  for(let x of [-12,12]) for(let i=0;i<9;i++) box(root,x,-.21,5.8+i*.82,2.35,.021,.42,'#fdf2e3');
}
function addLamp(parent,x) {
  const ink='#786d94', enamel='#91d5d2', cream='#ffedbb';
  cyl(parent,x,.14,1.1,.29,.37,.27,ink);
  cyl(parent,x,1.8,1.1,.073,.102,3.55,enamel);
  for(const y of [.32,.52,3.48]) cyl(parent,x,y,1.1,.13,.14,.1,ink);
  rod(parent,[x,3.4,1.1],[x+.38,3.95,1.1],.06,enamel);
  rod(parent,[x+.38,3.95,1.1],[x+.8,3.95,1.1],.06,enamel);
  cyl(parent,x+.8,3.81,1.1,.11,.44,.26,ink,10);
  ball(parent,x+.8,3.6,1.1,.32,.27,.32,cream);
}
function candyTree(root,x,z,scale) {
  const tree=new T.Group();root.add(tree);tree.position.set(x,0,z);tree.scale.setScalar(scale);
  cyl(tree,0,.12,0,.58,.7,.24,'#c9b3cb',10);
  cyl(tree,0,.36,0,.64,.53,.43,'#ffdbcd',10);
  cyl(tree,0,1.38,0,.11,.15,2,'#a38187',9);
  const foliage=['#a8e3c4','#bdedbc','#97d6c4'];
  for(const [i,p] of [[-.5,2.15,.1,.65],[.52,2.39,-.1,.66],[0,2.93,.05,.83]].entries()){
    ball(tree,...p.slice(0,3),p[3],p[3]*1.08,p[3],foliage[i]);
  }
  for(let i=0;i<9;i++){
    const angle=i*2.4;
    ball(tree,.65*Math.cos(angle),2.04+(i%4)*.28,.49+.18*Math.sin(angle),.105,.112,.1,i%2?'#ffbdd4':'#ffde9c');
  }
}
function skyline(scene) {
  // Distant morning cloud banks, broad enough to hold their shape in parallax.
  const clouds = new T.Group();
  scene.add(clouds);
  for (let i=0;i<13;i++) {
    const x=i*10-60, y=11.5+Math.sin(i*2.7)*3, z=-19-(i%3)*4;
    const w=1.1+(i%4)*.32;
    for (const [dx,dy,r] of [[-1,0,.86],[-.26,.28,1.03],[.62,.15,.88],[1.28,-.03,.62]]) {
      ball(clouds,x+dx*w,y+dy*w,z,w*r,r*w*.53,.35,'#fbfffb');
    }
  }
  bake(clouds);
  for(let band=0;band<2;band++) {
    const group=new T.Group(); scene.add(group);
    for(let i=-24;i<=24;i++) {
      const n=Math.abs(Math.sin(i*341.7+band*47));
      const x=i*3.45+(band?1:0), h=3+n*9, z=band?-13:-24;
      const palette=band?['#bedcf1','#d4c9ec','#b8deed']:['#cae5fa','#e2daf4','#c0e9f4'];
      box(group,x,h/2-1,z,2.7+n,h,2,palette[Math.abs(i)%3]);
      box(group,x,h-.8,z,1.8,.42,1.8,palette[(Math.abs(i)+1)%3]);
      if(i%3===0) rod(group,[x,h-.7,z],[x,h+.6,z],.037,'#b5cddd');
      if(band) for(let row=0;row<Math.floor(h/1.1)-1;row++) for(let col=-1;col<=1;col++)
        box(group,x+col*.72,row*1.05+.6,z+1.018,.32,.46,.025,'#b3ccdb');
    }
    bake(group);
  }
}
function makeCar(color) {
  const car=new T.Group();
  box(car,0,.63,0,2.95,.59,1.04,color);
  ball(car,1.32,.64,0,.44,.32,.52,color);
  ball(car,-1.32,.64,0,.43,.3,.51,color);
  ball(car,-.13,.93,0,1.05,.58,.51,color);
  for (const z of [-.45,.45]){
    for(let i=0;i<2;i++) {
      const glass=box(car,-.55+i*.74,1.08,z,.62,.39,.047,'#a9e3e7'); glass.rotation.z=i?-.10:.10;
      box(car,-.53+i*.74,.79,z*1.19,.19,.045,.04,'#fff2db');
    }
    for(const x of [-.93,.97]){
      const wheel=cyl(car,x,.33,z,.29,.29,.17,'#615775');wheel.rotation.x=Math.PI/2;
      const hub=cyl(car,x,.33,z*1.23,.14,.14,.036,'#fdf4db');hub.rotation.x=Math.PI/2;
    }
  }
  box(car,1.59,.63,.38,.09,.19,.2,'#fff3c5');
  box(car,-1.56,.64,.39,.1,.12,.19,'#f795ac');
  bake(car);
  // Cars move through the baked morning light. Their ground contact follows
  // the chassis without re-rendering the entire street's shadow map.
  car.traverse(part => { part.castShadow=false; });
  const contact = new T.Mesh(new T.CircleGeometry(1,24),
    new T.MeshBasicMaterial({color:'#5a5579',transparent:true,opacity:.24,depthWrite:false}));
  contact.rotation.x=-Math.PI/2;
  contact.scale.set(1.7,.66,1);
  contact.position.y=.008;
  car.add(contact);
  return car;
}
function skyTraffic(scene) {
  const balloon=new T.Group(); scene.add(balloon);
  const balloonColors=['#f8b9d5','#fbf0b8','#a8e5dc','#c4b8ed'];
  for(let i=0;i<12;i++){
    const a=2*Math.PI*i/12;
    const piece=new T.SphereGeometry(1.04,4,12,a,Math.PI/6);
    mesh(balloon,piece,balloonColors[i%4],0,0,0).scale.set(1,1.16,1);
  }
  cyl(balloon,0,-1.08,0,.39,.22,.38,'#dd9aba');
  for (const side of [-1,1]) rod(balloon,[side*.32,-1.14,0],[side*.22,-1.7,0],.026,'#a38d9d');
  box(balloon,0,-1.75,0,.51,.32,.43,'#debb91');bake(balloon);
  const birds=[];
  for(let i=0;i<6;i++){
    const bird=new T.Group();scene.add(bird);
    const wings=[-1,1].map(side=>{
      const wing=new T.Group(); bird.add(wing);
      const feather=ball(wing,side*.19,.04,0,.23,.055,.085,'#848ca7');
      feather.rotation.z=side*.29;return wing;
    });
    birds.push({bird,wings});
  }
  return t=>{
    balloon.position.set((t*.44+18)%106-52,10.9+Math.sin(t*.46)*.24,-9);
    balloon.rotation.z=.044*Math.sin(t*.6);
    birds.forEach(({bird,wings},i)=>{
      bird.position.set(((t*(.78+i*.045)+i*17+32)%110)-55,8.3+(i%4)*.85+Math.sin(t*.7+i)*.24,-7-i%3*3);
      wings.forEach((wing,k)=>{wing.rotation.z=(k?1:-1)*Math.sin(t*5+i)*.32;});
    });
  };
}

export async function showStreet(menu,character) {
  const page=menu.querySelector('.street-view'), canvas=page.querySelector('canvas');
  const walker=page.querySelector('.street-walker'), step=walker.firstElementChild;
  const avatar=await clonePii(character);
  step.replaceChildren(avatar);
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:true,powerPreference:'high-performance'});
  renderer.toneMapping=T.LinearToneMapping;
  renderer.toneMappingExposure=1.10;
  renderer.setClearColor(0,0);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  const scene=new T.Scene();
  scene.fog=new T.FogExp2('#e8e8fb',.024);
  const studio=new RoomEnvironment();
  const reflections=new T.PMREMGenerator(renderer);
  scene.environment=reflections.fromScene(studio,.09).texture;
  scene.environmentIntensity=.42;
  studio.dispose();
  reflections.dispose();
  const camera=new T.PerspectiveCamera(35,16/9,.1,130);
  const rim=new T.DirectionalLight('#c6dfff',1.25);
  rim.position.set(22,16,-25);
  scene.add(rim,new T.HemisphereLight('#f5fbff','#c0b5eb',1.19));
  const sun=new T.DirectionalLight('#fffdff',2.55);
  sun.position.set(-23,38,20);scene.add(sun);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-44,right:44,top:22,bottom:-22,far:110});
  sun.shadow.mapSize.set(4096,2048);sun.shadow.bias=-.00022;sun.shadow.normalBias=.025;
  const pavement=new T.Group();scene.add(pavement);sidewalk(pavement);
  for(const x of [-35,-12.1,11.8,34]) addLamp(pavement,x);
  for(const [x,z,s] of [[-35.7,-.7,1.28],[-12.5,-.46,1.15],[11.7,-.55,1.26],[35.7,-.65,1.52]]) candyTree(pavement,x,z,s);
  bake(pavement);skyline(scene);
  for(const [i,builder] of [buildCafe,buildArcade,buildBoutique].entries()){
    const block=builder(T,kit);block.position.x=(i-1)*24;scene.add(block);bake(block);
  }
  const moveSky=skyTraffic(scene);
  const cars=['#ecadbe','#9ed6dd','#c0afd9','#f5cc96'].map(makeCar);
  cars.forEach(car=>scene.add(car));
  const centers=[-24,0,24];
  let x=centers[0],z=2.4,camX=x,direction=1;
  let destination=null;
  const keys=new Set();
  function reset(){keys.clear();destination=null;}
  const active=()=>location.hash==='#pii-street' && !menu.inert;
  window.addEventListener('blur',reset);
  window.addEventListener('popstate',reset);
  for(const name of ['keydown','keyup']) window.addEventListener(name,e=>{
    if(!active() || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    if(name==='keydown'){
      if(e.key==='ArrowLeft' || e.key==='ArrowRight') destination=null;
      keys.add(e.key);
    } else keys.delete(e.key);
  });
  for(const [i,control] of [...menu.querySelectorAll('.menu-move')].entries()){
    const sign=i?1:-1;
    control.setAttribute('aria-label',i?'오른쪽 구역으로 이동':'왼쪽 구역으로 이동');
    control.addEventListener('click',()=>{
      if(!active()) return;
      const origin=destination ?? x;
      const ordered=sign===1?centers:[...centers].reverse();
      destination=ordered.find(center=>(center-origin)*sign>.15) ?? null;
    });
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anchor=new T.Vector3();
  let last=0,time=0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt=limit((now-last)/1000,0,.065);last=now;
    if(!active() || document.hidden) {reset();return;}
    time+=dt;
    const dx=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
    const dz=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'));
    const norm=Math.hypot(dx,dz)||1;
    const oldX=x,oldZ=z;
    x=limit(x+dx/norm*dt*6.3,-34.5,34.5);z=limit(z+dz/norm*dt*2.1,1.15,4.7);
    if(destination!==null){
      const remaining=destination-x;
      const stride=Math.min(Math.abs(remaining),dt*limit(Math.abs(remaining)*3,3.3,12.5));
      x+=Math.sign(remaining)*stride;
      if(stride===Math.abs(remaining)) destination=null;
    }
    if(x!==oldX) direction=Math.sign(x-oldX);
    walker.classList.toggle('walking',oldX!==x||oldZ!==z);
    // At the near edge of the pavement the visible span is narrower. Keep
    // the entire avatar in frame even at the two ends of the promenade.
    const cameraEnd=35.9-(20.5-z)*.53;
    camX+=(limit(x,-cameraEnd,cameraEnd)-camX)*(1-Math.exp(-dt*5));
    camera.position.set(camX,5.55,20.5);camera.lookAt(camX,2.95,0);camera.updateMatrixWorld();
    anchor.set(x,.08,z).project(camera);
    walker.style.transform=`translate(${(anchor.x+1)*960}px,${(1-anchor.y)*540}px) scale(${18/(20.5-z)})`;
    step.style.scale=`${direction===1?1:-1} 1`;
    moveSky(reduced?0:time);
    cars.forEach((car,i)=>{
      const right=i%2===0;
      const distance=((reduced?0:time)*(right?4.5:3.9)+i*29+10)%110;
      car.position.set(right?distance-55:55-distance,-.20,right?7.15:10.4);
      car.rotation.y=right?0:Math.PI;
    });
    renderer.render(scene,camera);
  }
  menu.dataset.street='true';page.hidden=false;
  for(const el of menu.querySelectorAll('.menu-scenery,.menu-destination')) el.inert=true;
  function resize(){const width=Math.min(1000,Math.round(menu.getBoundingClientRect().width*devicePixelRatio));renderer.setSize(Math.max(1,width),Math.max(1,Math.round(width*9/16)),false);}
  new ResizeObserver(resize).observe(menu);resize();
  page.focus({preventScroll:true});
  frame(performance.now());
}
