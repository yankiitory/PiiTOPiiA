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

async function peelSticker() {
  if (reducedMotion) {
    await motion(sticker, [{ opacity: 1 }, { opacity: 0 }]);
    return;
  }
  const width = 280;
  const stripCount = 56;
  const stripWidth = width / stripCount;
  const peel = document.createElement('div');
  peel.className = 'sticker sticker-peel';
  peel.style.height = `${width * sticker.naturalHeight / sticker.naturalWidth}px`;
  const strips = Array.from({ length: stripCount }, (_, index) => {
    const strip = document.createElement('span');
    strip.style.width = `${stripWidth + (index < stripCount - 1 ? .55 : 0)}px`;
    strip.style.backgroundPositionX = `${-index * stripWidth}px`;
    peel.append(strip);
    return strip;
  });
  sticker.before(peel);
  sticker.style.visibility = 'hidden';

  // The peel line moves right. Only the released portion bends around it.
  await new Promise(resolve => {
    const start = performance.now();
    function frame(now) {
      const progress = Math.min((now - start) / 1450, 1);
      const pull = Math.min(progress / .8, 1);
      const edge = width * pull * pull * (3 - 2 * pull);
      const release = Math.max(0, (progress - .8) / .2);
      const radius = 49 + release * 30;
      const maxCurl = 1.9;
      for (const [index, strip] of strips.entries()) {
        const x = index * stripWidth;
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
  stage.dataset.state = 'peeling';
  await peelSticker();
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
