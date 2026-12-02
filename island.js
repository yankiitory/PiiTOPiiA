import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const tau = Math.PI * 2;
const radius = 5.6;
const depth = 5.05;
const colors = {
  cream: '#faf9ff', gold: '#cae88c', lavender: '#bba3ed', plum: '#917eaf',
  tile: '#73b9e4', teal: '#95d6f1', blue: '#6485a6', rose: '#ceb5f2',
};
const makeTexture = (width, height, paint) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'));
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
};

function dots(base, accent, count, size) {
  const texture = makeTexture(128, 128, ctx => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = accent;
    for (const [x, y] of [[32, 32], [96, 96]]) {
      ctx.beginPath(); ctx.arc(x, y, size, 0, tau); ctx.fill();
    }
  });
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(...count);
  return texture;
}

// A painted circular plan keeps the avenues, paving and boundaries aligned with the buildings.
function townPlan() {
  return makeTexture(1024, 1024, ctx => {
    ctx.translate(512, 512);
    ctx.scale(512 / radius, 512 / radius);
    ctx.fillStyle = '#cae88c';
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    const zones = [
      [-3.1, .9, 2.1, 2.45, '#d7eff9'], [-1.45, -2.1, 2.75, 2.05, '#cae88c'],
      [3.38, 1.2, 1.92, 2.55, '#ceb5f2'], [2.85, -2.6, 1.85, 1.7, '#ceb5f2'],
    ];
    for (const [x, z, rx, rz, color] of zones) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.ellipse(x, z, rx, rz, 0, 0, tau); ctx.fill();
    }
    let seed = 24;
    const rand = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 5900; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff32' : '#37795c15';
      ctx.fillRect((rand() - .5) * 11.2, (rand() - .5) * 11.2, .025 + rand() * .06, .023);
    }
    const route = new Path2D();
    route.arc(0, 0, 5.12, 0, tau);
    for (const [x, z] of [[-4.95,1.3],[-.95,-4.9],[4.9,-1.4],[3.95,3.65],[-1.55,4.9]]) {
      route.moveTo(0, 2); route.quadraticCurveTo(x * .78, 1.5 + (z - 1.5) * .23, x, z);
    }
    for (const [width, color] of [[.48,'#917eaf'],[.4,'#faf9ff'],[.29,'#dcd4ed']]) {
      ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke(route);
    }
    ctx.fillStyle = '#ceb5f2';
    ctx.beginPath(); ctx.arc(0, 2.5, 1.6, 0, tau); ctx.fill();
    for (const r of [.94,1.18,1.44,1.57]) {
      ctx.beginPath(); ctx.arc(0,2.5,r,0,tau); ctx.lineWidth=.035; ctx.strokeStyle='#faf9ff'; ctx.stroke();
    }
  });
}

export function createIsland() {
  const root = new T.Group();
  const dancing = [];
  const elapsed = { value: 0 };
  const paints = new Map();
  function material(color) {
    if (color.isMaterial) return color;
    if (!paints.has(color)) paints.set(color, new T.MeshPhysicalMaterial({ color, roughness: .46, flatShading: true, clearcoat: .58, clearcoatRoughness: .32 }));
    return paints.get(color);
  }
  function add(parent, geometry, color, x=0, y=0, z=0) {
    const mesh = new T.Mesh(geometry, material(color));
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  }
  function at(x,z,angle=0) {
    const group = new T.Group();
    group.position.set(x,.035,z);
    group.rotation.y = angle;
    root.add(group);
    return group;
  }
  const cyl = (p,x,y,z,rt,rb,h,c,n=12) => add(p,new T.CylinderGeometry(rt,rb,h,n),c,x,y,z);
  const box = (p,x,y,z,w,h,d,c) => add(p,new T.BoxGeometry(w,h,d),c,x,y,z);
  function oval(p,x,y,z,w,h,d,c) {
    const m = add(p,new T.SphereGeometry(1,16,10),c,x,y,z);
    m.scale.set(w,h,d);
    return m;
  }
  function ring(p,x,y,z,r,t,c) {
    const m = add(p,new T.TorusGeometry(r,t,6,40),c,x,y,z);
    m.rotation.x = Math.PI/2;
    return m;
  }
  function line(p,points,r,c) {
    const path = new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
    return add(p,new T.TubeGeometry(path,16,r,5,false),c);
  }
  function star(p,x,y,z,r,c) {
    const shape = new T.Shape();
    for (let i=0; i<10; i++) {
      const a = Math.PI/2 + i*Math.PI/5, len = r*(i%2 ? .48 : 1);
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(a)*len,Math.sin(a)*len);
    }
    shape.closePath();
    return add(p,new T.ExtrudeGeometry(shape,{depth:r*.16,bevelEnabled:false}),c,x,y,z);
  }
  function arch(p,x,y,z,w,h,c) {
    const s=new T.Shape();
    s.moveTo(-w/2,0); s.lineTo(w/2,0); s.lineTo(w/2,h-w/2);
    s.absarc(0,h-w/2,w/2,0,Math.PI,false); s.closePath();
    return add(p,new T.ExtrudeGeometry(s,{depth:.035,bevelEnabled:false}),c,x,y,z);
  }

  const skin = new T.MeshPhysicalMaterial({
    map:dots('#a8dcfa','#a8dcfa',[12,5],9), flatShading:true, roughness:.53, clearcoat:.53, clearcoatRoughness:.37,
  });
  skin.onBeforeCompile = shader => {
    shader.uniforms.worldTime = elapsed;
    shader.fragmentShader = 'uniform float worldTime;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec2 cell = vMapUv * 2.0;
      cell.x += mod(floor(cell.y), 2.0) * .5;
      vec2 p = fract(cell) - .5;
      float size = .24 + .095 * sin(worldTime * 2.0 + dot(floor(cell), vec2(.87, 1.36)));
      float angle = atan(p.x, p.y);
      float sector = mod(angle + .6283185, 1.256637) - .6283185;
      vec2 q = length(p) * vec2(cos(sector), abs(sin(sector)));
      float edge = dot(q - vec2(size, 0.), normalize(vec2(.31, .45)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.96, .99, .91), 1. - smoothstep(-.012, .012, edge));
    `);
  };
  add(root,new T.SphereGeometry(radius,64,16,0,tau,Math.PI/2,Math.PI/2),skin).scale.y=depth/radius;
  const land = add(root,new T.CircleGeometry(radius,80),new T.MeshPhysicalMaterial({ map:townPlan(), roughness:.65, clearcoat:.32, clearcoatRoughness:.48 }));
  land.rotation.x=-Math.PI/2;
  ring(root,0,.02,0,radius-.035,.052,'#cae88c');

  // Sweep a bob around the cut rim. Long pointed side locks frame a short fringe.
  const pos=[], uv=[], indices=[];
  for (let j=0;j<=12;j++) for (let i=0;i<=144;i++) {
    const a=i/144*tau, angle=Math.acos(Math.cos(a)), t=j/12;
    const side=Math.exp(-Math.pow((angle-1.16)/.25,2));
    const rear=T.MathUtils.smoothstep(angle,1.24,1.82);
    const hem=.42+.08*Math.cos(a*3)+3.34*side+2.69*rear+.10*Math.sin(a*11)*rear;
    const y=-.035-t*hem;
    const r=radius*Math.sqrt(1-(y/depth)**2)+.068+.45*side*t*t;
    pos.push(r*Math.sin(a),y,r*Math.cos(a));
    uv.push(i/144*11, -y*.37);
    if(j && i) {const k=j*145+i; indices.push(k-146,k,k-145,k-146,k-1,k);}
  }
  const hair=new T.BufferGeometry();
  hair.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  hair.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); hair.setIndex(indices);hair.computeVertexNormals();
  add(root,hair,new T.MeshPhysicalMaterial({map:dots('#bba3ed','#faf9ff',[1,1],22),side:T.DoubleSide, roughness:.47, clearcoat:.6, clearcoatRoughness:.33 }));
  const {cream,gold,lavender,plum,tile,teal,blue,rose}=colors;
  function flag(p,x,y,z,c) {
    cyl(p,x,y+.20,z,.016,.022,.48,gold,6);
    const s=new T.Shape();s.moveTo(0,0);s.lineTo(.44,-.06);s.lineTo(.31,-.14);s.lineTo(.42,-.21);s.lineTo(0,-.17);s.closePath();
    add(p,new T.ExtrudeGeometry(s,{depth:.021,bevelEnabled:false}),c,x,y+.42,z);
  }
  function spire(p,x,z,r,h,roof) {
    cyl(p,x,h/2,z,r*.90,r,h,cream);
    cyl(p,x,.19,z,r*1.06,r*1.1,.32,lavender);
    cyl(p,x,h-.14,z,r*1.14,r*.94,.31,'#bba3ed');
    cyl(p,x,h+.02,z,r*1.15,r*1.15,.09,'#faf9ff');
    arch(p,x,h*.53,z+r*.90,r*.58,h*.29,blue);
    cyl(p,x,h+r*.85,z,.035,r*1.30,r*1.67,roof);
    for(const t of [.13,.44,.72]) ring(p,x,h+r*1.67*t,z,r*1.30*(1-t),.029,'#cae88c');
    oval(p,x,h+r*1.73,z,.073,.093,.073,gold);
    flag(p,x,h+r*1.74,z,rose);
  }
  function castle() {
    const p=at(-.95,-2.3,.06);
    dancing.push(p);
    box(p,0,.10,0,3.05,.20,2.26,'#bba3ed');
    box(p,0,.77,0,2.62,1.36,1.85,'#faf9ff');
    for(let i=-3;i<=3;i++) box(p,i*.36,1.52,.86,.23,.28,.28,cream);
    spire(p,0,-.18,.70,2.70,'#73b9e4');
    for(const x of [-1.25,1.25]) {
      spire(p,x,-.78,.41,2.14,'#bba3ed'); spire(p,x,.82,.44,1.59,'#ceb5f2');
    }
    arch(p,0,.18,.94,.99,1.18,'#917eaf');
    arch(p,0,.18,.99,.75,1.02,plum);
    for(const x of [-.21,-.07,.07,.21]) box(p,x,.59,1.032,.022,.69,.035,'#917eaf');
    for(const side of [-1,1]) {
      for(let i=0;i<5;i++) box(p,side*(.63+(i%2)*.14),.34+i*.21,.932,.18,.064,.036,'#dcd4ed');
    }
    for(const side of [-1,1]) {
      box(p,side*.68,.70,.97,.12,1.08,.18,cream);
      box(p,side*.68,.20,1.01,.22,.22,.26,lavender);
      box(p,side*.68,1.21,1.01,.21,.14,.24,lavender);
      arch(p,side*.35,1.66,.47,.26,.55,blue);
      box(p,side*.35,1.88,.51,.028,.41,.024,cream);
    }
    // A recessed rose window and raised leadwork give the keep a readable focal point.
    const pane=oval(p,0,2.24,.525,.28,.28,.06,blue);
    const tracery=ring(p,0,2.24,.586,.235,.035,cream);
    tracery.rotation.x=0;
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3;
      const spoke=box(p,.108*Math.sin(a),pane.position.y+.108*Math.cos(a),.593,.026,.215,.02,cream);
      spoke.rotation.z=-a;
    }
    star(p,0,1.35,1.04,.19,gold);
    for(let i=0;i<3;i++) box(p,0,.14-i*.04,1.12+i*.12,1.05+i*.10,.09,.21,'#dcd4ed');
  }
  function city() {
    const p=at(-3.25,.40,.21);
    dancing.push(p);
    const blocks=[[-.65,-.66,.80,2.19,'#95d6f1'],[.36,-.66,.81,1.73,'#ceb5f2'],[-.79,.33,.82,1.12,'#ceb5f2'],[.25,.39,.98,1.20,'#95d6f1']];
    for(const [x,z,w,h,c] of blocks) {
      box(p,x,h/2,z,w,h,.79,c);
      box(p,x,h,z,w+.08,.10,.86,cream);
      box(p,x+.10,h+.13,z,.38,.24,.43,c);
      for(let floor=.57;floor<h-.11;floor+=.34) {
        for(const side of [-1,0,1]) box(p,x+side*w*.28,floor,z+.403,w*.16,.19,.026,'#6485a6');
        for(const side of [-1,1]) box(p,x+w*.505,floor,z+side*.21,.024,.18,.17,'#d7eff9');
      }
      if(h>2) {
        cyl(p,x,h+.38,z,.18,.18,.38,'#bba3ed',10);
        cyl(p,x,h+.64,z,0,.22,.16,tile,10);
        ring(p,x,h+.38,z,.18,.019,cream);
        cyl(p,x+.27,h+.34,z+.19,.015,.022,.63,plum,6);
      }
      for(const side of [-1,1]) {
        const bx=x+side*w*.32;
        box(p,bx,.25,z+.406,w*.25,.30,.044,cream);
        box(p,bx,.25,z+.438,w*.21,.22,.027,tile);
        box(p,bx,.11,z+.45,w*.29,.061,.10,lavender);
        box(p,bx,.26,z+.459,.018,.19,.018,cream);
      }
      box(p,x,.22,z+.41,.23,.42,.03,blue);
      box(p,x+.065,.19,z+.44,.026,.07,.025,gold);
      for(let i=0;i<5;i++){
        const stripe=box(p,x+(i-2)*w*.20,.47,z+.52,w*.20,.071,.28,i%2?cream:rose);
        stripe.rotation.x=.23;
      }
    }
  }
  function cupcake() {
    const p=at(3.05,1.15,-.24);
    dancing.push(p);
    cyl(p,0,.12,0,1.20,1.28,.22,'#ceb5f2',28);
    cyl(p,0,.69,0,1.00,.82,1.02,'#95d6f1',24);
    for(let i=0;i<24;i++){
      const a=tau*i/24;
      line(p,[[.82*Math.sin(a),.24,.82*Math.cos(a)],[.99*Math.sin(a),1.12,.99*Math.cos(a)]],.034,i%2?'#f6fbdc':'#73b9e4');
    }
    oval(p,0,1.23,0,1.11,.48,1.11,'#faf9ff');
    for(let i=0;i<12;i++){
      const a=tau*i/12;
      oval(p,.83*Math.cos(a),1.40,.83*Math.sin(a),.31,.25,.31,'#faf9ff');
    }
    const swirl=[];
    for(let i=0;i<=100;i++){
      const t=i/100,a=t*tau*2.7, r=.78*(1-t);
      swirl.push(new T.Vector3(Math.cos(a)*r,1.50+t*.95,Math.sin(a)*r));
    }
    // A tapered, fluted ribbon gives the frosting a piped cross-section.
    const piping=new T.TubeGeometry(new T.CatmullRomCurve3(swirl),96,.255,12,false);
    const path=piping.parameters.path;
    const vertices=piping.attributes.position;
    const point=new T.Vector3();
    for(let row=0;row<=96;row++) {
      const t=row/96, center=path.getPointAt(t);
      for(let col=0;col<=12;col++) {
        const i=row*13+col;
        const taper=(1-.80*t*t)*(col%2 ? .85 : 1.13);
        point.fromBufferAttribute(vertices,i).sub(center).multiplyScalar(taper).add(center);
        vertices.setXYZ(i,point.x,point.y,point.z);
      }
    }
    piping.computeVertexNormals();
    add(p,piping,'#ceb5f2');
    oval(p,0,2.53,0,.21,.21,.21,'#917eaf');
    line(p,[[0,2.65,0],[.05,2.84,0],[.18,2.90,.02]],.027,'#9acd73');
    for(let i=0;i<15;i++){
      const a=i*2.4, t=(i%5)/6;
      const m=box(p,(.90-t*.67)*Math.cos(a),1.66+t*.86,(.90-t*.67)*Math.sin(a),.125,.045,.047,[cream,teal,gold][i%3]);m.rotation.y=a;
    }
    arch(p,0,.18,.94,.53,.77,cream);arch(p,0,.18,.99,.39,.64,'#bba3ed');
    oval(p,.11,.44,1.04,.038,.038,.026,gold);
    for(const x of [-.65,.65]) oval(p,x,.75,.67,.12,.15,.072,'#faf9ff');
  }
  function observatory() {
    const p=at(2.85,-2.24,-.12);
    dancing.push(p);
    cyl(p,0,.20,0,.99,1.12,.40,'#73b9e4');
    cyl(p,0,1.70,0,.43,.71,2.91,'#95d6f1',10);
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      line(p,[[.69*Math.cos(a),.43,.69*Math.sin(a)],[.51*Math.cos(a+.28),1.9,.51*Math.sin(a+.28)],[.43*Math.cos(a+.45),3.00,.43*Math.sin(a+.45)]],.035,'#cae88c');
    }
    cyl(p,0,3.22,0,1.10,.48,.49,'#bba3ed',20);
    cyl(p,0,3.53,0,.89,1.10,.17,'#d3ed96',20);
    oval(p,0,3.62,0,.72,.54,.72,'#95d6f1');
    for(let i=0;i<10;i++){
      const a=tau*i/10;
      oval(p,.980*Math.cos(a),3.40,.980*Math.sin(a),.107,.091,.107,'#6485a6');
    }
    for(let i=0;i<8;i++) {
      const a=tau*i/8;
      line(p,[[.72*Math.sin(a),3.63,.72*Math.cos(a)],[.51*Math.sin(a),4.01,.51*Math.cos(a)],[.08*Math.sin(a),4.15,.08*Math.cos(a)]],.020,cream);
    }
    const orbit=ring(p,0,3.56,0,1.35,.043,gold);
    orbit.rotation.set(1.39,.24,-.18);
    cyl(p,0,4.24,0,.026,.055,.38,gold);
    star(p,0,4.56,0,.24,'#cae88c');
  }
  const streams = [];
  const waterHome = new T.Vector3();
  function fountain() {
    const p=at(0,2.5);
    cyl(p,0,.13,0,1.22,1.29,.23,'#bba3ed',28);
    cyl(p,0,.27,0,1.13,1.19,.13,'#95d6f1',28);
    ring(p,0,.32,0,1.15,.075,'#faf9ff');
    cyl(p,0,.53,0,.18,.34,.49,'#faf9ff');
    cyl(p,0,.82,0,.64,.21,.26,'#bba3ed',18);
    cyl(p,0,.97,0,.58,.58,.05,'#95d6f1',18);
    ring(p,0,.97,0,.60,.045,cream);
    for(let i=0;i<7;i++){
      const a=tau*i/7;
      streams.push(line(p,[[.39*Math.cos(a),.97,.39*Math.sin(a)],[.61*Math.cos(a),1.10,.61*Math.sin(a)],[.93*Math.cos(a),.35,.93*Math.sin(a)]],.030,'#d7eff9').geometry.parameters.path);
    }
    waterHome.copy(p.position);
    for(let i=0;i<7;i++) {
      const a=tau*i/7;
      ring(p,.92*Math.cos(a),.35,.92*Math.sin(a),.12,.016,cream);
    }
    cyl(p,0,1.18,0,.048,.10,.46,'#95d6f1');
    star(p,0,1.53,0,.24,gold);
  }
  function tree(x,z,size) {
    const p=at(x,z);p.scale.setScalar(size);
    cyl(p,0,.34,0,.091,.13,.68,'#917eaf',7);
    add(p,new T.IcosahedronGeometry(.54,0),'#9acd73',0,.91,0).scale.y=1.18;
    add(p,new T.IcosahedronGeometry(.34,0),'#9acd73',-.23,1.14,.03);
  }
  castle(); city(); cupcake(); observatory(); fountain();
  for(const [x,z,s] of [[-4.1,-1.95,.87],[-3.7,-2.8,.72],[-2.9,2.9,.63],[-3.6,3.1,.52],[3.9,-1.15,.74],[1.05,-4.37,.66],[1.85,-4.13,.81],[2.65,3.51,.58],[-1.65,3.83,.55]]) tree(x,z,s);
  for(const [x,z] of [[-1.43,1.38],[1.43,1.38],[-1.20,3.94],[1.20,3.94]]) {
    cyl(root,x,.30,z,.038,.065,.55,plum,7);
    oval(root,x,.64,z,.12,.16,.12,'#cae88c');
    cyl(root,x,.82,z,0,.15,.12,lavender,8);
  }

  // Low flower beds follow the plaza rather than blocking its connecting paths.
  for(const [x,z] of [[-2.18,2.38],[-2.98,-2.86],[1.52,-.89],[2.23,3.77],[-1.94,3.42]]) {
    const p=at(x,z,.20);
    oval(p,0,.14,0,.49,.21,.28,'#9acd73');
    for(let i=0;i<5;i++) {
      const a=i*2.39;
      oval(p,.32*Math.cos(a),.28+.03*(i%2),.16*Math.sin(a),.074,.068,.074,[rose,cream,gold][i%3]);
    }
  }

  // Batch each moving district independently so it can move as a unit.
  root.updateMatrixWorld(true);
  const districts = new Map([[root, new Map()], ...dancing.map(group => [group, new Map()])]);
  root.traverse(mesh=>{
    if(!mesh.isMesh) return;
    const district = districts.get(mesh.parent) ?? districts.get(root);
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
    geometry.applyMatrix4(mesh.matrixWorld);
    if(!geometry.attributes.uv) geometry.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count*2),2));
    if(!district.has(mesh.material)) district.set(mesh.material,[]);
    district.get(mesh.material).push(geometry);
  });
  const island = new T.Group();
  const movers = [];
  for(const [source, district] of districts) {
    const group = new T.Group();
    for(const [paint, geometries] of district) {
      const mesh = new T.Mesh(mergeGeometries(geometries),paint);
      mesh.castShadow=true;
      mesh.receiveShadow=true;
      group.add(mesh);
    }
    island.add(group);
    if (source !== root) movers.push(group);
  }
  const drops = new T.InstancedMesh(new T.IcosahedronGeometry(.053,0),
    new T.MeshBasicMaterial({ color:'#f2ffff' }), streams.length * 5);
  drops.frustumCulled = false;
  island.add(drops);
  const drop = new T.Object3D();
  function animate(time) {
    elapsed.value = time;
    movers.forEach((group, index) => {
      const bounce = .5 + .5 * Math.sin(time * 2.9 + index * 1.75);
      group.position.y = .23 * bounce * bounce;
    });
    for (const [index, stream] of streams.entries()) {
      for(let i=0; i<5; i++) {
        const t = (time*.95 + i/5 + index*.078) % 1;
        drop.position.copy(stream.getPointAt(t)).add(waterHome);
        drop.scale.setScalar(.65 + .43 * Math.sin(t * Math.PI));
        drop.updateMatrix();
        drops.setMatrixAt(index * 5 + i, drop.matrix);
      }
    }
    drops.instanceMatrix.needsUpdate = true;
  }
  return { island, animate };
}
