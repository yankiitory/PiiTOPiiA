export const streetWidth=384;
export const streetHeight=216;
const stripWidth=streetWidth*3;
// Render at the 1920px stage resolution instead of enlarging a 768px canvas.
const density=5;
const artNames=['stop','cafe','mural','shop','booth','gacha','apartments','pink-head','pink-feet','blue-head','blue-feet',
  'lime-head','lime-feet','cloud-blue','cloud-pink','cloud-yellow','cloud-mint','car','bus'];

// Original PNGs are kept byte-for-byte; only transparent export margins are excluded.
const sourceBounds={stop:[120,75,702,1473],cafe:[0,0,1253,1254],shop:[56,51,1306,966],
  booth:[32,64,963,1311],gacha:[105,21,1101,850],apartments:[73,31,1228,1049],
  car:[72,12,1648,819],bus:[93,30,1644,827]};
export async function loadStreetArt(){
  const entries=await Promise.all(artNames.map(async name=>{
    const sprite=new Image();
    sprite.src=`./assets/street/${name}.${name.startsWith('cloud-')?'webp':'png'}`;
    await sprite.decode();
    return [name,sourceBounds[name]?await createImageBitmap(sprite,...sourceBounds[name]):sprite];
  }));
  return Object.fromEntries(entries);
}

function surface(w,h){
  const c=document.createElement('canvas');
  c.width=w*density;
  c.height=h*density;
  const g=c.getContext('2d');
  g.imageSmoothingEnabled=false;
  g.scale(density,density);
  return g;
}

function rect(g,x,y,w,h,color){
  g.fillStyle=color;
  g.fillRect(x,y,w,h);
}

function wrap(x,period){
  return ((x%period)+period)%period;
}

function pavement(g) {
  rect(g,0,139,stripWidth,52,'#62586f');
  rect(g,0,139,stripWidth,6,'#62586f');
  for(let row=0;row<4;row++){
    const y=145+row*11;
    for(let col=0;col<Math.ceil(stripWidth/22);col++){
      const x=col*22;
      const dark=(row+col)%2===1;
      rect(g,x,y,21,10,dark?'#776a87':'#bfb0d5');
      rect(g,x+1,y,19,1,dark?'#a99aba':'#ded3ec');
      rect(g,x+1,y+8,19,1,dark?'#504657':'#9281a7');
      if(dark){
        rect(g,x+4,y+3,13,4,'#5f536f');
        rect(g,x+5,y+4,12,3,'#8f7fa2');
        rect(g,x+6,y+5,10,1,'#b7a7cd');
      }else if(col%3!==0){
        rect(g,x+7,y+5,2,1,'#a08eb7');
        rect(g,x+15,y+3,1,1,'#d8cce7');
      }
      // Stepped bevels and sparse square grain stay aligned to the pixel grid.
      rect(g,x+1,y+1,1,7,dark?'#9b8baa':'#d8cce7');
      rect(g,x+19,y+2,1,7,dark?'#504657':'#9281a7');
      rect(g,x+2,y+9,18,1,dark?'#504657':'#9281a7');
      for(let dot=0;dot<4;dot++){
        const px=2+(col*7+row*3+dot*5)%17,py=2+(dot*3+col)%6;
        rect(g,x+px,y+py,1,1,dark?'#b3a4c166':'#7c6b9666');
      }
    }
  }
  rect(g,0,189,stripWidth,2,'#d6c9e7');
  rect(g,0,191,stripWidth,25,'#89709f');
  rect(g,0,192,stripWidth,2,'#a087b5');
  rect(g,0,213,stripWidth,3,'#705786');
  for(let x=0;x<stripWidth;x+=18){
    rect(g,x,189,17,1,x%36?'#b8a8cd':'#e6dcf1');
    if(x%54===0)rect(g,x+7,202,17,1,'#e9d8e9');
    rect(g,x+4,196+(x*17%16),2,1,'#bda6ce');
  }
  for(const x of [379,761])for(let i=0;i<6;i++){
    rect(g,x+i*6,194,4,21,'#d8c3e2');
  }
}
function skyline(g,layer) {
  const lower=153;
  const hues=layer===0?['#cce5eb','#d5eaf0','#d7e7f0']:['#a2bfdc','#a8c7dd','#a8c2dc'];
  for(let i=0;i<32;i++){
    const width=19+(i*41%20);
    const x=i*37-(i%2)*6;
    const height=(22+(i*31%41)+(layer===0?17:0))*1.22;
    const top=lower-height;
    const color=hues[i%hues.length];
    rect(g,x,top,width,height,color);
    rect(g,x+4,top-4-(i%3)*2,width-10,6+(i%3)*2,color);
    if(i%4===1)rect(g,x+width-12,top-15,1,14,color);
  }
}
function sky(g){
  for(let y=0;y<streetHeight;y++){
    const t=Math.min(1,y/106);
    const pixel=y%2===0?1:0;
    rect(g,0,y,stripWidth,1,`rgb(${Math.round(150+105*t+pixel)},${Math.round(252+3*t)},${Math.round(223+32*t)})`);
  }
  for(let y=4;y<110;y+=4)for(let x=(y*9)%15;x<stripWidth;x+=17){
    if((x*13+y*7)%6<2)rect(g,x,y,1,1,'#f2fffa65');
  }
}

function atWidth(image,width){
  return Math.round(width*image.height/image.width);
}

function solid(image,color){
  const g=surface(image.width,image.height);
  g.drawImage(image,0,0);
  g.globalCompositeOperation='source-in';
  rect(g,0,0,image.width,image.height,color);
  return g.canvas;
}

function paleCloud(image){
  const g=surface(image.width,image.height);
  g.drawImage(image,0,0);
  g.globalCompositeOperation='source-atop';
  rect(g,0,0,image.width,image.height,'#fff7ffb3');
  return g.canvas;
}

// Cache outlines at display resolution while retaining the original image detail.
export function outlined(image,width,height,radius=.65){
  const pad=3,g=surface(width+pad*2,height+pad*2);
  const mask=surface(width,height);
  mask.drawImage(image,0,0,width,height);
  mask.globalCompositeOperation='source-in';
  rect(mask,0,0,width,height,'#655078');
  g.save();
  g.shadowColor='#47325780';g.shadowBlur=2*density;g.shadowOffsetY=1.2*density;
  g.drawImage(mask.canvas,pad,pad,width,height);
  g.restore();
  for(let i=0;i<16;i++){
    const angle=i*Math.PI/8;
    g.drawImage(mask.canvas,pad+Math.cos(angle)*radius,pad+Math.sin(angle)*radius,width,height);
  }
  g.drawImage(image,pad,pad,width,height);
  return {image:g.canvas,width:width+pad*2,height:height+pad*2,pad};
}
function fence(target){
  // Build on the logical pixel grid, then enlarge without smoothing.
  const pixels=document.createElement('canvas');
  pixels.width=stripWidth;pixels.height=streetHeight;
  const g=pixels.getContext('2d');
  g.lineCap='square';g.lineJoin='miter';
  const stroke=(path)=>{
    g.beginPath();path();g.strokeStyle='#504657';g.lineWidth=2.2;g.stroke();
  };
  for(let x=-28;x<stripWidth;x+=28){
    stroke(()=>{g.moveTo(x,141);g.lineTo(x,114);g.moveTo(x+14,141);g.lineTo(x+14,118);});
    stroke(()=>{g.moveTo(x,116);g.bezierCurveTo(x+4,110,x+10,111,x+14,107);
      g.bezierCurveTo(x+18,111,x+24,110,x+28,116);});
    stroke(()=>{g.moveTo(x+14,111);g.bezierCurveTo(x+4,106,x+10,103,x+14,107);
      g.bezierCurveTo(x+18,103,x+24,106,x+14,111);});
    for(const sign of [-1,1])stroke(()=>{
      g.moveTo(x+14,137);g.bezierCurveTo(x+14+sign*2,130,x+14+sign*13,124,x+14+sign*11,119);
      g.bezierCurveTo(x+14+sign*9,114,x+14+sign*3,118,x+14+sign*7,122);
      g.moveTo(x+14,136);g.bezierCurveTo(x+14+sign*10,143,x+14+sign*13,134,x+14+sign*8,135);
      g.bezierCurveTo(x+14+sign*6,136,x+14+sign*9,138,x+14+sign*10,136);
    });
  }
  for(const y of [115,140]){
    rect(g,0,y,stripWidth,3,'#504657');
  }
  // Threshold edge coverage for crisp steps, with dots clipped inside the ironwork.
  const texture=g.getImageData(0,0,stripWidth,streetHeight);
  for(let y=0;y<streetHeight;y++)for(let x=0;x<stripWidth;x++){
    const offset=(y*stripWidth+x)*4;
    const inside=texture.data[offset+3]>=110;
    texture.data[offset+3]=inside?255:0;
    if(inside){
      const dot=(x+(Math.floor(y/4)%2)*2)%5===0&&y%4===0;
      texture.data[offset]=dot?151:80;
      texture.data[offset+1]=dot?203:70;
      texture.data[offset+2]=dot?185:87;
    }
  }
  g.putImageData(texture,0,0);
  target.drawImage(pixels,0,0,stripWidth,streetHeight);
}
function skyDetails(g,camera,time){
  for(let i=0;i<12;i++){
    const x=wrap(i*37+time*.8-camera*.13,streetWidth+20)-10;
    const y=10+(i*29%67);
    const pulse=.5+.5*Math.sin(time*2.1+i*1.7);
    g.globalAlpha=.45+.55*pulse;
    const size=1.8+pulse*.7;
    g.save();g.translate(Math.round(x),Math.round(y));
    g.shadowColor='#aa85d4';g.shadowBlur=4*pulse;
    rect(g,-size,-.7,size*2+1,1.4,'#9976c3');
    rect(g,-.7,-size,1.4,size*2+1,'#9976c3');
    rect(g,-1.2,-1.2,2.4,2.4,'#d5b9f2');g.restore();
  }
  // Separate Latin crosses float gently among the twinkling stars.
  for(let i=0;i<7;i++){
    const x=Math.round(wrap(25+i*59+time*(1.1+i%3*.2)-camera*.16,streetWidth+24)-12);
    const y=Math.round(15+(i*19%62)+Math.sin(time*.7+i)*2);
    g.globalAlpha=.55+.25*Math.sin(time*1.2+i)**2;
    rect(g,x,y-3,1.2,7,'#88729f');
    rect(g,x-2,y-1,5.2,1.2,'#88729f');
    rect(g,x,y-2,.4,5,'#d1bce6');
  }
  g.globalAlpha=1;
  const x=wrap(time*8+50-camera*.1,streetWidth+60)-30,y=23+Math.sin(time*.28)*2;
  // Small stepped silhouette and a fading contrail.
  for(let i=0;i<9;i++)rect(g,x-7-i*2,y+.5,1,.5,`rgba(255,255,255,${.36-i*.035})`);
  rect(g,x-5,y,10,1.2,'#fffaf6');rect(g,x+4,y+.3,2,.6,'#bba8cf');
  rect(g,x-1,y-3,1,6,'#e0d0ec');rect(g,x-2,y-1,3,3,'#fffaf6');
  rect(g,x-5,y-1.5,1,2,'#cfbce0');
}

// Each short walk ends inside its home patch and includes a pause.
function npcMotion(time,index){
  if(!time)return {offset:0,step:0};
  const elapsed=time+index*1.37;
  const interval=Math.floor(elapsed/4.7);
  const local=elapsed%4.7;
  const offsetAt=n=>Math.sin((n+1)*41.32+index*12.3)*8;
  const from=interval===0?0:offsetAt(interval-1);
  const to=offsetAt(interval);
  const progress=Math.min(1,local/1.14);
  return {offset:Math.round(from+(to-from)*progress),
    step:progress<1?Math.round(Math.abs(Math.sin(progress*2*Math.PI))*2):0};
}

// Left edge and baseline of each sprite, measured along the three-screen strip.
const buildings=[
  ['cafe',93,160,146],
  ['shop',381,157,191],
  ['booth',720,160,101],
  ['gacha',855,160,116],
  ['apartments',989,165,155]
];
const fixtures=[['stop',15,156,55],['mural',250,153,112]];

export function createStreetArt(canvas,foreground,art,onNpcFrame=()=>{}){
  canvas.width=foreground.width=streetWidth*density;
  canvas.height=foreground.height=streetHeight*density;
  const g=canvas.getContext('2d',{alpha:false});
  const near=foreground.getContext('2d');
  for(const layer of [g,near]){
    layer.scale(density,density);
    layer.imageSmoothingEnabled=false;
  }
  const background=surface(stripWidth,streetHeight);
  const cityFar=surface(stripWidth,streetHeight);
  const cityNear=surface(stripWidth,streetHeight);
  const walk=surface(stripWidth,streetHeight);
  sky(background);
  skyline(cityFar,0);
  skyline(cityNear,1);
  pavement(walk);
  const railing=surface(stripWidth,streetHeight);fence(railing);
  const mural=outlined(art.mural,112,atWidth(art.mural,112));
  const npcs=[['pink',333,165],['blue',643,160],['lime',954,164]].map(([name,x,y])=>{
    // Reference: pink has the yellow boots; lime has the fluffy feet.
    const feetName=name==='pink'?'lime':name==='lime'?'pink':'blue';
    const head=art[name+'-head'],feet=art[feetName+'-feet'];
    const headWidth=43.2,feetWidth=headWidth*(name==='pink'?.62:name==='blue'?.78:.78);
    const headHeight=headWidth*head.height/head.width;
    const feetHeight=feetWidth*feet.height/feet.width;
    // Normalize the complete silhouette, rather than head width, across all NPCs.
    // Pink boots tuck into the cheeks; panda feet sit below the fur.
    const overlap=name==='pink'?feetHeight*.65:name==='lime'?0:feetHeight*.25;
    const scale=42/(headHeight+feetHeight-overlap);
    return {x,y,head:outlined(head,headWidth*scale,headHeight*scale),
      feet:outlined(feet,feetWidth*scale,feetHeight*scale),overlap:overlap*scale,
      headWidth:headWidth*scale,headHeight:headHeight*scale,
      feetWidth:feetWidth*scale,feetHeight:feetHeight*scale};
  });
  const clouds=[
    [art['cloud-blue'],226,22,138],[art['cloud-pink'],586,46,106],
    [art['cloud-yellow'],844,19,124],[art['cloud-mint'],963,50,103],
    [solid(art['cloud-yellow'],'#fff9c8'),-31,57,128],
    [solid(art['cloud-pink'],'#f9d8f7'),431,24,123],
    [solid(art['cloud-blue'],'#fcffff'),1077,1,131]
  ].map(([image,x,y,width])=>[paleCloud(image),x,y,width*.8]);
  return (camera,time)=>{
    g.drawImage(background.canvas,0,0,stripWidth,streetHeight);
    // White square dots drift left to right over the gradient, behind the town.
    for(let row=0;row<20;row++)for(let col=0;col<30;col++){
      const px=wrap(col*15+(row%2)*7+time*2.4-camera*.2,streetWidth+16)-8;
      rect(g,Math.round(px),4+row*5.5,1.35,1.35,'#ffffffc9');
    }
    skyDetails(g,camera,time);
    for(const [i,[image,start,y,width]] of clouds.entries()){
      const x=Math.round(wrap(start+180+time*(7+i%3*1.2),stripWidth+360))-180-camera;
      if(x+width>0&&x<streetWidth)g.drawImage(image,x,y,width,atWidth(image,width));
    }
    g.drawImage(cityFar.canvas,-Math.round(camera*.53),0,stripWidth,streetHeight);
    g.drawImage(cityNear.canvas,-Math.round(camera*.73),0,stripWidth,streetHeight);
    g.drawImage(walk.canvas,-camera,0,stripWidth,streetHeight);
    g.drawImage(railing.canvas,-camera,0,stripWidth,streetHeight);
    for(const [name,origin,base,width] of fixtures){
      const h=atWidth(art[name],width);
      g.save();
      if(name==='mural')g.globalAlpha=.78;
      if(name==='mural')g.drawImage(mural.image,origin-camera-mural.pad,base-h-mural.pad,mural.width,mural.height);
      else g.drawImage(art[name],origin-camera,base-h,width,h);
      g.restore();
    }
    for(const [index,[name,origin,base,width]] of buildings.entries()){
      const x=origin-camera;
      if(x+width<0||x>streetWidth)continue;
      const image=art[name],h=atWidth(image,width);
      const phase=time?(time*.46+index*.21)%1:0;
      const hop=Math.max(0,Math.sin(phase*Math.PI*2))**3*3.4;
      const wobble=time?Math.sin(time*2.0+index)*.012:0;
      g.save();
      g.translate(x+width/2,base-hop);
      g.transform(1,0,wobble,1-wobble,0,0);
      g.drawImage(image,-width/2,-h,width,h);
      // A few flickering pixels, kept within the storefront silhouette.
      if(time&&Math.floor(time*3+index)%5===0)rect(g,width*.17,-h*.27,1,1,'#fff4b9');
      g.restore();
    }
    for(const [index,npc] of npcs.entries()){
      const {x,y,head,feet,headWidth,headHeight,feetWidth,feetHeight,overlap}=npc;
      const move=npcMotion(time,index);
      const at=x-camera+move.offset;
      onNpcFrame(index,at-headWidth/2,y-42,headWidth,42);
      if(at+headWidth/2<0||at-headWidth/2>streetWidth)continue;
      const nod=time?Math.sin(time*2.5+index)*.15:0;
      g.save();g.fillStyle='#58406f50';
      g.filter='blur(1px)';g.beginPath();
      g.ellipse(at,y+.8,headWidth*.43,1.8,0,0,Math.PI*2);g.fill();g.restore();
      const headBottom=y-feetHeight+overlap+nod-move.step;
      g.drawImage(head.image,at-headWidth/2-head.pad,headBottom-headHeight-head.pad,head.width,head.height);
      g.drawImage(feet.image,at-feetWidth/2-feet.pad,y-feetHeight-move.step-feet.pad,feet.width,feet.height);
    }
    near.clearRect(0,0,streetWidth,streetHeight);
    for(const [i,[image,width,start]] of [[art.car,155,470],[art.bus,184,749]].entries()){
      const x=Math.round(wrap(start+205-time*56,stripWidth+410))-205-camera;
      if(x+width<0||x>streetWidth)continue;
      const h=atWidth(image,width);
      near.drawImage(image,x,234+i*2-h,width,h);
    }
  };
}

// Shared street atmosphere, without the pavement, buildings or NPCs.
export function createTownSky(canvas){
  canvas.width=1920;canvas.height=1080;
  const g=canvas.getContext('2d');g.scale(density,density);g.imageSmoothingEnabled=false;
  const background=surface(stripWidth,streetHeight),far=surface(stripWidth,streetHeight),near=surface(stripWidth,streetHeight);
  sky(background);skyline(far,0);skyline(near,1);
  return time=>{
    g.drawImage(background.canvas,0,0,stripWidth,streetHeight);
    for(let row=0;row<28;row++)for(let col=0;col<30;col++){
      rect(g,Math.round(wrap(col*15+(row%2)*7+time*2.4,streetWidth+16)-8),4+row*5.5,1.35,1.35,'#ffffffc9');
    }
    skyDetails(g,0,time);
    // Carry the sky palette through the lower canvas instead of fading to white.
    const lower=g.createLinearGradient(0,145,0,216);
    lower.addColorStop(0,'#c6ffe8');lower.addColorStop(1,'#a1efd9');
    rect(g,0,153,streetWidth,63,lower);
    for(let row=0;row<11;row++)for(let col=0;col<30;col++)
      rect(g,Math.round(wrap(col*15+(row%2)*7+time*2.4,400)-8),154+row*5.5,1.35,1.35,'#ffffff99');
    for(let i=-1;i<24;i++){
      const x=wrap(i*22+time*3,528)-22,h=8+((i+25)*17%19);
      rect(g,x,207-h,17,h,'#89749e');
      rect(g,x+3,204-h,11,3,'#89749e');
      for(let y=210-h;y<204;y+=4)for(let wx=x+3;wx<x+14;wx+=4)rect(g,wx,y,1,1,'#bca9cf');
    }
    g.drawImage(far.canvas,0,0,stripWidth,streetHeight);
    g.drawImage(near.canvas,0,0,stripWidth,streetHeight);
  };
}
