import { connectPhoneVideo } from './phone-video.js';
import {openTownMap,closeTownMap,exitTownMap} from './townmap.js';

const menu = document.querySelector('.menu-page');
const page = document.querySelector('.phone-page');
const trigger = menu.querySelector('.menu-phone');
const close = page.querySelector('.phone-close');
const character = page.querySelector('.phone-character');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let opened = false;
let press;
let closing = false;
let stopCharacter = () => {};

function prepare() {
  for (const image of page.querySelectorAll('[data-src]')) image.src = image.dataset.src;
  const freight = page.querySelector('.phone-cargo');
  for (let index = 0; index < 7; index++) {
    const item = document.createElement('div');
    item.className = 'phone-tray';
    item.style.setProperty('--phase', `${-index*2.2}s`);
    item.style.setProperty('--rest', `${index*330+22}px`);
    item.innerHTML = `<img class="phone-plate" src="./assets/phone/plate.webp" alt="">
      <img class="phone-clay" src="./assets/phone/clay.webp" alt="">
      <div class="phone-burst"><img src="./assets/menu/spark-star.png" alt=""><img src="./assets/phone/blue-note.png" alt=""></div>`;
    freight.append(item);
  }
}

function playCharacter() {
  function useTransparentFrames() {
    stopCharacter();
    const image = new Image();
    image.alt = '';
    image.src = reduced.matches ? './assets/phone/character-still.webp' : './assets/phone/character.webp';
    image.decode().then(() => {
      if (!opened || !image.isConnected) return;
      character.classList.add('phone-character-ready');
    }).catch(() => {});
    character.replaceChildren(image);
  }
  if (reduced.matches) {
    useTransparentFrames();
    return;
  }
  const video = document.createElement('video');
  video.src = './assets/phone/character-alpha.mp4';
  video.muted = true;
  video.loop = true;
  video.playbackRate = 1;
  video.playsInline = true;
  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 1080;
  character.replaceChildren(video, canvas);
  let disconnect;
  stopCharacter = () => {
    disconnect?.();
    video.pause();
    video.removeAttribute('src');
    video.load();
    stopCharacter = () => {};
  };
  function fallback() {
    if (opened && video.isConnected && video.hasAttribute('src')) useTransparentFrames();
  }
  try {
    disconnect = connectPhoneVideo(canvas, video, () => {
      if (opened && canvas.isConnected) character.classList.add('phone-character-ready');
    });
  } catch {
    fallback();
    return;
  }
  video.addEventListener('error', fallback, { once: true });
  canvas.addEventListener('webglcontextlost', fallback, { once: true });
  video.play().catch(fallback);
}

export function syncPhone() {
  const requested = location.hash === '#pii-phone';
  if (requested === opened) return;
  opened = requested;
  trigger.setAttribute('aria-expanded', String(opened));
  const town=opened && history.state?.phoneOrigin==='#pii-street';
  page.hidden = !opened || town;
  closeTownMap();
  menu.inert = opened;
  if (opened) {
    if(town){openTownMap(returnToWorld);return;}
    if (!page.querySelector('.phone-tray')) prepare();
    playCharacter();
    close.focus({ preventScroll: true });
  } else {
    for (const animation of page.getAnimations()) {
      if (!(animation instanceof CSSAnimation)) animation.cancel();
    }
    stopCharacter();
    character.classList.remove('phone-character-ready');
    character.replaceChildren();
    trigger.focus({ preventScroll: true });
  }
}

trigger.addEventListener('click', async () => {
  if (opened || press) return;
  window.dispatchEvent(new CustomEvent('pii-transition',{detail:900}));
  press = trigger.animate([
    { scale: 1, filter: 'brightness(1)' },
    { scale: .89, filter: 'brightness(1.6) drop-shadow(0 0 18px #d7ffff)', offset: .36 },
    { scale: 1.04, filter: 'brightness(1.28)' },
  ], { duration: reduced.matches ? 85 : 260, easing: 'ease-out' });
  await press.finished;
  press = null;
  if (!['#pii-menu', '#pii-street', '#pii-laboratory'].includes(location.hash)) return;
  history.pushState({ ...history.state, phoneFromMenu: true, phoneOrigin: location.hash }, '', '#pii-phone');
  syncPhone();
});

async function returnToWorld() {
  if (!opened || closing) return;
  closing = true;
  window.dispatchEvent(new CustomEvent('pii-transition',{detail:700}));
  if(history.state?.phoneOrigin==='#pii-street')await exitTownMap();
  if (!reduced.matches && history.state?.phoneOrigin!=='#pii-street') {
    close.animate([
      { scale: 1 },
      { scale: .76, rotate: '-7deg', offset: .4 },
      { scale: 1.07, rotate: '5deg' },
    ], { duration: 230, easing: 'ease-out' });
    const exit = page.animate([
      { scale: 1, translate: '0 0', opacity: 1 },
      { scale: '.976 .992', translate: '0 -12px', opacity: 1, offset: .23 },
      { scale: '1.014 .965', translate: '0 27px', opacity: 1, offset: .52 },
      { scale: '.985 .956', translate: '0 43%', opacity: 0 },
    ], { duration: 440, easing: 'cubic-bezier(.38,.06,.25,1)', fill: 'both' });
    await exit.finished.catch(() => {});
  }
  closing = false;
  if (!opened) return;
  if (history.state?.phoneFromMenu) history.back();
  else {
    history.replaceState(history.state, '', history.state?.phoneOrigin || '#pii-menu');
    syncPhone();
  }
}
page.querySelector('.phone-first').addEventListener('click',async()=>{
  if(!opened || closing)return;
  closing=true;
  const first=page.querySelector('.phone-first');
  first.animate([{filter:'brightness(1)'},{filter:'brightness(1.7) drop-shadow(0 0 24px #fff)'}],{duration:450,fill:'forwards'});
  const glow=document.createElement('div');glow.className='first-screen-glow';document.querySelector('.stage').append(glow);
  await glow.animate([{opacity:0},{opacity:1}],{duration:reduced.matches?100:650,easing:'ease-in-out',fill:'forwards'}).finished;
  sessionStorage.setItem('pii-first-glow','1');
  stopCharacter();
  window.location.assign(window.location.pathname+window.location.search);
});
close.addEventListener('click', returnToWorld);
page.addEventListener('keydown', event => {
  if (event.key === 'Escape') returnToWorld();
  if (event.key !== 'Tab') return;
  const first = page.querySelector('.phone-first');
  if ((event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === close)) {
    event.preventDefault();
    (event.shiftKey ? close : first).focus();
  }
});
