const page = document.querySelector('.menu-page');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function populateHalftoneSky() {
  const sky = page.querySelector('.menu-horizon-clouds');
  const formations = [
    [[.20,.61,.16,.21],[.35,.44,.18,.28],[.54,.39,.19,.29],[.75,.54,.18,.20],[.87,.60,.10,.14]],
    [[.19,.60,.15,.19],[.30,.52,.14,.25],[.46,.32,.17,.27],[.58,.46,.18,.25],[.74,.57,.19,.18],[.89,.62,.12,.12]],
  ];
  for (const [index, parts] of formations.entries()) {
    const tile = document.createElement('canvas');
    tile.width = 660;
    tile.height = 286;
    const ink = tile.getContext('2d');
    ink.fillStyle = index ? '#8bdcce' : '#78d8c7';
    for (let y=6; y<tile.height; y+=10) for (let x=6; x<tile.width; x+=10) {
      let coverage = 0;
      for (const [cx,cy,w,h] of parts) {
        const distance = Math.hypot((x/tile.width-cx)/w,(y/tile.height-cy)/h);
        coverage = Math.max(coverage, Math.max(0, Math.min(1, (1.26-distance)*1.9)));
      }
      if (coverage < .07) continue;
      ink.beginPath();
      ink.arc(x,y,4.55*coverage,0,Math.PI*2);
      ink.fill();
    }
    const lane = document.createElement('div');
    lane.className = 'halftone-lane';
    for (let i=0; i<3; i++) {
      const cloud = new Image();
      cloud.src = tile.toDataURL();
      cloud.alt = '';
      lane.append(cloud);
    }
    sky.append(lane);
  }
}

function populateClouds() {
  const layout = [[78, 7, 24, 415], [79, 31, 66, 320], [80, 56, 23, 414], [81, 76, 80, 360]];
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
      const path = [{ transform: `translateX(-${width}px)` }, { transform: 'translateX(1920px)' }];
      const leftward = id % 2 === 0;
      const flight = lane.animate(leftward ? path.reverse() : path, { duration, easing: 'linear' });
      if (first) flight.currentTime = duration * (leftward ? 100 - phase : phase) / 100;
      flight.onfinish = () => cross(false);
    }
    cross(true);
  }
}

export async function revealMenu() {
  populateHalftoneSky();
  populateClouds();
  for (const image of page.querySelectorAll('[data-src]')) image.src = image.dataset.src;
  page.hidden = false;
  const canvas = page.querySelector('.menu-world');
  const poster = page.querySelector('.menu-world-poster');
  import('./world.js').then(module => {
    module.drawMenuPark(page.querySelector('.menu-park'));
    return module.showWorld(canvas);
  })
    .then(() => { poster.hidden = true; })
    .catch(error => console.error('PIITOPIA 월드 렌더링 오류', error));
  await poster.decode();
}
