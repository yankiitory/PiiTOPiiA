// One player outside the scenes keeps the soundtrack alive during navigation.
const audio=document.createElement('audio');
audio.src='./assets/audio/aor.mp3';audio.loop=true;audio.autoplay=true;audio.preload='auto';audio.volume=.35;
audio.setAttribute('aria-hidden','true');document.body.append(audio);
const toggle=document.createElement('button');toggle.type='button';toggle.className='bgm-toggle';
const note='<svg viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" d="M7 2h7v9h-1v2h-4v-1H8v-2h1V9h3V5H8v8H7v2H3v-1H2v-2h1v-1h3V2z"/></svg>';
toggle.innerHTML=`<span class="bgm-disc"><img src="./assets/audio/cd-cutout.png" alt="" draggable="false"></span><span class="bgm-notes" aria-hidden="true">${[0,1,2].map(i=>`<span class="bgm-note note-${i}">${note}</span>`).join('')}</span>`;
document.querySelector('.stage').append(toggle);
let enabled=true,starting=false;
function reflect(){
 const playing=!audio.paused&&!audio.ended;
 toggle.classList.toggle('is-muted',!playing);
 toggle.setAttribute('aria-label',playing?'배경음 끄기':'배경음 켜기');
 toggle.setAttribute('aria-pressed',String(playing));
}
async function play(){
 if(!enabled||starting||!audio.paused)return;
 starting=true;
 try{await audio.play();}catch{/* Keep the play control available if autoplay is blocked. */}
 finally{starting=false;reflect();}
}
function begin(event){
 if(event.target.closest?.('.bgm-toggle')||!enabled)return;
 if(event.type==='keydown'&&(event.repeat||event.metaKey||event.ctrlKey||event.altKey))return;
 play();
}
window.addEventListener('pointerdown',begin,{capture:true});
window.addEventListener('keydown',begin,{capture:true});
toggle.addEventListener('click',()=>{
 if(!audio.paused){enabled=false;audio.pause();reflect();}
 else{enabled=true;play();}
});
audio.addEventListener('playing',reflect);audio.addEventListener('pause',reflect);
audio.addEventListener('error',()=>{toggle.classList.add('is-muted');toggle.setAttribute('aria-label','배경음 다시 재생');});
reflect();

// Request sound immediately; browsers may require the first pointer/key gesture.
play();

// Scene transitions can hide the controls without touching the persistent player.
let transitionTimer;
window.addEventListener('pii-transition',event=>{
 const stage=document.querySelector('.stage');
 clearTimeout(transitionTimer);stage.dataset.bgmTransition='true';
 transitionTimer=setTimeout(()=>delete stage.dataset.bgmTransition,Number(event.detail)||700);
});
