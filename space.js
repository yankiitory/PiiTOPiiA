import * as T from 'three';

function pixelStar() {
  const shape = new T.Shape();
  const outline = [[3,0],[4,0],[4,2],[7,2],[7,3],[6,3],[6,4],[5,4],[5,5],[6,5],[6,7],[5,7],[5,6],[4,6],[4,5],[3,5],[3,6],[2,6],[2,7],[1,7],[1,5],[2,5],[2,4],[1,4],[1,3],[0,3],[0,2],[3,2]];
  outline.forEach(([x,y],i)=>shape[i?'lineTo':'moveTo'](x-3.5,3.5-y));
  shape.closePath();
  const geometry=new T.ExtrudeGeometry(shape,{depth:1.15,bevelEnabled:false});
  geometry.scale(.14,.14,.14);
  return geometry;
}

function circledCross() {
  const ring=new T.Shape();
  ring.absarc(0,0,1.92,0,Math.PI*2,false);
  const inside=new T.Path();
  inside.absarc(0,0,1.64,0,Math.PI*2,true);
  ring.holes.push(inside);
  const plus=new T.Shape();
  const bar=.27, arm=1.40;
  const outline=[[-bar,-arm],[bar,-arm],[bar,-bar],[arm,-bar],[arm,bar],[bar,bar],
    [bar,arm],[-bar,arm],[-bar,bar],[-arm,bar],[-arm,-bar],[-bar,-bar]];
  outline.forEach(([x,y],i)=>plus[i?'lineTo':'moveTo'](x,y));
  plus.closePath();
  return new T.ExtrudeGeometry([ring,plus],{depth:.29,bevelEnabled:false,curveSegments:9});
}

export function addSpaceBackdrop(scene) {
  let seed=19;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const cross=circledCross(), dot=new T.BoxGeometry(1,1,1);
  const ink=new T.MeshLambertMaterial({flatShading:true});
  const point=new T.Object3D();
  const dotColors=['#cbc3ed','#b9d8ee','#e7c7e4','#c5e9df','#eee3bb'].map(color=>new T.Color(color));
  const crossColors=['#a6e0ef','#b8c6f3','#cfb7ef','#efc2e8','#f4bdca','#f6d0b0','#f8e9ae','#ccebab'].map(color=>new T.Color(color));
  const layers=[
    {z:-12,count:86,circles:11,w:62,h:37,speed:1.75},
    {z:-32,count:105,circles:11,w:96,h:54,speed:1.35},
    {z:-64,count:145,circles:14,w:153,h:91,speed:.96},
  ].map(({z,count,circles,w,h,speed},layer)=>{
    const crosses=new T.InstancedMesh(cross,ink,circles);
    const dots=new T.InstancedMesh(dot,ink,count);
    scene.add(crosses,dots);
    crosses.frustumCulled=dots.frustumCulled=false;
    const pieces=[];
    for(let i=0;i<circles;i++){
      const size=(.086+random()*.105)/(1+layer*.13);
      const x=(i+random()*.46)*w/circles;
      const y=(i%3-1)*h*.29+(random()-.5)*h*.22;
      pieces.push({mesh:crosses,i,size,x,y,phase:random()*Math.PI*2});
      crosses.setColorAt(i,crossColors[(i+layer*3)%crossColors.length]);
    }
    for(let i=0;i<count;i++){
      pieces.push({mesh:dots,i,size:.055+random()*.18,x:random()*w,y:(random()-.5)*h,phase:random()*Math.PI*2});
      dots.setColorAt(i,dotColors[Math.floor(random()*dotColors.length)]);
    }
    return {z,w,speed,crosses,dots,pieces};
  });

  return time=>{
    for(const {z,w,speed,crosses,dots,pieces} of layers){
      for(const {mesh,i,size,x,y,phase} of pieces){
        point.position.set((x+time*speed)%w-w/2,y+.22*Math.sin(time*.50+phase),z);
        point.rotation.set(.17+.22*Math.sin(time*.72+phase),.34+.43*Math.cos(time*.64+phase),0);
        point.scale.setScalar(size);
        point.updateMatrix();
        mesh.setMatrixAt(i,point.matrix);
      }
      crosses.instanceMatrix.needsUpdate=dots.instanceMatrix.needsUpdate=true;
    }
  };
}

export function addFloatingSpaceObjects(scene) {
  const bubble=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 viewNormal;
      varying vec3 eye;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        eye=-p.xyz;
        viewNormal=normalize(normalMatrix*normal);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 viewNormal;
      varying vec3 eye;
      void main(){
        vec3 n=normalize(viewNormal);
        float rim=pow(1.-max(0.,dot(n,normalize(eye))),2.);
        float gleam=pow(max(0.,dot(n,normalize(vec3(-.45,.65,.65)))),28.);
        vec3 tint=mix(vec3(.32,.91,1.),vec3(1.,.54,.94),.5+.5*sin(n.x*5.+n.y*3.));
        gl_FragColor=vec4(mix(tint,vec3(.98),gleam),.08+rim*.68+gleam*.69);
      }`,
  });
  const sphere=new T.SphereGeometry(1,20,14);
  const star=pixelStar();
  const finishes=['#fce5a8','#c2c6ff','#abffe5'].map(color=>new T.MeshStandardMaterial({color,roughness:.43,emissive:color,emissiveIntensity:.25,flatShading:true}));
  const layout=[
    [-5.7,3.8,-.8,.63], [5.4,1.6,1.0,.52],[-4.8,-2.8,2,.46],[4.9,-3,-.1,.36],
    [-1.85,4.45,-3,.33],[2,-4.5,2,.36],
    [-5.9,.5,1,.42],[5.77,3.39,-1,.55],[-3.5,2.64,4,.31],[3.81,-2.47,5,.37],
    [5.8,-1.15,1,.25],[-2.76,-3.96,3,.20],[.98,2.22,5,.24],
  ];
  const objects=layout.map(([x,y,z,s],i)=>{
    const mesh=new T.Mesh(i<6?star:sphere,i<6?finishes[i%3]:bubble);
    mesh.position.set(x,y,z);
    mesh.scale.setScalar(s);
    scene.add(mesh);
    return mesh;
  });
  return time=>objects.forEach((mesh,i)=>{
    const [x,y,z]=layout[i];
    mesh.position.set(x+.20*Math.sin(time*.62+i),y+.28*Math.sin(time*.95+i*2),z+.29*Math.sin(time*.57+i));
    mesh.rotation.set(.23*Math.cos(time*.74+i),.47*Math.sin(time*.72+i),.23*Math.sin(time*.66+i));
  });
}

// The flat panes and the two tiers of beads share the map's camera and depth.
export function addIslandOrbit(scene) {
  const orbit = new T.Group();
  orbit.position.y = -.79;
  orbit.rotation.set(.075,0,.063);
  scene.add(orbit);

  const point = new T.Object3D();
  const beadColors = ['#93dfe9','#c0adf0','#f0bde8','#d9efad','#f5deac'].map(hex=>new T.Color(hex));
  const beadCount = 136;
  const beads = new T.InstancedMesh(new T.IcosahedronGeometry(1,1),
    new T.MeshStandardMaterial({roughness:.39,flatShading:true}),beadCount);
  for(let i=0;i<beadCount;i++){
    const tier = i%2;
    const angle = (Math.floor(i/2)+tier*.42)*Math.PI/34;
    const radius = 6.18 + .46*tier;
    point.position.set(radius*Math.sin(angle),tier?-.16:.18,radius*Math.cos(angle));
    const size = (i%9===0?.122:.062) + .015*Math.sin(i*1.9);
    point.scale.set(size*1.12,size*.86,size);
    point.updateMatrix();
    beads.setMatrixAt(i,point.matrix);
    beads.setColorAt(i,beadColors[Math.floor(i/8)%beadColors.length]);
  }
  orbit.add(beads);

  const ink = document.createElement('canvas');
  ink.width = 160;
  ink.height = 24;
  const ctx = ink.getContext('2d');
  const shine = ctx.createLinearGradient(0,0,0,24);
  shine.addColorStop(0,'#f2ffff');
  shine.addColorStop(.26,'#a3ecf461');
  shine.addColorStop(.76,'#acbaf360');
  shine.addColorStop(1,'#c0baf1ce');
  ctx.fillStyle = shine;
  ctx.fillRect(0,0,160,24);
  ctx.strokeStyle = '#99bedec8';
  ctx.strokeRect(.5,.5,159,23);
  ctx.fillStyle = '#e9ffffe2';
  for(let x=7;x<146;x+=10) ctx.fillRect(x,15,(x%3+2)*1.5,3);

  const map = new T.CanvasTexture(ink);
  map.colorSpace = T.SRGBColorSpace;
  const panes = new T.InstancedMesh(new T.PlaneGeometry(1,1),
    new T.MeshBasicMaterial({map,transparent:true,opacity:.62,side:T.DoubleSide,depthWrite:false}),18);
  for(let i=0;i<panes.count;i++){
    const angle = i*Math.PI/9;
    const radius = 6.97;
    point.position.set(radius*Math.sin(angle),.02,radius*Math.cos(angle));
    point.rotation.y = angle;
    point.scale.set(i%3===0?1.58:2.16,i%3===0?.27:.33,1);
    point.updateMatrix();
    panes.setMatrixAt(i,point.matrix);
  }
  orbit.add(panes);
  return time=>{
    beads.rotation.y = time*.14;
    panes.rotation.y = -time*.074;
    orbit.position.y = -.79 + .085*Math.sin(time*.83);
  };
}
