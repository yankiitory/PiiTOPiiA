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
    hand.style.transform = `translate3d(${event.clientX - 25}px, ${event.clientY - 2}px, 0)`;
    hand.hidden = false;
    document.documentElement.classList.add('has-hand-cursor');
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', hideHand);
  window.addEventListener('blur', hideHand);
}
installCursor().catch(() => {});

async function enter() {
  // The first second always contains only the moving dot background.
  const imagesReady = Promise.all([...document.querySelectorAll('.scene img')].map(image => image.decode()));
  await Promise.all([new Promise(resolve => setTimeout(resolve, 1000)), imagesReady]);
  stage.dataset.state = 'entering';
  await motion(envelope, [
    { opacity: 1, transform: 'translateY(870px) rotate(-1deg)' },
    { opacity: 1, transform: 'translateY(0px) rotate(0deg)' },
  ], { duration: 1700, easing: 'cubic-bezier(.38,.12,.22,1)' });
  stage.dataset.state = 'closed';
  envelopeHit.disabled = false;
}

envelopeHit.addEventListener('click', async () => {
  if (stage.dataset.state !== 'closed') return;
  envelopeHit.disabled = true;
  // Peel while the full closed envelope is still present.
  stage.dataset.state = 'peeling';
  await motion(sticker, [
    { transform: 'perspective(560px) translate3d(0,0,0) rotateX(0deg) rotateY(0deg)', opacity: 1, filter: 'drop-shadow(0 2px 2px #583b7455)', easing: 'ease-in-out' },
    { transform: 'perspective(560px) translate3d(0,0,0) rotateX(-11deg) rotateY(17deg)', opacity: 1, filter: 'drop-shadow(0 5px 4px #583b7470)', offset: .28 },
    { transform: 'perspective(560px) translate3d(3px,-3px,5px) rotateX(-25deg) rotateY(41deg)', opacity: 1, filter: 'drop-shadow(1px 13px 8px #583b7455)', offset: .56 },
    { transform: 'perspective(560px) translate3d(20px,-26px,24px) rotateX(-32deg) rotateY(48deg)', opacity: .9, filter: 'drop-shadow(3px 19px 12px #583b7433)', offset: .73 },
    { transform: 'perspective(560px) translate3d(70px,-91px,65px) rotateX(-39deg) rotateY(55deg)', opacity: 0, filter: 'drop-shadow(6px 21px 16px #583b7400)' },
  ], { duration: 1300, easing: 'cubic-bezier(.4,0,.25,1)' });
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
  await Promise.all([paperFlight, bend, envelopeShift]);
  stage.dataset.state = 'expanded';
});

enter().catch(error => console.error('PIITOPIA assets could not load:', error));
