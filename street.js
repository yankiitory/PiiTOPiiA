import {openNpcDialog,warmNpcDialog} from './npc-dialog.js';
import { clonePii } from './avatar.js';
import { createStreetArt, loadStreetArt, streetWidth, streetHeight } from './street-shops.js';

const limit = (value,min,max) => Math.min(max,Math.max(min,value));

export async function showStreet(menu,character) {
  const page=menu.querySelector('.street-view'), canvas=page.querySelector('canvas');
  const walker=page.querySelector('.street-walker'), step=walker.firstElementChild;
  const [avatar,art]=await Promise.all([clonePii(character),loadStreetArt()]);
  step.replaceChildren(avatar);
  warmNpcDialog();
  page.querySelector('.npc-targets')?.remove();
  const targets=document.createElement('div');targets.className='npc-targets';
  const buttons=['pink','blue','lime'].map((name,i)=>{const b=document.createElement('button');b.className='npc-target';b.setAttribute('aria-label',['BiBi와 대화','KAZUMA와 대화','PANPAN과 대화'][i]);b.onclick=()=>openNpcDialog(name,b,menu);targets.append(b);return b;});
  page.append(targets);
  const paint=createStreetArt(canvas,page.querySelector('.street-foreground'),art,(i,x,y,w,h)=>{
    buttons[i].style.cssText=`left:${x*5}px;top:${y*5}px;width:${w*5}px;height:${h*5}px`;
  });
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
    x=limit(x+dx/norm*dt*6.3,-34.5,34.5);z=limit(z+dz/norm*dt*2.1,-1,6.1);
    if(destination!==null){
      const remaining=destination-x;
      const stride=Math.min(Math.abs(remaining),dt*limit(Math.abs(remaining)*3,3.3,12.5));
      x+=Math.sign(remaining)*stride;
      if(stride===Math.abs(remaining)) destination=null;
    }
    if(x!==oldX) direction=Math.sign(x-oldX);
    walker.classList.toggle('walking',oldX!==x||oldZ!==z);
    camX+=(limit(x,-24,24)-camX)*(1-Math.exp(-dt*5));
    const cameraLeft=Math.round((camX+24)*16);
    const screenX=(x+36)*16-cameraLeft;
    const feet=153+z*5;
    walker.style.transform=`translate(${screenX*1920/streetWidth}px,${feet*1080/streetHeight}px) scale(${18/(20.5-z)})`;
    step.style.scale=`${direction===1?1:-1} 1`;
    paint(cameraLeft,reduced?0:time);

  }
  menu.dataset.street='true';page.hidden=false;
  for(const el of menu.querySelectorAll('.menu-scenery,.menu-destination')) el.inert=true;
  page.focus({preventScroll:true});
  frame(performance.now());
}
