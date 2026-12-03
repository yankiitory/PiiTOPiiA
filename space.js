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

export function addSpaceBackdrop(scene) {
  let seed=19;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const stars=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),760);
  const point=new T.Object3D();
  const colors=['#7569be','#413a97','#5f7cc8','#9694e7','#f8e6ab'];
  for(let i=0;i<stars.count;i++){
    const x=(random()-.5)*130;
    const y=i<450?(random()-.5)*78: .30*x+(random()-.5)*15;
    point.position.set(x,y,-32-random()*65);
    point.scale.setScalar(.07+.23*random()**4);
    point.updateMatrix();
    stars.setMatrixAt(i,point.matrix);
    stars.setColorAt(i,new T.Color(colors[Math.floor(random()*colors.length)]));
  }
  scene.add(stars);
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
