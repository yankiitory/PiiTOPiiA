import {createTownSky} from './street-shops.js';
let page,paint,frame=0,start=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
export function openTownMap(onClose){
  if(!page){
    page=document.createElement('section');
    page.className='scene townmap-page';page.hidden=true;
    page.setAttribute('role','dialog');page.setAttribute('aria-modal','true');page.setAttribute('aria-label','Pii Street 타운맵');
    const base='./assets/street/townmap/';
    page.innerHTML=`<canvas class="townmap-sky" aria-hidden="true"></canvas>
      <div class="townmap-banner" aria-hidden="true">
      </div>
      <div class="townmap-paper-enter"><div class="townmap-paper" role="img" aria-label="Pii Street 상점과 NPC가 표시된 타운맵"><div class="townmap-fold fold-left"></div><div class="townmap-fold fold-middle"></div><div class="townmap-fold fold-right"></div></div></div>
      <div class="townmap-title" role="img" aria-label="Townmap"></div>
      <div class="townmap-footer"><img src="${base}street-label.png" alt="pii-street"></div>
      <button type="button" class="menu-phone townmap-close" aria-label="타운맵 닫고 Pii Street로 돌아가기"><img class="phone-lace" src="./assets/customize/lace-2.png" alt=""><img class="phone-art" src="./assets/menu/phone.webp" alt=""></button>`;
    document.querySelector('.stage').append(page);paint=createTownSky(page.querySelector('canvas'));
    page.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();page.querySelector('button').click();}if(e.key==='Tab'){e.preventDefault();page.querySelector('button').focus();}});
  }
  page.querySelector('button').onclick=onClose;
  page.getAnimations().forEach(a=>{if(!(a instanceof CSSAnimation))a.cancel();});
  page.querySelector('.townmap-paper-enter').getAnimations().forEach(a=>{if(!(a instanceof CSSAnimation))a.cancel();});
  page.hidden=false;start=performance.now();
  cancelAnimationFrame(frame);
  function render(now){if(page.hidden)return;paint(reduced.matches?0:(now-start)/1000);if(!reduced.matches)frame=requestAnimationFrame(render);}
  render(start);page.querySelector('button').focus({preventScroll:true});
}
export async function exitTownMap(){
  if(!page||page.hidden)return;
  if(!reduced.matches){
    cancelAnimationFrame(frame);
    const motion=page.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 35px'}],{duration:520,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
    page.querySelector('.townmap-paper-enter').animate([{transform:'rotateX(0) scale(1)'},{transform:'rotateX(28deg) rotateZ(7deg) scale(.78)',opacity:0}],{duration:520,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
    await motion.finished.catch(()=>{});
  }
}
export function closeTownMap(){if(page)page.hidden=true;cancelAnimationFrame(frame);}
