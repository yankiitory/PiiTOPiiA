const page = document.querySelector('.menu-page');
const heads = page.querySelector('.menu-heads');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function paintSkyline(layer, seed, near) {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 340;
  const ctx = canvas.getContext('2d');
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const wall = ctx.createLinearGradient(0, 35, 0, 340);
  wall.addColorStop(0, near ? '#56a3d7' : '#9db5e1');
  wall.addColorStop(.56, near ? '#7bb3e6' : '#bad9f1');
  wall.addColorStop(1, near ? '#d5c9ec' : '#e2e0ee');
  for (let x = 0; x < canvas.width;) {
    const w = 27 + Math.floor(random() * 56);
    const top = Math.round(50 + random() * 137);
    ctx.fillStyle = wall;
    ctx.fillRect(x, top, w, 340 - top);
    if (random() > .44) {
      ctx.fillRect(x+w*.24, top-15, w*.57, 16);
      ctx.fillRect(x+w*.52, top-34, 2, 20);
    }
    ctx.fillStyle = 'rgba(255, 255, 255, .30)';
    for (let i=x+7; i<x+w-5; i+=11) {
      for (let j=top+12; j<303; j+=16) if (random()>.45) ctx.fillRect(i,j,4,6);
    }
    x += w + Math.round(random()*6);
  }
  layer.style.backgroundImage = `url(${canvas.toDataURL()})`;
}

function populateSky(character) {
  paintSkyline(page.querySelector('.skyline-far'), 61, false);
  paintSkyline(page.querySelector('.skyline-near'), 92, true);
  const originals = [...character.querySelectorAll('canvas')];
  const placements = [[11, .35], [69, .15], [89, .24], [81, .64], [3, .84], [31, .95]];
  for (const [x, phase] of placements) {
    const fall = document.createElement('div');
    fall.className = 'menu-drop';
    const duration = 24 + x % 7;
    fall.style.cssText = `left:${x}%;--fall:${duration}s;--phase:${-phase * duration}s;--rest:${phase * 1310}px`;
    const head = character.cloneNode(true);
    head.classList.remove('custom-pii');
    head.classList.add('card-pii', 'menu-head');
    head.querySelectorAll('canvas').forEach((canvas, i) => {
      canvas.getContext('2d').drawImage(originals[i], 0, 0);
    });
    head.querySelector('.pii-legs')?.remove();
    head.querySelector('.hair-sparkles')?.remove();
    fall.append(head);
    heads.append(fall);
  }
}

function populateClouds() {
  const layout = [[78, 7, 24, 345], [79, 31, 66, 265], [80, 56, 23, 345], [81, 76, 80, 295]];
  for (const [id, y, phase, width] of layout) {
    const lane = document.createElement('div');
    lane.className = 'menu-cloud';
    lane.style.width = width + 'px';
    const art = new Image();
    art.src = `./assets/menu/cloud-${id}.webp`;
    art.alt = '';
    lane.append(art);
    page.querySelector('.menu-clouds').append(lane);
    function cross(first) {
      lane.style.top = (y + (first ? 0 : Math.random() * 14 - 7)) + '%';
      if (reduced) { lane.style.left = (phase - 8) + '%'; return; }
      const duration = 44000 + Math.random() * 18000;
      const flight = lane.animate([{ transform: `translateX(-${width}px)` }, { transform: 'translateX(1920px)' }],
        { duration, easing: 'linear' });
      if (first) flight.currentTime = duration * phase / 100;
      flight.onfinish = () => cross(false);
    }
    cross(true);
  }
}

export async function revealMenu(character) {
  if (!heads.childElementCount) {
    populateSky(character);
    populateClouds();
    for (const image of page.querySelectorAll('[data-src]')) image.src = image.dataset.src;
  }
  page.hidden = false;
  const canvas = page.querySelector('.menu-world');
  const poster = page.querySelector('.menu-world-poster');
  import('./world.js').then(module => module.showWorld(canvas))
    .then(() => { poster.hidden = true; })
    .catch(error => console.error('PIITOPIA 월드 렌더링 오류', error));
  await poster.decode();
}
