const scripts={
 pink:{name:'BiBi',color:'#f5abec',lines:[
'오, 처음 보는 얼굴이네. 어때, 새로운 네 모습은 마음에 들어?',
'여기가 정확히 어떤 우주인지는 모르지만...',
'눈알 모양 디저트에, 초콜릿이 묻은 건물이라니.\n말도 안되는 걸 봐서는 아마 꿈이겠지.',
'하지만 아직 현실로 돌아가고 싶진 않아.\n이런 머리를 하면 분명 아빠한테 쫓겨날 걸?',
'아. 내 이름은 BiBi고 여기선 DJ를 하고 있어.\n혹시 너도 파티에 가고 싶니?'],choices:[['가고 싶어',['좋아. 어디선가 케이크를 얻는다면 내게 가져와볼래?\n그럼 티켓이랑 교환해줄게 ♪','교환할 마음이 든다면 나한테 다시 말을 걸어줘.']],['딱히...',['아쉽네. 파티에 가고 싶어지면 말해줘.']]]},
 lime:{name:'PANPAN',color:'#cfff87',lines:['....................','....................'],choices:[['넌 누구야?',['....................','이상한 사람은 아니니까 오해는 하지 말아줘.']]]},
 blue:{name:'KAZUMA',color:'#a7efff',lines:['piitopia에 오게 된 거? 매일 연구실에 갇혀 일만 하다가,\n4일만에 집에 갔는데 우편함에 편지가 와있던데.','그 이후로 난 다시 태어났어. 락스타가 되는 게 꿈이였는데,\n이룰 수 있게 됐지!','그럼 내일 출근 따위는 안해도 되는거지?']}
};
let busy=false;
const portraits=new Map();
function preparePortrait(name){
 if(!portraits.has(name)){
  const image=new Image();image.className='npc-animation';image.alt='';image.draggable=false;
  image.src=`./assets/dialog/${name}.webp`;
  portraits.set(name,{image,ready:image.decode().catch(()=>{})});
 }
 return portraits.get(name);
}
export function warmNpcDialog(){
 const warm=()=>{for(const name of Object.keys(scripts))preparePortrait(name);
  document.fonts.load('32px Mona8x12');
  for(const file of ['box','name']){const image=new Image();image.src=`./assets/dialog/${file}.png`;image.decode().catch(()=>{});}
 };
 if('requestIdleCallback' in window)requestIdleCallback(warm,{timeout:2000});else setTimeout(warm,600);
}
export async function openNpcDialog(name,trigger,menu){
 if(busy)return;busy=true;
 window.dispatchEvent(new CustomEvent('pii-transition',{detail:850}));
 const prepared=preparePortrait(name);
 const data=scripts[name],reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 menu.inert=true;document.querySelector('.stage').classList.add('npc-talking');
 await trigger.animate([{backgroundColor:'#fff0',filter:'brightness(1)'},{backgroundColor:'#ffffff85',filter:'brightness(1.6)',offset:.45},{backgroundColor:'#fff0',filter:'brightness(1)'}],{duration:reduced?0:230}).finished;
 const page=document.createElement('section');page.className='scene npc-dialog';page.tabIndex=-1;
 page.setAttribute('role','dialog');page.setAttribute('aria-modal','true');page.setAttribute('aria-label',data.name+'와 대화');page.style.setProperty('--npc-color',data.color);
 page.innerHTML='<div class="npc-dim"></div><div class="npc-portrait"><img class="npc-animation" alt="" draggable="false"></div><div class="npc-box"><div class="npc-name"></div><p class="npc-line" aria-live="polite"></p><span class="npc-next">▼</span></div><div class="npc-choices"></div>';
 await prepared.ready;
 const portrait=prepared.image;
 page.querySelector('.npc-animation').replaceWith(portrait);
 document.querySelector('.stage').append(page);
 page.querySelector('.npc-name').textContent=data.name;
 let lines=[...data.lines],index=0,choices=data.choices,selecting=false,closing=false;
 const text=page.querySelector('.npc-line'),options=page.querySelector('.npc-choices');
 let timer=0,typing=false;
 function finishLine(){
   clearTimeout(timer);typing=false;text.textContent=lines[index];
   page.querySelector('.npc-next').hidden=!!(index===lines.length-1&&choices);
   if(index===lines.length-1&&choices){selecting=true;
     for(const [label,reply] of choices){const button=document.createElement('button');button.textContent=label;
       button.onclick=e=>{e.stopPropagation();lines=reply;index=0;choices=null;render();page.focus();};options.append(button);}
   }
 }
 function render(){
   clearTimeout(timer);options.replaceChildren();selecting=false;
   page.querySelector('.npc-next').hidden=true;
   // Reserve the full centered layout so line breaks do not jump while typing.
   text.replaceChildren();
   if(reduced){finishLine();return;}
   typing=true;const chars=Array.from(lines[index]);let count=0;
   const glyphs=chars.map(char=>{const span=document.createElement('span');span.textContent=char;span.style.visibility='hidden';return span;});
   const ink=document.createElement('span');ink.append(...glyphs);text.append(ink);
   function type(){if(closing)return;glyphs[count++].style.visibility='visible';if(count>=chars.length){finishLine();return;}timer=setTimeout(type,chars[count-1]==='\n'?130:/[.,?!♪]/.test(chars[count-1])?125:32);}
   timer=setTimeout(type,100);
 }
 async function advance(){if(closing)return;if(typing){finishLine();return;}if(selecting)return;if(index<lines.length-1){index++;render();return;}closing=true;clearTimeout(timer);window.dispatchEvent(new CustomEvent('pii-transition',{detail:400}));
 if(!reduced)await page.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'-55px 25px'}],{duration:350,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'}).finished;
 page.remove();menu.inert=false;document.querySelector('.stage').classList.remove('npc-talking');busy=false;trigger.focus({preventScroll:true});
 }
 page.addEventListener('click',advance);page.addEventListener('keydown',e=>{if(e.key==='Tab'){const buttons=[...options.querySelectorAll('button')];if(buttons.length){e.preventDefault();buttons[(buttons.indexOf(document.activeElement)+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();}else{e.preventDefault();page.focus();}}if((e.key==='Enter'||e.key===' ')&&e.target===page){e.preventDefault();advance();}});
 render();page.focus({preventScroll:true});
}
