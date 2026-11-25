const stage = document.querySelector('.stage');
const scene = document.querySelector('.scene');
const envelope = document.querySelector('.envelope-position');
const closed = document.querySelector('.envelope-closed');
const back = document.querySelector('.envelope-back');
const front = document.querySelector('.envelope-front');
const sticker = document.querySelector('.sticker');
const paper = document.querySelector('.paper-position');
const flex = document.querySelector('.paper-flex');
const envelopeHit = document.querySelector('.envelope-hit');
const letterHit = document.querySelector('.letter-hit');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const openTransform = 'translate(0px, 200px) scale(.86)';
const wait = ms => new Promise(resolve => setTimeout(resolve, reducedMotion ? Math.min(ms, 80) : ms));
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
  const canvas = document.createElement('canvas');
  canvas.width = 36;
  canvas.height = 36;
  const context = canvas.getContext('2d');
  context.imageSmoothingQuality = 'high';
  context.drawImage(hand, 0, 0, 36, 34.15);
  document.documentElement.style.setProperty('--hand-cursor', `url("${canvas.toDataURL()}") 25 2, auto`);
}
installCursor().catch(() => {});

async function enter() {
  // The first second always contains only the moving dot background.
  const imagesReady = Promise.all([...document.querySelectorAll('.scene img')].map(image => image.decode()));
  await Promise.all([new Promise(resolve => setTimeout(resolve, 1000)), imagesReady]);
  stage.dataset.state = 'entering';
  await motion(envelope, [
    { opacity: 1, transform: 'translateY(1100px) rotate(-3deg)' },
    { opacity: 1, transform: 'translateY(-15px) rotate(.6deg)', offset: .8 },
    { opacity: 1, transform: 'translateY(0px) rotate(0deg)' },
  ], { duration: 1100 });
  stage.dataset.state = 'closed';
  envelopeHit.disabled = false;
}

envelopeHit.addEventListener('click', async () => {
  if (stage.dataset.state !== 'closed') return;
  envelopeHit.disabled = true;
  // Peel while the full closed envelope is still present.
  stage.dataset.state = 'peeling';
  await motion(sticker, [
    { transform: 'translate(0,0) rotate(0) rotateY(0)', opacity: 1, filter: 'drop-shadow(0 2px 2px #895ba955)' },
    { transform: 'translate(-12px,-10px) rotate(-9deg) rotateY(-25deg) skewY(-5deg)', opacity: 1, offset: .35, filter: 'drop-shadow(12px 12px 6px #895ba955)' },
    { transform: 'translate(60px,-95px) rotate(-24deg) rotateY(-78deg) skewY(-12deg)', opacity: 0, filter: 'drop-shadow(18px 24px 12px #895ba900)' },
  ], { duration: 650, easing: 'cubic-bezier(.4,0,.25,1)' });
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
  stage.dataset.state = 'extracting';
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
    zIndex: '1', transformOrigin: '0 0',
    transform: `translate(${origin.x}px, ${origin.y}px) scale(${origin.size / 1050})`,
  });
  scene.append(paper);
  const paperFlight = motion(paper, [
    { transform: `translate(${origin.x}px, ${origin.y}px) scale(${origin.size / 1050})` },
    { transform: 'translate(330px,-390px) scale(.91) rotate(-5deg)', offset: .42 },
    { transform: 'translate(150px,-295px) scale(1.11) rotate(7deg)' },
  ], { duration: 1500, easing: 'cubic-bezier(.3,.05,.18,1)' });
  const bend = motion(flex, [
    { transform: 'perspective(1300px) rotateX(0deg) skewX(0deg)' },
    { transform: 'perspective(1300px) rotateX(-15deg) skewX(-6deg)', offset: .4 },
    { transform: 'perspective(1300px) rotateX(5deg) skewX(2deg)', offset: .76 },
    { transform: 'perspective(1300px) rotateX(0deg) skewX(0deg)' },
  ], { duration: 1500 });
  await wait(590);
  paper.style.zIndex = '4';
  const envelopeShift = motion(envelope, [
    { transform: openTransform },
    { transform: 'translate(270px, 175px) scale(.83) rotate(-6deg)' },
  ], { duration: 1050 });
  await Promise.all([paperFlight, bend, envelopeShift]);
  stage.dataset.state = 'expanded';
});

enter().catch(error => console.error('PIITOPIA assets could not load:', error));
