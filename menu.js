const page = document.querySelector('.menu-page');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function populateAsciiSky() {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 324;
  page.querySelector('.menu-horizon-clouds').append(canvas);
  const ink = canvas.getContext('2d');
  ink.font = 'bold 9px monospace';
  ink.textAlign = 'center';
  ink.textBaseline = 'middle';
  const density = ' .:+*#%@';
  const shades = ['#9fcef3','#a4d2f7','#acd9fa','#b4ddfb','#c1e4fb','#cce9fd','#d7efff'];
  const lobes = [
    [6,12,11,7,1.6],[19,13,13,8,1.3],[18,8,8,8,1.45],[30,15,11,5,.97],
    [46,27,15,7,1.45],[55,20,12,9,1.6],[67,24,11,8,1.2],[82,27,13,6,1.35],
    [98,10,10,6,1.35],[111,13,15,8,1.62],[115,6,8,8,1.54],
    [130,30,13,7,1.5],[144,28,13,8,1.61],[147,21,9,9,1.3],
    [23,33,9,4,.90],[92,34,9,4,.90],
  ];
  let last = -Infinity;
  const start = performance.now();
  function paint(now) {
    if (!reduced) requestAnimationFrame(paint);
    if (page.inert) return;
    if (now-last < 55) return;
    last = now;
    const t = reduced ? 0 : (now-start)/1000;
    const clouds = lobes.map(([x,y,w,h,power],i) => ({
      x: (x + t*2.0 + 4.8*Math.sin(t*.47+i*.73)) % 160,
      y: y + 3.2*Math.sin(t*.64+i*.55),
      w: w*(1+.24*Math.sin(t*.71+i*.66)),
      h: h*(1+.27*Math.cos(t*.59+i*.50)),
      power,
    }));
    ink.clearRect(0,0,canvas.width,canvas.height);
    for(let row=0; row<36; row++) for(let col=0; col<160; col++) {
      let field = 0;
      for(const cloud of clouds) {
        const rawX = Math.abs(col-cloud.x);
        const x = Math.min(rawX,160-rawX)/cloud.w;
        const y = (row-cloud.y)/cloud.h;
        const edge = Math.max(0,1-(x*x+y*y));
        field += cloud.power*edge*edge;
      }
      const level = Math.min(7,Math.floor(field*4.9));
      if (!level) continue;
      ink.globalAlpha = .36 + level*.073;
      ink.fillStyle = shades[level-1];
      ink.fillText(density[level],col*6+3,row*9+4);
    }
  }
  requestAnimationFrame(paint);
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
  populateAsciiSky();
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
