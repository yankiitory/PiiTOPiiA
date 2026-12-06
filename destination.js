const locations = {
  street: {
    title: 'Pii-street',
    copy: '반짝반짝하고 재밌는 것들이 잔뜩! piitopia의 메인 거리에서 매일매일 새로운 친구들을 만나보자☆',
  },
  house: {
    title: 'Pii-house',
    copy: '멋진 옷을 쇼핑했다면 바로 입어보는 건 어때? 스타일 변화를 주면 분명 기분이 좋아질거야 ☆',
  },
  club: {
    title: 'Pii-C.L.U.B',
    copy: '누구보다 음악에 진심인 Pii들이 모여있는 곳! 같이 춤을 추고 친구가 되자!',
  },
  land: {
    title: 'Pii-LAND',
    copy: '마치 꿈을 꾸는 것 같은 공간. 스트레스를 날려보자!',
  },
  laboratory: {
    title: 'Pii-laboratory',
    copy: 'piitopia 속 제일 가는 박사들의 실험 공간. 근데, 왜인지 무서운 기분이 든다...',
  },
};

const art = './assets/menu/destinations/';
export function destinationPanel(page, motion) {
  const element = page.querySelector('.menu-destination');
  const title = element.querySelector('.destination-title');
  const copy = element.querySelector('.destination-copy');
  const image = element.querySelector('.destination-scene');
  const friends = element.querySelector('.destination-friends');
  const clothes = element.querySelector('.destination-clothes');
  const button = element.querySelector('.destination-go');
  const lock = element.querySelector('.destination-lock');

  for(const site of Object.keys(locations)) {
    for(const suffix of ['title.png','copy.png','scene.webp']) {
      const asset = new Image();
      asset.src = art + site + '-' + suffix;
    }
  }

  button.addEventListener('click', () => {
    if (!motion) return;
    const face = button.firstElementChild;
    for (const animation of face.getAnimations()) animation.cancel();
    face.animate([
      {transform:'scale(.89) skewX(-6deg)',filter:'brightness(1.18)'},
      {transform:'scale(1.085) skewX(3deg)',filter:'brightness(1.09)',offset:.46},
      {transform:'scale(1) skewX(0)',filter:'brightness(1)'},
    ],{duration:380,easing:'cubic-bezier(.20,.75,.31,1)'});
  });

  return {
    element,
    open(site) {
      const location = locations[site];
      title.textContent = location.title;
      copy.textContent = location.copy;
      element.style.setProperty('--destination-title', `url("${art}${site}-title.png")`);
      element.style.setProperty('--destination-copy', `url("${art}${site}-copy.png")`);
      image.src = art + site + '-scene.webp';
      friends.hidden = site === 'house';
      clothes.hidden = site !== 'house';
      button.hidden = site !== 'street';
      lock.hidden = site === 'street';
      element.dataset.site = site;
      element.classList.add('is-open');
      element.inert = false;
      element.removeAttribute('aria-hidden');
    },
    close() {
      element.classList.remove('is-open');
      element.inert = true;
      element.setAttribute('aria-hidden','true');
    },
  };
}
