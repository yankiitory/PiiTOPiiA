import * as T from 'three';
import { add, batchAssembly, groupAt, oval, ribbon, star } from './fairground-parts.js';

function decorateSign(sign, bows, clips) {
  const trim=groupAt(sign,0,0,.276);
  for (const [x,y,size,angle,color] of bows) {
    ribbon(trim,x,y,.032,size,color).rotation.z=angle;
  }
  for (const [x,y,size,angle,color,tip] of clips) {
    const pin=groupAt(trim,x,y,.060,size);
    pin.rotation.z=angle;
    const loop=new T.Shape();
    loop.moveTo(-.37,-.096);
    loop.bezierCurveTo(-.55,-.07,-.51,.13,-.31,.14);
    loop.bezierCurveTo(-.10,.15,.28,.084,.41,.022);
    loop.quadraticCurveTo(.53,-.071,.33,-.097);
    loop.closePath();
    const slot=new T.Path();
    slot.moveTo(-.31,-.043);slot.lineTo(.30,-.041);slot.quadraticCurveTo(.36,-.03,.29,-.003);
    slot.quadraticCurveTo(-.07,.084,-.31,.067);slot.quadraticCurveTo(-.415,.027,-.31,-.043);
    loop.holes.push(slot);
    add(pin,new T.ExtrudeGeometry(loop,{depth:.042,bevelEnabled:true,bevelSegments:1,bevelSize:.014,bevelThickness:.018}),color);
    if(tip==='star') star(pin,-.29,.03,.066,.17,'#eee8aa');
    else {
      for(let i=0;i<5;i++) oval(pin,-.29+.108*Math.cos(i*2*Math.PI/5),.03+.108*Math.sin(i*2*Math.PI/5),.08,.093,.088,.05,'#edd1ec');
      oval(pin,-.29,.03,.133,.065,.066,.035,'#fcf7dd');
    }
  }
  batchAssembly(trim);
}

export function displaySigns(renderer, camera, canvas, addBackdrop) {
  const page = canvas.closest('.menu-page');
  const scene = new T.Scene();
  const animateBackdrop = addBackdrop(scene);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  scene.add(new T.HemisphereLight(0xf5fdff, 0x8bc1de, 2.1));
  const light = new T.DirectionalLight(0xffffff, 2.05);
  light.position.set(-5,8,7);
  scene.add(light);
  const shell = new T.MeshStandardMaterial({ color: '#9ed9e8', roughness: .38 });
  const trim = new T.MeshStandardMaterial({ color: '#c2edf7', roughness: .31 });

  function box(parent,w,h,d,x,y,z,material) {
    const mesh = new T.Mesh(new T.BoxGeometry(w,h,d),material);
    mesh.position.set(x,y,z);
    parent.add(mesh);
  }
  function panel(parent,x,y,w,h) {
    box(parent,w,h,.38,x,y,0,shell);
    box(parent,w*.95,h*.92,.105,x,y,.19,trim);
    const surface = document.createElement('canvas');
    surface.width = 192;
    surface.height = 56;
    const ctx = surface.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const texture = new T.CanvasTexture(surface);
    texture.colorSpace = T.SRGBColorSpace;
    texture.magFilter = T.NearestFilter;
    const front = new T.Mesh(new T.PlaneGeometry(w*.865,h*.76), new T.MeshBasicMaterial({ map:texture }));
    front.position.set(x,y,.25);
    parent.add(front);
    for (const dx of [-.455,.455]) for (const dy of [-.38,.38]) {
      box(parent,.025,.026,.026,x+w*dx,y+h*dy,.246,shell);
    }
    const image = new Image();
    image.src = './assets/menu/pixel-word.png';
    return {ctx,texture,image};
  }

  const led = new T.Group();
  led.position.set(7.85,6.38,2.8);
  led.rotation.set(0,-.30,-.15,'YXZ');
  led.scale.setScalar(1.12);
  scene.add(led);
  box(led,.23,1.67,.27,0,.80,0,shell);
  box(led,.56,.12,.47,0,.04,0,trim);
  const {ctx,texture,image} = panel(led,0,1.56,2.74,.88);
  decorateSign(led, [
    [-1.25,1.95,.72,.32,'#92cddd'], [1.32,1.21,.68,-.24,'#c4a7dd'], [.02,.64,.49,-.15,'#c6afdf']
  ], [
    [.83,2.05,.83,-.22,'#b8a7dd','star'], [-.69,1.10,.82,.15,'#93cbdc','flower'],
    [1.44,1.77,.63,-.94,'#a5d8cf','flower'], [-.11,.94,.62,-.43,'#a0cfe4','star']
  ]);
  renderer.setClearColor(0x000000,0);
  canvas.className = 'menu-signs';
  const start = performance.now();
  let last = -Infinity;
  function render(now) {
    if (!reduced || !image.complete) requestAnimationFrame(render);
    if (page.inert) return;
    if (!reduced && now-last < 64) return;
    last = now;
    const time = reduced ? 0 : (now-start)/1000;
    animateBackdrop(time);
    led.position.y = 6.38 + .19*Math.sin(time*.89);
    led.rotation.z = -.15 + .023*Math.sin(time*.77);
    const {width,height} = ctx.canvas;
    ctx.fillStyle='#e7fcff';
    ctx.fillRect(0,0,width,height);
    ctx.fillStyle='#85c8dc42';
    for(let x=1;x<width;x+=3) for(let y=1;y<height;y+=3) ctx.fillRect(x,y,1,1);
    if (image.complete && image.naturalWidth) {
      const glyphHeight = 33;
      const glyphWidth = Math.round(image.naturalWidth * glyphHeight / image.naturalHeight);
      const repeat = glyphWidth + 39;
      const shift = Math.floor(time*25) % repeat;
      for (let x=10-shift; x<width; x+=repeat) ctx.drawImage(image,x,11,glyphWidth,glyphHeight);
    }
    texture.needsUpdate=true;
    renderer.render(scene,camera);
  }
  requestAnimationFrame(render);
}
