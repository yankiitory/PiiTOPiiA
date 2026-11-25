import { createColorPage } from './color.js';

const stage = document.querySelector('.stage');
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
const colorPage = createColorPage(motion, reducedMotion);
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
    hand.style.transform = `translate3d(${event.clientX - 28}px, ${event.clientY - 2}px, 0)`;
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
let peeledSticker;

function prepareStickerPeel() {
  const stripCount = 56;
  const stripWidth = stickerWidth / stripCount;
  const peel = document.createElement('div');
  peel.className = 'sticker sticker-peel';
  peel.style.visibility = 'hidden';
  peel.style.height = `${stickerWidth * sticker.naturalHeight / sticker.naturalWidth}px`;
  const strips = Array.from({ length: stripCount }, (_, index) => {
    const x = index * stripWidth;
    const strip = document.createElement('span');
    Object.assign(strip.style, {
      width: `${stripWidth + (index < stripCount - 1 ? .55 : 0)}px`,
      backgroundPositionX: `${-x}px`,
      transform: `translateX(${x}px)`,
    });
    peel.append(strip);
    return { strip, x };
  });
  sticker.before(peel);
  peeledSticker = { peel, strips };
}

async function peelSticker() {
  if (reducedMotion) {
    await motion(sticker, [{ opacity: 1 }, { opacity: 0 }]);
    return;
  }
  const { peel, strips } = peeledSticker;
  peel.style.visibility = 'visible';
  sticker.style.visibility = 'hidden';

  // The peel line moves right. Only the released portion bends around it.
  await new Promise(resolve => {
    let start;
    function frame(now) {
      start ??= now;
      const progress = Math.min((now - start) / 1450, 1);
      const pull = Math.min(progress / .8, 1);
      const edge = stickerWidth * pull * pull * (3 - 2 * pull);
      const release = Math.max(0, (progress - .8) / .2);
      const radius = 49 + release * 30;
      const maxCurl = 1.9;
      for (const { strip, x } of strips) {
        const distance = Math.max(0, edge - x);
        const curl = Math.min(distance / radius, maxCurl);
        const tail = Math.max(0, distance - radius * maxCurl);
        const bentX = distance ? edge - radius * Math.sin(curl) - tail * Math.cos(curl) : x;
        const depth = radius * (1 - Math.cos(curl)) + tail * Math.sin(curl);
        strip.style.transform = `translate3d(${bentX}px, 0, ${depth}px) rotateY(${curl}rad)`;
        strip.style.filter = `brightness(${1 - .2 * (1 - Math.cos(curl))})`;
      }
      peel.style.transform = `translate3d(${release * 35}px, ${-release * 55}px, ${release * 20}px)`;
      peel.style.opacity = String(1 - release);
      if (progress < 1) requestAnimationFrame(frame);
      else resolve();
    }
    requestAnimationFrame(frame);
  });
  peel.remove();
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
  colorPage.reveal();
}

async function openColorPage() {
  if (stage.dataset.state !== 'expanded') return;
  continueButtons.forEach(button => { button.disabled = true; });
  await doorsReady;
  const currentGlow = getComputedStyle(letter).filter;
  stage.dataset.state = 'leaving';
  doors.hidden = false;
  const leave = motion(scene, [
    { opacity: 1, filter: 'drop-shadow(0 0 0px transparent)' },
    { opacity: 1, filter: 'drop-shadow(0 0 30px #c695ff)', offset: .4 },
    { opacity: 0, filter: 'drop-shadow(0 0 48px #e4ccff)' },
  ], { duration: 950, easing: 'ease-in-out' });
  motion(letter, [{ filter: currentGlow }, { filter: 'drop-shadow(0 0 0px transparent)' }], {
    duration: 500, fill: 'none',
  });
  await Promise.all([
    leave,
    motion(leftDoor, [{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }], { duration: 950 }),
    motion(rightDoor, [{ transform: 'translateX(100%) scaleX(-1)' }, { transform: 'translateX(0) scaleX(-1)' }], { duration: 950 }),
    colorPage.ready,
  ]);
  history.pushState(null, '', colorHash);
  await showColorPage();
  await motion(doors, [{ opacity: 1 }, { opacity: 0 }], { duration: 480 });
  doors.hidden = true;
  await colorPage.play();
}

function reportAssetError(error) {
  console.error('PIITOPIA assets could not load:', error);
}

continueButtons.forEach(button => {
  button.addEventListener('click', () => openColorPage().catch(reportAssetError));
});
window.addEventListener('popstate', () => window.location.reload());
if (location.hash === colorHash) showColorPage().then(colorPage.play).catch(reportAssetError);
else enter().catch(reportAssetError);
