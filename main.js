import './audio.js';
import { createIdPage } from './id-card.js';
import { createColorPage } from './color.js';
import { createCustomizePage } from './customize.js';

const stage = document.querySelector('.stage');
if(sessionStorage.getItem('pii-first-glow')){
  sessionStorage.removeItem('pii-first-glow');
  const glow=document.createElement('div');glow.className='first-screen-glow';stage.append(glow);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    glow.animate([{opacity:1},{opacity:0}],{duration:700,easing:'ease-out',fill:'forwards'}).finished.then(()=>glow.remove());
  }));
}
const scene = document.querySelector('.scene');
const envelope = document.querySelector('.envelope-position');
const closed = document.querySelector('.envelope-closed');
const back = document.querySelector('.envelope-back');
const front = document.querySelector('.envelope-front');
const sticker = document.querySelector('.sticker');
const paper = document.querySelector('.paper-position');
const flex = document.querySelector('.paper-flex');
const letter = document.querySelector('.letter');
const dots = document.querySelector('.dots');
const doors = document.querySelector('.doors');
const [leftDoor, rightDoor] = doors.children;
const doorsReady = Promise.all([...doors.children].map(door => door.decode()));
doorsReady.catch(() => {});
const continueButtons = document.querySelectorAll('.continue-hit');
const colorHash = '#pii-color';
const customizeHash = '#pii-customize';
const cardHash = '#pii-id';
const envelopeHit = document.querySelector('.envelope-hit');
const letterHit = document.querySelector('.letter-hit');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const openTransform = 'translate(0px, 200px) scale(.86)';
function motion(element, keyframes, options = {}) {
  const animation = element.animate(keyframes, {
    duration: reducedMotion ? 100 : 850,
    easing: 'cubic-bezier(.22,.8,.25,1)',
    fill: 'forwards',
    ...options,
    ...(reducedMotion ? { duration: 100, delay: 0 } : {}),
  });
  return animation.finished;
}
const colorPage = createColorPage(motion, reducedMotion, color => openCustomizePage(color).catch(reportAssetError));
const customizePage = createCustomizePage(motion, reducedMotion, parts => openIdPage(parts).catch(reportAssetError));
const menuHash = '#pii-menu';
const idPage = createIdPage(motion, reducedMotion, glow => openMenuPage(glow).catch(reportAssetError));
colorPage.ready.catch(() => {});

new ResizeObserver(() => {
  stage.style.setProperty('--scene-scale', String(stage.clientWidth / 1920));
}).observe(stage);

// Both faces come from the supplied PNG; no replacement art is drawn.
const flap = back.cloneNode();
flap.className = 'open-flap';
back.after(flap);

async function installCursor() {
  if (!matchMedia('(pointer: fine)').matches) return;
  const hand = new Image();
  hand.src = './assets/cursor.png';
  await hand.decode();
  hand.className = 'hand-cursor';
  hand.alt = '';
  hand.hidden = true;
  document.body.append(hand);

  function hideHand() {
    hand.hidden = true;
    document.documentElement.classList.remove('has-hand-cursor');
  }
  window.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') { hideHand(); return; }
    hand.style.transform = `translate3d(${event.clientX - 29.4}px, ${event.clientY - 2}px, 0)`;
    hand.hidden = false;
    document.documentElement.classList.add('has-hand-cursor');
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', hideHand);
  window.addEventListener('blur', hideHand);
}
installCursor().catch(() => {});

async function enter() {
  // The first second always contains only the moving dot background.
  const imagesReady = Promise.all([...scene.querySelectorAll('img')].map(image => image.decode()));
  await Promise.all([new Promise(resolve => setTimeout(resolve, 1000)), imagesReady]);
  if (!reducedMotion) prepareStickerPeel();
  stage.dataset.state = 'entering';
  await motion(envelope, [
    { opacity: 1, transform: 'translateY(870px) rotate(-1deg)' },
    { opacity: 1, transform: 'translateY(0px) rotate(0deg)' },
  ], { duration: 1700, easing: 'cubic-bezier(.38,.12,.22,1)' });
  stage.dataset.state = 'closed';
  envelopeHit.disabled = false;
}

const stickerWidth = 280;
let stickerCanvas;
let drawStickerCurl;

function prepareStickerPeel() {
  const height = stickerWidth * sticker.naturalHeight / sticker.naturalWidth;
  const padding = 170;
  const width = stickerWidth + padding * 2;
  const canvasHeight = height + padding * 2;
  const resolution = 2;
  const perspective = 780;
  stickerCanvas = document.createElement('canvas');
  stickerCanvas.className = 'sticker';
  stickerCanvas.width = width * resolution;
  stickerCanvas.height = Math.ceil(canvasHeight * resolution);
  Object.assign(stickerCanvas.style, {
    width: `${width}px`,
    height: `${canvasHeight}px`,
    marginLeft: `${-padding}px`,
    marginTop: `${-padding}px`,
  });

  const context = stickerCanvas.getContext('2d');
  context.setTransform(resolution, 0, 0, resolution, padding * resolution, padding * resolution);
  context.imageSmoothingQuality = 'high';
  context.drawImage(sticker, 0, 0, stickerWidth, height);
  sticker.replaceWith(stickerCanvas);

  // Project the curling section in strips and keep the unpeeled section flat.
  drawStickerCurl = (edge, release) => {
    const radius = 47 + release * 24;
    const maxCurl = 1.74;
    const liftX = release * 32;
    const liftY = -release * 54;

    function project(x) {
      const distance = edge - x;
      const curl = Math.min(distance / radius, maxCurl);
      const tail = Math.max(0, distance - radius * maxCurl);
      const bentX = edge - radius * Math.sin(curl) - tail * Math.cos(curl);
      const depth = radius * (1 - Math.cos(curl)) + tail * Math.sin(curl) + release * 16;
      const scale = perspective / (perspective - depth);
      return { x: (bentX + liftX - 140) * scale + 140, scale };
    }

    const sourceScale = sticker.naturalWidth / stickerWidth;
    context.clearRect(-padding, -padding, width, canvasHeight);
    const remaining = stickerWidth - edge;
    if (remaining > 0) {
      context.drawImage(sticker, edge * sourceScale, 0, remaining * sourceScale,
        sticker.naturalHeight, edge, 0, remaining, height);
    }
    // Paint the lifted sections from the crease towards the edge, nearest last.
    for (let end = edge; end > 0;) {
      const start = Math.max(0, end - 2);
      const left = project(start);
      const right = project(end);
      const projectedWidth = right.x - left.x;
      const scale = (left.scale + right.scale) / 2;
      const top = height * (1 - scale) / 2 + liftY * scale;
      if (Math.abs(projectedWidth) > .03) {
        context.save();
        context.translate(left.x, top);
        context.scale(Math.sign(projectedWidth), 1);
        context.drawImage(sticker, start * sourceScale, 0, (end - start) * sourceScale,
          sticker.naturalHeight, 0, 0, Math.abs(projectedWidth) + .4, height * scale);
        context.restore();
      }
      end = start;
    }
  };
}

async function peelSticker() {
  if (reducedMotion) {
    await motion(sticker, [{ opacity: 1 }, { opacity: 0 }]);
    return;
  }

  await new Promise(resolve => {
    let start;
    function frame(now) {
      start ??= now;
      const progress = Math.min((now - start) / 1450, 1);
      const pull = Math.min(progress / .8, 1);
      const edge = stickerWidth * (.15 * pull + .85 * pull * pull * (3 - 2 * pull));
      const release = Math.max(0, (progress - .8) / .2);
      // The initial frame is already painted by the same canvas.
      if (progress > 0) drawStickerCurl(edge, release);
      stickerCanvas.style.opacity = String(1 - release);
      if (progress < 1) requestAnimationFrame(frame);
      else resolve();
    }
    requestAnimationFrame(frame);
  });
  stickerCanvas.remove();
}

envelopeHit.addEventListener('click', async () => {
  if (stage.dataset.state !== 'closed') return;
  envelopeHit.disabled = true;
  // Peel while the full closed envelope is still present.
  const currentGlow = getComputedStyle(envelope).filter;
  stage.dataset.state = 'peeling';
  const fadeGlow = motion(envelope, [
    { filter: currentGlow }, { filter: 'drop-shadow(0 0 0px transparent)' },
  ], { duration: 480, fill: 'none', easing: 'ease-out' });
  await Promise.all([peelSticker(), fadeGlow]);
  stage.dataset.state = 'opening';
  back.style.opacity = '1';
  front.style.opacity = '1';
  flap.style.opacity = '1';
  const reposition = motion(envelope, [
    { transform: 'translate(0,0) scale(1)' },
    { transform: openTransform },
  ], { duration: 1150 });
  await motion(closed, [
    { transform: 'rotateX(0deg)', opacity: 1 },
    { transform: 'rotateX(90deg)', opacity: .8 },
  ], { duration: 380, easing: 'ease-in' });
  closed.style.visibility = 'hidden';
  await motion(flap, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 550 });
  await Promise.all([
    reposition,
    motion(paper, [
      { opacity: 1, transform: 'translateY(470px)' },
      { opacity: 1, transform: 'translateY(-8px)', offset: .85 },
      { opacity: 1, transform: 'translateY(0px)' },
    ], { duration: 1050 }),
  ]);
  stage.dataset.state = 'open';
  letterHit.disabled = false;
  letterHit.focus({ preventScroll: true });
});

letterHit.addEventListener('click', async () => {
  if (stage.dataset.state !== 'open') return;
  letterHit.disabled = true;
  const currentGlow = getComputedStyle(letter).filter;
  stage.dataset.state = 'extracting';
  const fadeGlow = motion(letter, [
    { filter: currentGlow }, { filter: 'drop-shadow(0 0 0px transparent)' },
  ], { duration: 480, fill: 'none', easing: 'ease-out' });
  // Lift within the pocket until the bottom of the artwork clears the opening.
  await motion(paper, [
    { transform: 'translateY(0px)' },
    { transform: 'translateY(-425px)' },
  ], { duration: 720, easing: 'cubic-bezier(.35,.18,.4,1)' });

  const scale = stage.clientWidth / 1920;
  const sceneRect = scene.getBoundingClientRect();
  const rect = paper.getBoundingClientRect();
  const origin = {
    x: (rect.left - sceneRect.left) / scale,
    y: (rect.top - sceneRect.top) / scale,
    size: rect.width / scale,
  };
  // Keep the paper at its exact visible position when it leaves the pocket layer.
  paper.getAnimations().forEach(animation => animation.cancel());
  Object.assign(paper.style, {
    left: '0px', top: '0px', width: '1050px', height: '1050px', opacity: '1',
    zIndex: '4', transformOrigin: '0 0',
    transform: `translate(${origin.x}px, ${origin.y}px) scale(${origin.size / 1050})`,
  });
  scene.append(paper);
  const paperFlight = motion(paper, [
    { transform: `translate(${origin.x}px, ${origin.y}px) scale(${origin.size / 1050})` },
    { transform: 'translate(285px,-425px) scale(.98) rotate(-3deg)', offset: .38 },
    { transform: 'translate(150px,-295px) scale(1.11) rotate(7deg)' },
  ], { duration: 1050, easing: 'cubic-bezier(.3,.05,.18,1)' });
  const bend = motion(flex, [
    { transform: 'perspective(1300px) rotateX(0deg) skewX(0deg)' },
    { transform: 'perspective(1300px) rotateX(-15deg) skewX(-6deg)', offset: .4 },
    { transform: 'perspective(1300px) rotateX(5deg) skewX(2deg)', offset: .76 },
    { transform: 'perspective(1300px) rotateX(0deg) skewX(0deg)' },
  ], { duration: 1050 });
  const envelopeShift = motion(envelope, [
    { transform: openTransform },
    { transform: 'translate(270px, 175px) scale(.83) rotate(-6deg)' },
  ], { duration: 1050 });
  await Promise.all([paperFlight, bend, envelopeShift, fadeGlow]);
  stage.dataset.state = 'expanded';
  continueButtons.forEach(button => { button.disabled = false; });
  scene.querySelector('.continue-letter').focus({ preventScroll: true });
});

async function showColorPage() {
  await colorPage.ready;
  scene.hidden = true;
  dots.hidden = true;
  stage.dataset.state = 'color';
  colorPage.reveal(history.state?.piiColor);
  customizePage.prepare().catch(() => {});
}

function closeDoors() {
  doors.hidden = false;
  return Promise.all([
    motion(leftDoor, [{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }], { duration: 950 }),
    motion(rightDoor, [{ transform: 'translateX(100%) scaleX(-1)' }, { transform: 'translateX(0) scaleX(-1)' }], { duration: 950 }),
  ]);
}

async function clearDoors() {
  await motion(doors, [{ opacity: 1 }, { opacity: 0 }], { duration: 480 });
  hideDoors();
}

function hideDoors() {
  doors.hidden = true;
  for (const panel of [doors, leftDoor, rightDoor]) {
    panel.getAnimations().forEach(animation => animation.cancel());
  }
}

async function openColorPage() {
  if (stage.dataset.state !== 'expanded') return;
  continueButtons.forEach(button => { button.disabled = true; });
  const currentGlow = getComputedStyle(letter).filter;
  stage.dataset.state = 'leaving';
  await doorsReady;
  const leave = motion(scene, [
    { opacity: 1, filter: 'drop-shadow(0 0 0px transparent)' },
    { opacity: 1, filter: 'drop-shadow(0 0 30px #c695ff)', offset: .4 },
    { opacity: 0, filter: 'drop-shadow(0 0 48px #e4ccff)' },
  ], { duration: 950, easing: 'ease-in-out' });
  motion(letter, [{ filter: currentGlow }, { filter: 'drop-shadow(0 0 0px transparent)' }], {
    duration: 500, fill: 'none',
  });
  await Promise.all([leave, closeDoors(), colorPage.ready]);
  history.pushState(null, '', colorHash);
  await showColorPage();
  await clearDoors();
  await colorPage.play();
}

async function showCustomizePage(color) {
  await Promise.all([customizePage.prepare(), colorPage.ready]);
  scene.hidden = true;
  dots.hidden = true;
  colorPage.page.hidden = true;
  stage.dataset.state = 'customize';
  await customizePage.reveal(colorPage.getColor(color), history.state?.piiParts);
  idPage.prepare().catch(() => {});
}

async function openCustomizePage(color) {
  if (stage.dataset.state !== 'color') return;
  stage.dataset.state = 'leaving-color';
  colorPage.page.inert = true;
  await Promise.all([doorsReady, customizePage.prepare()]);
  await Promise.all([
    closeDoors(),
    motion(colorPage.page, [{ opacity: 1 }, { opacity: 0 }], { duration: 950, easing: 'ease-in-out' }),
  ]);
  history.replaceState({ piiColor: color }, '', colorHash);
  history.pushState({ piiColor: color }, '', customizeHash);
  await showCustomizePage(color);
  await clearDoors();
  await customizePage.play();
}

async function openIdPage(parts) {
  if (stage.dataset.state !== 'customize') return;
  stage.dataset.state = 'leaving-customize';
  customizePage.page.inert = true;
  await Promise.all([doorsReady, idPage.prepare()]);
  await Promise.all([
    closeDoors(),
    motion(customizePage.page, [{ opacity: 1 }, { opacity: 0 }], { duration: 950, easing: 'ease-in-out' }),
  ]);
  const state = { ...history.state, piiParts: parts };
  history.replaceState(state, '', customizeHash);
  history.pushState(state, '', cardHash);
  customizePage.page.hidden = true;
  stage.dataset.state = 'id-card';
  await idPage.reveal(customizePage.character);
  await Promise.all([
    motion(leftDoor, [{ transform: 'translateX(0)' }, { transform: 'translateX(-100%)' }], { duration: 710 }),
    motion(rightDoor, [{ transform: 'translateX(0) scaleX(-1)' }, { transform: 'translateX(100%) scaleX(-1)' }], { duration: 710 }),
    idPage.play(),
  ]);
  hideDoors();
}

async function showIdPage() {
  await Promise.all([idPage.prepare(), customizePage.prepare(), colorPage.ready]);
  await customizePage.reveal(colorPage.getColor(history.state?.piiColor), history.state?.piiParts, false);
  scene.hidden = true;
  dots.hidden = true;
  stage.dataset.state = 'id-card';
  await idPage.reveal(customizePage.character);
  await idPage.play();
}

async function showMenuPage() {
  const { syncPhone } = await import('./phone.js');
  const { revealMenu } = await import('./menu.js');
  scene.hidden = true;
  dots.hidden = true;
  stage.dataset.state = 'menu';
  await revealMenu();
  syncPhone();
}

async function openMenuPage(glow) {
  if (stage.dataset.state !== 'id-card') return;
  stage.dataset.state = 'leaving-id';
  document.querySelector('.id-page').hidden = true;
  const closing = closeDoors();
  const fadeGlow = motion(glow, [{ opacity: 1 }, { opacity: 0 }],
    { duration: 1200, easing: 'ease-in-out' }).then(() => glow.remove());
  await closing;
  history.pushState(history.state, '', menuHash);
  try {
    await showMenuPage();
  } finally {
    await Promise.all([
      motion(leftDoor, [{ transform: 'translateX(0)' }, { transform: 'translateX(-100%)' }], { duration: 720 }),
      motion(rightDoor, [{ transform: 'translateX(0) scaleX(-1)' }, { transform: 'translateX(100%) scaleX(-1)' }], { duration: 720 }),
    ]);
    hideDoors();
    await fadeGlow;
  }
}

const streetHash = '#pii-street';
const menu = document.querySelector('.menu-page');
const wipe = menu.querySelector('.street-cloud-wipe');
let enteringStreet = false;

async function showStreetPage() {
  const [street, {syncPhone}] = await Promise.all([import('./street.js'), import('./phone.js')]);
  // A normal arrival already owns the painted avatar. Rebuild it from the
  // same history entry used by the ID card when reloading or going forward.
  if (!customizePage.character.querySelector('.pii-face > canvas')) {
    await Promise.all([customizePage.prepare(), colorPage.ready]);
    await customizePage.reveal(colorPage.getColor(history.state?.piiColor), history.state?.piiParts, false);
  }
  for (const image of menu.querySelectorAll('.menu-phone [data-src], .menu-move [data-src]')) {
    if (!image.hasAttribute('src')) image.src = image.dataset.src;
  }
  scene.hidden = dots.hidden = true;
  menu.hidden = false;
  await street.showStreet(menu, customizePage.character);
  stage.dataset.state = 'street';
  syncPhone();
}

const laboratoryHash='#pii-laboratory';
async function showLaboratoryPage(){
  const [{showLaboratory},{syncPhone}]=await Promise.all([import('./laboratory.js'),import('./phone.js')]);
  if(!customizePage.character.querySelector('.pii-face > canvas')){
    await Promise.all([customizePage.prepare(),colorPage.ready]);
    await customizePage.reveal(colorPage.getColor(history.state?.piiColor),history.state?.piiParts,false);
  }
  for(const image of menu.querySelectorAll('.menu-phone [data-src]'))if(!image.src)image.src=image.dataset.src;
  scene.hidden=dots.hidden=true;menu.hidden=false;
  await showLaboratory(menu,customizePage.character);
  stage.dataset.state='laboratory';syncPhone();
}
const bubbles=document.createElement('div');bubbles.className='laboratory-wipe';bubbles.hidden=true;menu.append(bubbles);
function bubbleCover(){
  bubbles.replaceChildren();
  // A round, stepped pixel bubble with a white rim and pastel reflected light.
  const sprite=document.createElement('canvas');sprite.width=sprite.height=32;
  const ctx=sprite.getContext('2d');
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const d=Math.hypot(x-15.5,y-15.5);
    if(d>14)continue;
    ctx.fillStyle=d>12?'#ffffff':x+y>37?'#eee8f5':'#edf7fc';
    ctx.fillRect(x,y,1,1);
  }
  ctx.fillStyle='#fff';ctx.fillRect(8,7,5,3);ctx.fillRect(7,9,3,5);ctx.fillRect(12,6,3,2);
  bubbles.style.setProperty('--bubble-art',`url('${sprite.toDataURL()}')`);
  for(let i=0;i<38;i++){
    const b=document.createElement('i');
    // Different sizes, trajectories and timing avoid a repeating tiled pattern.
    const x=((i*.61803398875)%1)*112-8,y=((i*.41421356237+.17)%1)*120-10;
    b.style.cssText=`left:${x}%;top:${y}%;--delay:${(i*73)%340}ms;--bubble-size:${120+(i*97)%240}px;--drift:${-65+(i*41)%130}px;--rise:${-45-(i*29)%120}px`;
    bubbles.append(b);
  }
  bubbles.hidden=false;
  return motion(bubbles,[{backgroundColor:'transparent'},{backgroundColor:'transparent',offset:.3},{backgroundColor:'#fbfdff'}],{duration:1150});
}

function cloudCover() {
  wipe.hidden = false;
  if (!wipe.childElementCount) {
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 8; col++) {
        const cloud = document.createElement('i');
        cloud.style.cssText = `left:${col*14-10+row%2*5}%;top:${row*25-13}%;--delay:${col*40+row%3*45}ms`;
        wipe.append(cloud);
      }
    }
  }
  return motion(wipe, [{backgroundColor:'transparent'}, {backgroundColor:'transparent',offset:.48}, {backgroundColor:'#fff'}], {duration:850});
}

menu.querySelector('.destination-go').addEventListener('click', async () => {
  if (enteringStreet || stage.dataset.state !== 'menu') return;
  enteringStreet = true;
  if(menu.querySelector('.menu-destination').dataset.site==='laboratory'){
    try{
      await Promise.all([cloudCover(),import('./laboratory.js')]);
      history.pushState({...history.state},'',laboratoryHash);
      await showLaboratoryPage();
      await motion(wipe,[{opacity:1},{opacity:0}],{duration:600});
    }catch(error){
      history.replaceState(history.state,'',menuHash);menu.removeAttribute('data-laboratory');
      const lab=menu.querySelector('.laboratory-view');if(lab)lab.hidden=true;
      for(const el of menu.querySelectorAll('.menu-scenery,.menu-destination'))el.inert=false;
      reportAssetError(error);
    }finally{wipe.hidden=true;wipe.getAnimations().forEach(a=>a.cancel());enteringStreet=false;}
    return;
  }
  try {
    await Promise.all([cloudCover(),import('./street.js')]);
    history.pushState({...history.state}, '', streetHash);
    await showStreetPage();
    await motion(wipe, [{opacity:1},{opacity:0}], {duration:620});
  } catch (error) {
    if (location.hash === streetHash) history.replaceState(history.state, '', menuHash);
    menu.removeAttribute('data-street');
    menu.querySelector('.street-view').hidden = true;
    reportAssetError(error);
  } finally {
    wipe.hidden = true;
    wipe.getAnimations().forEach(animation => animation.cancel());
    enteringStreet = false;
  }
});

menu.querySelector('.street-return').addEventListener('click',async()=>{
  if(enteringStreet || ![streetHash,laboratoryHash].includes(location.hash))return;
  enteringStreet=true;
  const bus=menu.querySelector('.street-return');
  try{
    await bus.animate([{scale:1},{scale:.89,filter:'brightness(1.6)',offset:.36},{scale:1.04}],
      {duration:matchMedia('(prefers-reduced-motion: reduce)').matches?85:260,easing:'ease-out'}).finished;
    const cover=wipe;
    await cloudCover();
    history.pushState({...history.state},'',menuHash);
    menu.removeAttribute('data-street');menu.removeAttribute('data-laboratory');menu.querySelector('.street-view').hidden=true;
    const laboratory=menu.querySelector('.laboratory-view');if(laboratory)laboratory.hidden=true;
    for(const el of menu.querySelectorAll('.menu-scenery,.menu-destination'))el.inert=false;
    await showMenuPage();
    await motion(cover,[{opacity:1},{opacity:0}],{duration:620});
  }catch(error){reportAssetError(error);}
  finally{for(const layer of [wipe,bubbles]){layer.hidden=true;layer.getAnimations().forEach(a=>a.cancel());}enteringStreet=false;}
});

function reportAssetError(error) {
  console.error('PIITOPIA assets could not load:', error);
}

continueButtons.forEach(button => {
  button.addEventListener('click', () => openColorPage().catch(reportAssetError));
});
window.addEventListener('popstate', () => {
  const base = location.hash === '#pii-phone' ? history.state?.phoneOrigin || menuHash : location.hash;
  if ((stage.dataset.state === 'menu' && base === menuHash) || (stage.dataset.state === 'street' && base === streetHash) || (stage.dataset.state==='laboratory' && base===laboratoryHash)) {
    import('./phone.js').then(({ syncPhone }) => syncPhone()).catch(reportAssetError);
  } else window.location.reload();
});
if(location.hash===laboratoryHash || (location.hash==='#pii-phone'&&history.state?.phoneOrigin===laboratoryHash)){
  showLaboratoryPage().catch(reportAssetError);
} else if (location.hash === streetHash || (location.hash === '#pii-phone' && history.state?.phoneOrigin === streetHash)) {
  showStreetPage().catch(reportAssetError);
} else if ([menuHash, '#pii-phone'].includes(location.hash)) {
  showMenuPage().catch(reportAssetError);
} else if (location.hash === cardHash) {
  showIdPage().catch(reportAssetError);
} else if (location.hash === customizeHash) {
  showCustomizePage(history.state?.piiColor).then(customizePage.play).catch(reportAssetError);
} else if (location.hash === colorHash) {
  showColorPage().then(colorPage.play).catch(reportAssetError);
} else enter().catch(reportAssetError);
