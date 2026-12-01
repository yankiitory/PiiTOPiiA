const page = document.querySelector('.menu-page');
const heads = page.querySelector('.menu-heads');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function populateSky(character) {
  const face = character.querySelector('.pii-face');
  const originals = [...face.querySelectorAll('canvas')];
  const placements = [[11, .35], [69, .15], [89, .24], [81, .64], [3, .84], [31, .95]];
  for (const [x, phase] of placements) {
    const fall = document.createElement('div');
    fall.className = 'menu-drop';
    const duration = 24 + x % 7;
    fall.style.cssText = `left:${x}%;--fall:${duration}s;--phase:${-phase * duration}s;--rest:${phase * 1310}px`;
    const characterHead = document.createElement('div');
    characterHead.className = 'pii-character menu-head';
    const copy = face.cloneNode(true);
    copy.querySelectorAll('canvas').forEach((canvas, i) => canvas.getContext('2d').drawImage(originals[i], 0, 0));
    copy.querySelector('.hair-sparkles')?.remove();
    characterHead.append(copy);
    fall.append(characterHead);
    heads.append(fall);
  }
}

function populateClouds() {
  const layout = [[78, 7, 24, 460], [79, 31, 66, 355], [80, 56, 23, 465], [81, 76, 80, 395]];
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
