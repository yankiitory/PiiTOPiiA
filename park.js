import * as T from 'three';

export function drawPark(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false });
  renderer.setSize(860, 484, false);
  const scene = new T.Scene();
  const sky = new T.Color('#eaf8ff');
  scene.background = sky;
  scene.fog = new T.FogExp2(sky, .018);
  const camera = new T.PerspectiveCamera(48, 16 / 9, .1, 180);
  camera.position.set(0, 4.4, 17);
  camera.lookAt(0, 3.8, -21);
  scene.add(new T.HemisphereLight(0xf2fcff, 0x8fb6ec, 2));
  const sun = new T.DirectionalLight(0xf3fbff, 1.45);
  sun.position.set(-10, 16, 8);
  scene.add(sun);

  const tile = new T.DataTexture(new Uint8Array([214,239,255,255,145,198,240,255,145,198,240,255,214,239,255,255]), 2, 2);
  tile.colorSpace = T.SRGBColorSpace;
  tile.wrapS = tile.wrapT = T.RepeatWrapping;
  tile.repeat.set(34, 34);
  tile.needsUpdate = true;
  const floor = new T.Mesh(new T.PlaneGeometry(150,150), new T.MeshBasicMaterial({ map: tile }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -42;
  scene.add(floor);
  const palette = ['#d3edff', '#9bcdf4', '#76addf', '#edf8ff'].map(color => new T.MeshStandardMaterial({ color, roughness: .65, flatShading: true }));
  function mesh(parent, geo, tone, x, y, z) {
    const obj = new T.Mesh(geo, palette[tone]);
    obj.position.set(x,y,z);
    parent.add(obj);
    return obj;
  }
  function cylinder(parent, r1, r2, height, tone, x, y, z, sides=10) {
    return mesh(parent, new T.CylinderGeometry(r1,r2,height,sides), tone,x,y,z);
  }
  function stick(parent, a, b, thickness, tone) {
    const start = new T.Vector3(...a), delta = new T.Vector3(...b).sub(start);
    const obj = cylinder(parent, thickness, thickness, delta.length(), tone,0,0,0,6);
    obj.position.copy(start).addScaledVector(delta,.5);
    obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
  }
  function wheel(x,z) {
    const group = new T.Group();
    group.position.set(x,0,z);
    group.rotation.y = .29;
    scene.add(group);
    const r = 4.2, center = 5.7;
    for (const side of [-1,1]) stick(group,[side*2.65,.18,0],[0,center,0],.28,2);
    mesh(group,new T.BoxGeometry(6.3,.46,2.2),1,0,.23,0);
    for (const depth of [-.24,.24]) mesh(group,new T.TorusGeometry(r,.105,5,28),2,0,center,depth);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5, xx=Math.sin(a)*r, yy=center+Math.cos(a)*r;
      stick(group,[0,center,0],[xx,yy,0],.065,2);
      mesh(group,new T.BoxGeometry(.82,.55,.63),i%2?1:3,xx,yy-.21,.18);
      cylinder(group,0,.55,.34,2,xx,yy+.30,.18,4);
    }
    mesh(group,new T.IcosahedronGeometry(.65,0),1,0,center,.44);
  }
  function carousel(x,z) {
    cylinder(scene,3.9,4.08,.5,2,x,.26,z,12);
    cylinder(scene,3.68,3.8,.13,0,x,.55,z,12);
    cylinder(scene,.3,.4,4,2,x,2.42,z);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4, xx=x+2.6*Math.cos(a), zz=z+2.6*Math.sin(a);
      cylinder(scene,.05,.05,3.1,2,xx,2.2,zz,6);
      mesh(scene,new T.IcosahedronGeometry(.49,0),i%2?0:1,xx,1.68,zz).scale.set(1.35,.7,.64);
      mesh(scene,new T.IcosahedronGeometry(.27,0),3,xx+.34,2,zz);
    }
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6, b=a+Math.PI/6;
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute([
        x,6.26,z, x+3.96*Math.cos(b),4.20,z+3.96*Math.sin(b), x+3.96*Math.cos(a),4.20,z+3.96*Math.sin(a),
      ],3));
      geometry.computeVertexNormals();
      mesh(scene,geometry,i%2?1:3,0,0,0);
    }
    cylinder(scene,4,4,.22,2,x,4.18,z,12);
    mesh(scene,new T.OctahedronGeometry(.41),1,x,6.50,z);
  }
  wheel(-15.1,-19);
  carousel(15.0,-17);
  carousel(-22,-38);
  for(const [x,z,s] of [[-15,-9,.74],[-9,-25,1],[-19,-25,1.3],[15,-9,.85],[21,-23,1.15],[8,-33,1.2],[-13,-39,1.2]]) {
    cylinder(scene,.12*s,.16*s,2.2*s,2,x,1.1*s,z);
    for(let j=0;j<3;j++) cylinder(scene,0,(.98-j*.2)*s,1.9*s,j===0?2:1,x,(2+j*.65)*s,z,7);
  }
  renderer.render(scene,camera);
  // Save the static render before releasing the background's WebGL context.
  const bitmap = document.createElement('canvas');
  bitmap.width = canvas.width;
  bitmap.height = canvas.height;
  bitmap.getContext('2d').drawImage(canvas,0,0);
  bitmap.className = canvas.className;
  bitmap.setAttribute('aria-hidden', 'true');
  canvas.replaceWith(bitmap);
  scene.traverse(object => object.geometry?.dispose());
  palette.forEach(material => material.dispose());
  floor.material.dispose();
  tile.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
}
