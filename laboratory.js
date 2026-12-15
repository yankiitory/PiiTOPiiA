import {clonePii} from './avatar.js';
import {outlined} from './street-shops.js';
const W=480,H=270;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const palette={ink:'#56677f',edge:'#7b92a5',light:'#effbfc',mint:'#c7f4e4',blue:'#c5dfe9'};
function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);}
function panel(g,x,y,w,h,c){rect(g,x,y,w,h,palette.ink);rect(g,x+1,y+1,w-2,h-2,c);rect(g,x+2,y+2,w-4,1,palette.light);}
function bubble(g,x,y,s,alpha=1){
 g.save();g.globalAlpha=alpha;
 const c='#efffff',d='#94d8de';
 rect(g,x+2,y,s-4,1,c);rect(g,x+2,y+s-1,s-4,1,d);
 rect(g,x,y+2,1,s-4,c);rect(g,x+s-1,y+2,1,s-4,d);
 for(const [dx,dy] of [[1,1],[s-2,1],[1,s-2],[s-2,s-2]])rect(g,x+dx,y+dy,1,1,c);
 rect(g,x+2,y+2,2,1,'#fff');g.restore();
}
function room(g,art){
 rect(g,0,0,W,H,'#d5e7ec');
 // Recessed wall modules, ceiling ducts, mint glass and riveted trim.
 for(let x=0;x<W;x+=60){
  panel(g,x,25,60,174,x%120?'#d2ebe8':'#c7e2e8');
  rect(g,x+4,29,51,2,'#effafa');rect(g,x+56,29,1,165,'#a6c4ce');
  for(const y of [34,188])for(const dx of [5,53])rect(g,x+dx,y,1,1,'#869fac');
 }
 rect(g,0,0,W,23,'#a9c5d2');rect(g,0,2,W,2,'#f0fcff');
 rect(g,0,19,W,3,'#778d9e');
 for(let x=18;x<W;x+=96){panel(g,x,7,62,6,'#eafcff');rect(g,x+2,13,58,2,'#bbecdf');}
 for(const x of [27,442]){
  rect(g,x,23,7,176,'#a1b9c6');rect(g,x+1,23,2,176,'#eefbfc');
  for(const y of [30,94,158])panel(g,x-2,y,11,5,'#bed4dd');
 }
 // Conduits lead from each display to the central experiment.
 for(const x of [153,319]){
  rect(g,x,94,4,40,'#7f9ead');rect(g,x+1,95,1,39,'#d9f6ee');
  rect(g,Math.min(x,240),132,Math.abs(x-240)+4,4,'#92b3be');
 }
 // Wide brushed-metal service plates with recessed seams and cyan light strips.
 const metal=g.createLinearGradient(0,222,0,270);
 metal.addColorStop(0,'#c3d6df');metal.addColorStop(.18,'#9bb1c2');metal.addColorStop(.55,'#718b9f');metal.addColorStop(1,'#a8c0cd');
 rect(g,0,222,W,48,metal);
 rect(g,0,222,W,2,'#e2f0f6');rect(g,0,225,W,2,'#5d768e');
 for(let x=0;x<W;x+=96){
  rect(g,x,228,1,41,'#50667c');rect(g,x+1,229,1,39,'#d1e1e8');
  rect(g,x+5,230,85,1,'#b9cfdb');rect(g,x+5,266,85,2,'#50677f');
  for(const dx of [6,86])for(const yy of [234,261]){
   rect(g,x+dx,yy,3,3,'#536b81');rect(g,x+dx,yy,2,1,'#dceaf0');
  }
  for(let i=0;i<4;i++)rect(g,x+15,238+i*5,60,1,'#b4cad324');
 }
 rect(g,0,246,W,3,'#4d667d');rect(g,0,249,W,1,'#d3e7ed');
 for(const x of [111,303]){
  panel(g,x,252,66,10,'#5b7589');rect(g,x+3,254,60,4,'#a9e8f6');rect(g,x+5,254,56,1,'#f0ffff');
 }
 for(const x of [10,429]){panel(g,x,230,36,12,'#6e879c');for(let i=0;i<7;i++)rect(g,x+3+i*4,233,1,6,'#3e566d');}
 // Loose research notes and floor cables.
 for(const [x,y,angle]of [[64,248,.2],[320,238,-.3],[405,251,.1]]){
  g.save();g.translate(x,y);g.rotate(angle);rect(g,0,0,12,7,'#f0f6f5');rect(g,2,2,7,1,'#a4b7c4');rect(g,2,4,5,1,'#b4c5cd');g.restore();
 }
 for(let x=155;x<197;x++)rect(g,x,235+Math.round(Math.sin(x*.22)*3),1,1,'#698291');
 // Central tank, above floor and below the moving specimen layer.
 g.drawImage(art.desk,9,127,149,114);

}
function monitor(g,x,y,time,label){
 panel(g,x,y,99,61,'#9eb7c6');panel(g,x+3,y+3,93,52,'#244451');
 for(let yy=y+6;yy<y+53;yy+=5)rect(g,x+5,yy,89,1,'#325765');
 for(let xx=x+6;xx<x+92;xx+=9)rect(g,xx,y+5,1,47,'#355b68');
 g.fillStyle='#b6e6d9';g.font='3px monospace';g.fillText(label,x+7,y+10);
 // Scroll a fixed pixel waveform; its shape never resamples vertically between frames.
 if(!monitor.trace){
   const c=document.createElement('canvas');c.width=216;c.height=36;
   const ctx=c.getContext('2d'),gaussian=(n,center,width)=>Math.exp(-(((n-center)/width)**2));
   let previous=22;ctx.fillStyle='#b7ffe6';
   for(let i=0;i<216;i++){
     const phase=(i%72)/72;
     const py=Math.round(22-2*gaussian(phase,.18,.045)+3*gaussian(phase,.37,.018)-16*gaussian(phase,.405,.022)+8*gaussian(phase,.44,.024)-3*gaussian(phase,.65,.07));
     ctx.fillRect(i,Math.min(py,previous),1,Math.max(1,Math.abs(py-previous)+1));previous=py;
   }
   monitor.trace=c;
 }
 g.save();g.beginPath();g.rect(x+6,y+12,87,32);g.clip();
 g.drawImage(monitor.trace,x+7-(time*22%72),y+9,216,36);g.restore();
 for(let i=0;i<5;i++)rect(g,x+9+i*6,y+47,3,2,i===Math.floor(time*2)%5?'#fff':'#78d8c4');
 for(let i=0;i<4;i++)rect(g,x+72+i*5,y+49-(i+1)*2,3,(i+1)*2,'#a8efdc');
 rect(g,x+44,y+57,10,1,'#6d8d9f');
}
async function loadArt(){
 const images=await Promise.all(['tank','desk','npc-head','npc-feet','plate','spoon','fork'].map(async name=>{
  const i=new Image();i.src=['spoon','fork'].includes(name)?`./assets/customize/${name}.png`:`./assets/laboratory/${name}.png`;await i.decode();
  const bounds=name==='tank'?[54,46,864,1518]:name==='desk'?[291,26,1210,930]:[0,0,i.width,i.height];
  return [name,await createImageBitmap(i,...bounds)];
 }));return Object.fromEntries(images);
}
let instance;
export async function showLaboratory(menu,character){
 if(!instance)instance=await setup(menu);
 await instance.avatar(character);instance.page.hidden=false;menu.dataset.laboratory='true';
 for(const el of menu.querySelectorAll('.menu-scenery,.menu-destination'))el.inert=true;
 instance.page.focus({preventScroll:true});
}
async function setup(menu){
 const art=await loadArt();
 const page=document.createElement('section');page.className='laboratory-view';page.tabIndex=-1;
 page.setAttribute('aria-label','Pii laboratory. 방향키 또는 바닥을 클릭하여 이동');
 page.innerHTML='<canvas class="laboratory-canvas" aria-hidden="true"></canvas><div class="lab-walker"><div class="street-step"></div></div>';
 menu.prepend(page);
 const canvas=page.querySelector('canvas');canvas.width=1920;canvas.height=1080;
 const g=canvas.getContext('2d',{alpha:false});g.scale(4,4);g.imageSmoothingEnabled=false;
 const base=document.createElement('canvas');base.width=1920;base.height=1080;
 const bg=base.getContext('2d');bg.scale(4,4);bg.imageSmoothingEnabled=false;room(bg,art);
 const walker=page.querySelector('.lab-walker'),step=walker.firstElementChild;
 // Use the same original-detail outline/shadow compositor as the street NPCs.
 const sprites={};
 for(const [name,width]of [['plate',40],['spoon',18],['fork',13],['npc-head',66],['npc-feet',48]]){
   const image=art[name];sprites[name]=outlined(image,width,width*image.height/image.width,name.startsWith('npc')?1.2:1.05);
 }
 const drawSprite=(sprite,cx,cy)=>g.drawImage(sprite.image,cx-sprite.width/2,cy-sprite.height/2,sprite.width,sprite.height);
 const keys=new Set();let target=null,x=246,y=249,last=0,time=0;
 const active=()=>location.hash==='#pii-laboratory'&&!menu.inert&&!page.hidden;
 const reset=()=>{keys.clear();target=null;walker.classList.remove('walking');};
 window.addEventListener('blur',reset);window.addEventListener('popstate',reset);
 for(const event of ['keydown','keyup'])window.addEventListener(event,e=>{
  if(!active()||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();if(event==='keydown'){keys.add(e.key);target=null;}else keys.delete(e.key);
 });
 page.addEventListener('pointerdown',e=>{if(!active()||e.target.closest('button'))return;const b=page.getBoundingClientRect();target={x:clamp((e.clientX-b.left)/b.width*W,25,455),y:clamp((e.clientY-b.top)/b.height*H,249,263)};});
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function frame(now){
  requestAnimationFrame(frame);const dt=clamp((now-last)/1000,0,.05);last=now;
  if(!active()||document.hidden){reset();return;}time+=dt;const t=reduced?0:time;
  g.drawImage(base,0,0,W,H);monitor(g,59,63,t,'BIO / PULSE');monitor(g,323,63,t+1,'REAGENT / SYNC');
  // Shake the entire chamber and its contents together around the base.
  g.save();g.translate(240,226);
  g.rotate(reduced?0:(Math.sin(t*12)*.012+Math.sin(t*21.7)*.006+Math.sin(t*5.3)*.009));
  g.translate(-240+(reduced?0:Math.sin(t*27)*.5),-226);
  g.drawImage(art.tank,179,12,122,214);
  g.save();g.beginPath();g.moveTo(210,78);g.lineTo(268,78);g.lineTo(286,188);g.lineTo(192,188);g.closePath();g.clip();
  for(let i=0;i<17;i++){const bx=198+(i*17%77)+Math.sin(t*.7+i)*2,by=187-((i*11+t*(5+i%4))%114);bubble(g,bx,by,4+i%4,.5+i%3*.16);}
  const floating=(sprite,cx,cy,phase)=>{
    g.save();g.translate(cx,cy+Math.sin(t*1.4+phase)*4);g.rotate(Math.sin(t*.8+phase)*.13);
    drawSprite(sprite,0,0);g.restore();
  };
  floating(sprites.plate,240,132,0);
  floating(sprites.spoon,215,104,1);
  floating(sprites.fork,265,157,2);
  g.restore();g.restore();
  // Three short steps, a pause, and a return in front of the computer.
  const cycle=t%10,progress=cycle<3?cycle/3:cycle<5?1:cycle<8?1-(cycle-5)/3:0;
  const nx=94+progress*23,ny=245;
  const moving=cycle<3||(cycle>=5&&cycle<8);
  const bounce=moving?Math.abs(Math.sin((cycle<3?cycle:cycle-5)*Math.PI))*1.2:0;
  g.save();g.globalAlpha=.23;g.fillStyle='#566278';g.beginPath();g.ellipse(nx,ny+1,27,2.8,0,0,Math.PI*2);g.fill();g.restore();
  g.save();g.translate(nx,ny-bounce);g.scale(cycle>=5&&cycle<8?-1:1,1);
  drawSprite(sprites['npc-feet'],0,-8.5);
  drawSprite(sprites['npc-head'],0,-32+Math.sin(t*2)*.4);
  g.restore();
  const oldX=x,oldY=y;let dx=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),dy=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'));
  if(target){dx=target.x-x;dy=target.y-y;const len=Math.hypot(dx,dy);if(len<1){target=null;dx=dy=0;}else{const stride=Math.min(len,dt*46);x+=dx/len*stride;y+=dy/len*stride;}}
  else{const len=Math.hypot(dx,dy)||1;x+=dx/len*dt*46;y+=dy/len*dt*20;}
  x=clamp(x,25,455);y=clamp(y,249,263);
  if(x!==oldX)step.style.scale=`${x>oldX?1:-1} 1`;
  walker.classList.toggle('walking',x!==oldX||y!==oldY);
  walker.style.transform=`translate(${x*4}px,${y*4}px) scale(${.85+(y-227)*.008})`;
 }
 requestAnimationFrame(frame);
 return {page,async avatar(character){step.replaceChildren(await clonePii(character));}};
}
