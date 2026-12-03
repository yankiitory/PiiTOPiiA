const page = document.querySelector('.menu-page');
export async function revealMenu() {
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
