const page = document.querySelector('.menu-page');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  if(page.querySelector('.world-ready')){page.hidden=false;page.querySelector('.menu-world').dispatchEvent(new Event('world-resume'));return;}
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
