import * as T from 'three';

export function displaySigns(renderer, camera, canvas) {
  const scene = new T.Scene();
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
  function sign(x,z,tilt,yaw,height) {
    const group = new T.Group();
    group.position.set(x,0,z);
    group.rotation.set(0,yaw,tilt,'YXZ');
    scene.add(group);
    box(group,.23,height,.27,0,height/2-.035,0,shell);
    box(group,.56,.12,.47,0,.04,0, trim);
    return group;
  }
  const screens = [];
  function panel(parent,x,y,w,h,file,index,scroll=false) {
    box(parent,w,h,.38,x,y,0,shell);
    box(parent,w*.95,h*.92,.105,x,y,.19,trim);
    const surface = document.createElement('canvas');
    surface.width = scroll ? 192 : 96;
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
    image.src = `./assets/menu/pixel-${file}.png`;
    screens.push({ctx,texture,image,index,scroll});
  }

  const signal = sign(-7.9,1.6,.18,.25,4.65);
  panel(signal,-.40,3.63,1.52,1.01,'heart',0);
  panel(signal,.39,1.94,1.52,1.01,'star',1);
  const led = sign(7.8,3.1,-.15,-.30,1.67);
  panel(led,0,1.56,2.74,.88,'word',0,true);
  renderer.setClearColor(0x000000,0);
  canvas.className = 'menu-signs';
  const start = performance.now();
  let last = -Infinity;
  function render(now) {
    if (!reduced || screens.some(({image}) => !image.complete)) requestAnimationFrame(render);
    if (canvas.parentElement.inert) return;
    if (!reduced && now-last < 64) return;
    last = now;
    const time = reduced ? 0 : (now-start)/1000;
    for (const {ctx,texture,image,index,scroll} of screens) {
      const w=ctx.canvas.width,h=ctx.canvas.height;
      ctx.fillStyle=scroll ? '#e7fcff' : '#72b6ce';
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle=scroll ? '#85c8dc42' : '#f0feff3a';
      for(let x=1;x<w;x+=3) for(let y=1;y<h;y+=3) ctx.fillRect(x,y,1,1);
      if (image.complete && image.naturalWidth) {
        const gh=scroll ? 32 : 40;
        const gw=Math.round(image.naturalWidth * gh / image.naturalHeight);
        if(scroll) {
          const shift=Math.floor(time*35)%(gw+41);
          ctx.drawImage(image,9-shift,12,gw,gh);
          ctx.drawImage(image,50+gw-shift,12,gw,gh);
        } else {
          ctx.globalAlpha=.28+.72*(.5+.5*Math.cos(time*1.65+index*Math.PI));
          ctx.drawImage(image,(w-gw)/2,8,gw,gh);
          ctx.globalAlpha=1;
        }
      }
      texture.needsUpdate=true;
    }
    renderer.render(scene,camera);
  }
  requestAnimationFrame(render);
}
