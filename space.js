import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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

// Cast handles with open lobes, fine scrollwork, and beveled key teeth.
function antiqueKey(ovalBow) {
  const parts=[];
  function stroke(path,radius=.033,z=0) {
    const points=path.getPoints(20).map(({x,y})=>new T.Vector3(x,y,z));
    const closed=points[0].distanceToSquared(points.at(-1))<1e-8;
    if (closed) points.pop();
    const curve=new T.CatmullRomCurve3(points,closed);
    parts.push(new T.TubeGeometry(curve,Math.min(100,points.length*2),radius,6,closed).toNonIndexed());
  }
  function stud(x,y,r,z=0) {
    parts.push(new T.IcosahedronGeometry(r,1).translate(x,y,z));
  }
  const bow=new T.Path();
  const y=1.08;
  if (ovalBow) {
    bow.absellipse(0,y,.70,.33,0,2*Math.PI,false);
    stroke(bow,.044);
    const inset=new T.Path();
    inset.absellipse(0,y,.59,.245,0,2*Math.PI,false);
    stroke(inset,.016,.065);
    for(const side of [-1,1]) {
      stud(side*.73,y,.08);
      const loop=new T.Path();
      loop.moveTo(0,y);
      loop.bezierCurveTo(side*.34,y+.30,side*.53,y+.17,side*.54,y);
      loop.bezierCurveTo(side*.53,y-.17,side*.34,y-.30,0,y);
      stroke(loop,.021,.08);
    }
  } else {
    bow.moveTo(-.20,y+.20);
    bow.bezierCurveTo(-.47,y+.76,.47,y+.76,.20,y+.20);
    bow.bezierCurveTo(.85,y+.45,.87,y-.27,.22,y-.18);
    bow.bezierCurveTo(.45,y-.72,-.45,y-.72,-.22,y-.18);
    bow.bezierCurveTo(-.87,y-.27,-.85,y+.45,-.20,y+.20);
    stroke(bow,.046);
    for(const level of [-.08,0,.08]) {
      const strings=new T.Path();
      strings.moveTo(-.62,y+level+.08);
      strings.quadraticCurveTo(0,y+level-.06,.62,y+level+.08);
      stroke(strings,.013,.07);
    }
  }
  stud(0,y,.078,.082);
  stud(0,y+(ovalBow?.43:.63),.091);
  for(const side of [-1,1]) {
    const scroll=new T.Path();
    scroll.moveTo(0,.27);
    scroll.bezierCurveTo(side*.05,.56,side*.35,.56,side*.56,y-.18);
    scroll.bezierCurveTo(side*.34,y-.42,side*.25,y-.11,side*.41,y-.25);
    stroke(scroll,.027);
  }
  const shaft=new T.Shape();
  shaft.moveTo(-.11,.40);
  shaft.quadraticCurveTo(-.06,-.09,-.10,-.53);
  shaft.bezierCurveTo(-.25,-.97,-.07,-1.10,-.09,-1.35);
  shaft.lineTo(.11,-1.35);
  shaft.bezierCurveTo(.08,-1.09,.25,-.97,.10,-.53);
  shaft.quadraticCurveTo(.06,-.09,.11,.40);
  shaft.closePath();
  const tooth=new T.Shape();
  tooth.moveTo(-.09,-1.54);
  tooth.lineTo(.54,-1.54); tooth.lineTo(.54,-1.40);
  tooth.lineTo(.37,-1.40); tooth.lineTo(.37,-1.28);
  tooth.lineTo(.52,-1.28); tooth.lineTo(.52,-1.13);
  tooth.lineTo(.30,-1.13); tooth.lineTo(.30,-1.27);
  tooth.lineTo(.09,-1.27); tooth.lineTo(.09,-1.14);
  tooth.lineTo(-.09,-1.14); tooth.closePath();
  parts.push(new T.ExtrudeGeometry([shaft,tooth],{depth:.13,bevelSize:.023,bevelThickness:.030,bevelSegments:2,curveSegments:12}).translate(0,0,-.065));
  for (const level of [.38,.28,-1.08,-1.52]) {
    parts.push(new T.SphereGeometry(.14,12,8).scale(1,.38,.71).translate(0,level,0).toNonIndexed());
  }
  const curl=new T.Path();
  curl.moveTo(.04,-.74);
  curl.bezierCurveTo(.17,-.47,-.20,-.45,-.06,-.78);
  curl.quadraticCurveTo(.04,-.91,-.035,-.95);
  stroke(curl,.022,.111);
  stud(-.04,-.94,.045,.11);
  const geometry=mergeGeometries(parts);
  for(const part of parts) part.dispose();
  return geometry;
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
      const size=(.043+random()*.109)/(1+layer*.13);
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

  const keys=[antiqueKey(false),antiqueKey(true)];
  const finishes=['#a0ddd9','#ebbbd9'].map(color=>new T.MeshStandardMaterial({
    color,emissive:color,emissiveIntensity:.10,metalness:.23,roughness:.40,
  }));
  const floatingKeys=[
    [15.5,8.0,-13,1.14,-.43], [47,8.15,-17,1.13,.46], [35,10.1,-20,.99,-.29],
    [51,-2.7,-14,1.19,.38], [13,3.5,-34,1.10,.24], [68,14,-37,1.35,-.36],
  ].map(([x,y,z,size,angle],i)=>{
    const mesh=new T.Mesh(keys[i%2],finishes[i%2]);
    mesh.scale.setScalar(size);
    scene.add(mesh);
    return {mesh,x,y,z,angle,width:i<4?61:98};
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
    for(const [index,{mesh,x,y,z,angle,width}] of floatingKeys.entries()){
      mesh.position.set((x+time*(index<4?1.1:.76))%width-width/2,y+.64*Math.sin(time*.77+index),z);
      mesh.rotation.set(.24*Math.sin(time*.46+index),.58*Math.cos(time*.63+index),angle+.19*Math.sin(time*.55+index));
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
