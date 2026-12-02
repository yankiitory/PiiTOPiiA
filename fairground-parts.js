import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const paints = new Map();
function material(color) {
  if (color.isMaterial) return color;
  if (!paints.has(color)) paints.set(color, new T.MeshPhysicalMaterial({ color, roughness: .46, flatShading: true, clearcoat: .58, clearcoatRoughness: .32 }));
  return paints.get(color);
}
export function add(parent, geometry, color, x=0, y=0, z=0) {
  const mesh = new T.Mesh(geometry, material(color));
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}
export const cyl = (p,x,y,z,rt,rb,h,c,n=12) => add(p,new T.CylinderGeometry(rt,rb,h,n),c,x,y,z);
export const box = (p,x,y,z,w,h,d,c) => add(p,new T.BoxGeometry(w,h,d),c,x,y,z);
export function oval(p,x,y,z,w,h,d,c) {
  const m = add(p,new T.SphereGeometry(1,16,10),c,x,y,z);
  m.scale.set(w,h,d);
  return m;
}
export function ring(p,x,y,z,r,t,c) {
  const m = add(p,new T.TorusGeometry(r,t,6,40),c,x,y,z);
  m.rotation.x = Math.PI/2;
  return m;
}
export function line(p,points,r,c) {
  const path = new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
  return add(p,new T.TubeGeometry(path,16,r,5,false),c);
}
export function star(p,x,y,z,r,c) {
  const shape = new T.Shape();
  for (let i=0; i<10; i++) {
    const a = Math.PI/2 + i*Math.PI/5, len = r*(i%2 ? .48 : 1);
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(a)*len,Math.sin(a)*len);
  }
  shape.closePath();
  return add(p,new T.ExtrudeGeometry(shape,{depth:r*.16,bevelEnabled:false}),c,x,y,z);
}
export function arch(p,x,y,z,w,h,c) {
  const s=new T.Shape();
  s.moveTo(-w/2,0); s.lineTo(w/2,0); s.lineTo(w/2,h-w/2);
  s.absarc(0,h-w/2,w/2,0,Math.PI,false); s.closePath();
  return add(p,new T.ExtrudeGeometry(s,{depth:.035,bevelEnabled:false}),c,x,y,z);
}


// Bake stationary pieces into vertex-colored geometry while keeping each moving pivot local.
export function batchAssembly(root, moving = []) {
  root.updateWorldMatrix(true, true);
  const pivots = new Set([root, ...moving]);
  const batches = new Map();
  const original = [];
  const enamel = new T.MeshPhysicalMaterial({vertexColors:true, roughness:.46, flatShading:true, clearcoat:.58, clearcoatRoughness:.32});
  const plainPaint = new Set(paints.values());
  const relative = new T.Matrix4();
  root.traverse(mesh => {
    if (!mesh.isMesh) return;
    let pivot = mesh.parent;
    while (!pivots.has(pivot)) pivot = pivot.parent;
    if (!batches.has(pivot)) batches.set(pivot, new Map());
    const byMaterial = batches.get(pivot);
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    relative.copy(pivot.matrixWorld).invert().multiply(mesh.matrixWorld);
    geometry.applyMatrix4(relative);
    const count = geometry.attributes.position.count;
    if (!geometry.attributes.uv) geometry.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(count*2),2));
    let finish = mesh.material;
    if (plainPaint.has(finish)) {
      const colors = new Float32Array(count * 3);
      for (let i=0;i<count;i++) finish.color.toArray(colors, i*3);
      geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
      finish = enamel;
    }
    if (!byMaterial.has(finish)) byMaterial.set(finish, []);
    byMaterial.get(finish).push(geometry);
    original.push(mesh);
  });
  for (const mesh of original) {
    mesh.removeFromParent();
    mesh.geometry.dispose();
  }
  for (const [pivot, byMaterial] of batches) for (const [finish, chunks] of byMaterial) {
    const mesh = new T.Mesh(mergeGeometries(chunks), finish);
    mesh.castShadow = !finish.transparent;
    mesh.receiveShadow = true;
    pivot.add(mesh);
    for (const chunk of chunks) chunk.dispose();
  }
}

export function groupAt(parent,x,y,z,scale=1) {
  const g = new T.Group();
  g.position.set(x,y,z);
  g.scale.setScalar(scale);
  parent.add(g);
  return g;
}

// Pleated, pinched fabric with a curled outer edge, pearl dots and notched ribbon tails.
export function ribbon(parent,x,y,z,size,color,pearl='#faf9ff') {
  const bow=groupAt(parent,x,y,z,size);
  for (const side of [-1,1]) {
    const wing=groupAt(bow,0,0,0);
    wing.rotation.y=side*.09;
    const vertices=[],indices=[];
    for (let i=0;i<=6;i++) for(let j=0;j<=12;j++) {
      const t=i/6, a=j*Math.PI/6, height=.095+.27*Math.sin(t*Math.PI*.63);
      const u=(.035+t*.6)*side;
      const v=.07*t + height*Math.cos(a);
      const pleat=.045*Math.cos(3*a)*t;
      vertices.push(u, v, (.075+.09*t)*Math.sin(a)+pleat-.08*t*t);
      if(i&&j) {
        const k=i*13+j;
        if(side>0) indices.push(k-14,k-13,k,k-14,k,k-1);
        else indices.push(k-14,k,k-13,k-14,k-1,k);
      }
    }
    const v=new T.BufferGeometry();
    v.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    v.setIndex(indices); v.computeVertexNormals();
    add(wing,v,color);
    oval(wing,side*.63,.07,-.075,.042,.338,.124,color);
    for(const [u,h] of [[.27,.10],[.47,.21],[.45,-.075]]) oval(wing,side*u,h,.14,.044,.044,.025,pearl);
    const tail=new T.Shape();
    tail.moveTo(0,-.025);tail.quadraticCurveTo(side*.18,-.28,side*.46,-.38);
    tail.lineTo(side*.28,-.40);tail.lineTo(side*.28,-.56);
    tail.quadraticCurveTo(side*.07,-.43,0,-.10);
    add(bow,new T.ExtrudeGeometry(tail,{depth:.06,bevelEnabled:false}),color,0,0,-.085);
  }
  oval(bow,0,0,.095,.14,.17,.13,pearl);
  return bow;
}
