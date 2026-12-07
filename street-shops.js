// Native-resolution artwork for three continuous screens. Shapes are filled on
// the integer grid, with depth carried by adjacent color planes and cast shadows.
export const streetWidth = 384;
export const streetHeight = 216;
const detailScale = 3;
const stripWidth = streetWidth * 3;
function surface(width,height,scale=1) {
  const canvas=document.createElement('canvas');
  canvas.width=width*scale;
  canvas.height=height*scale;
  const context=canvas.getContext('2d');
  context.imageSmoothingEnabled=false;
  context.scale(scale,scale);
  return context;
}
function rect(g,x,y,w,h,color) {
  g.fillStyle=color;
  g.fillRect(x,y,w,h);
}
function polygon(g,points,color) {
  const rows=points.map(([,y])=>y);
  for(let y=Math.min(...rows);y<Math.max(...rows);y++){
    const cuts=[];
    for(let i=0;i<points.length;i++){
      const [ax,ay]=points[i], [bx,by]=points[(i+1)%points.length];
      const scan=y+.5;
      if((ay<=scan && by>scan)||(by<=scan && ay>scan)) cuts.push(ax+(bx-ax)*(scan-ay)/(by-ay));
    }
    cuts.sort((a,b)=>a-b);
    for(let i=0;i<cuts.length;i+=2){
      const left=Math.ceil(cuts[i]-.5);
      rect(g,left,y,Math.ceil(cuts[i+1]-.5)-left,1,color);
    }
  }
}
function oval(g,x,y,rx,ry,color) {
  for(let row=-ry;row<=ry;row++){
    const w=Math.round(rx*Math.sqrt(1-(row/ry)**2));
    rect(g,x-w,y+row,w*2+1,1,color);
  }
}
function star(g,x,y,color,size=1) {
  rect(g,x-size,y-3*size,2*size,6*size,color);
  rect(g,x-3*size,y-size,6*size,2*size,color);
  rect(g,x-2*size,y-2*size,4*size,4*size,color);
}
function glitter(g,x,y,w,h,colors,spacing=4) {
  for(let j=0;j<h;j+=spacing)for(let i=0;i<w;i+=spacing){
    const seed=((i+13)*71 ^ (j+3)*23 ^ (x+9)*43)>>>0;
    if(seed%7<3)rect(g,x+i+(seed%3)*.5,y+j,.5,seed%5===0?1:.5,colors[seed%colors.length]);
  }
}
function sparkle(g,x,y,r,color) {
  polygon(g,[[x,y-r],[x+2,y-2],[x+r,y],[x+2,y+2],[x,y+r],[x-2,y+2],[x-r,y],[x-2,y-2]],color);
}
function pavement(g) {
  rect(g,0,139,stripWidth,52,'#e5bede');
  rect(g,0,140,stripWidth,4,'#d39edd');
  rect(g,0,190,stripWidth,26,'#624b85');
  rect(g,0,188,stripWidth,2,'#ccb4d9');
  rect(g,0,191,stripWidth,1,'#715ba9');
  rect(g,0,213,stripWidth,3,'#7562ab');
  for(let row=0;row<6;row++)for(let i=-1;i<58;i++){
    const x=i*20+row%2*10,y=140+row*8;
    rect(g,x,y,19,7,['#fff0fa','#ffdbf3','#d9afe8','#f4cbf0'][(i+row+4)%4]);
    rect(g,x+1,y,17,1,'#fff0f6');
    if((i+row)%3===0)rect(g,x+5,y+4,3,1,'#dfbfe0');
  }
  for(let x=0;x<stripWidth;x+=18){
    rect(g,x,188,17,2,x%36?'#e9d4ec':'#fff1ec');
    if(x%54===0)rect(g,x+7,203,17,1,'#eee0ee');
    rect(g,x+4,195+(x*17%16),2+x%3,1,'#baafd3');
  }
  for(const x of [379,761])for(let i=0;i<6;i++){
    rect(g,x+i*6,191,4,25,'#e7d8eb');
  }
}
function spriteAt(g,sprite,x,base,width){
  const height=Math.round(width*sprite.height/sprite.width);
  const y=base-height;
  g.drawImage(sprite,x,y,width,height);
  return {x,y,width,height,base};
}

const muralGlyphs = {
  P:[30,17,17,30,16,16,16],
  a:[0,0,14,1,15,17,15], i:[4,0,12,4,4,4,14], o:[0,0,14,17,17,17,14],
  p:[0,0,30,17,30,16,16], t:[8,8,30,8,8,9,6]
};
function muralText(g,copy,x,y,colors) {
  [...copy].forEach((letter,index)=>{
    muralGlyphs[letter]?.forEach((bits,row)=>{
      for(let col=0;col<5;col++) if(bits & (16>>col)){
        rect(g,x+(index*6+col)*2+Math.round((6-row)*.65),y-index*2+row*2,2,2,colors[index%colors.length]);
      }
    });
  });
}

function mural(g){
  rect(g,247,79,116,63,'#6868a6');
  polygon(g,[[363,79],[373,86],[373,140],[363,143]],'#544582');
  for(let row=0;row<12;row++){
    for(let x=248;x<362;x+=12){
      rect(g,x,81+row*5,11,4,['#7977af','#779bb5','#a078b3'][(row+x/4|0)%3]);
      rect(g,x,81+row*5,10,1,'#b1a1cd');
    }
  }
  polygon(g,[[252,114],[262,107],[286,107],[313,98],[340,90],[356,92],[359,104],
    [351,111],[324,112],[300,122],[273,132],[257,131],[251,125]],'#f4c2f0');
  polygon(g,[[254,114],[267,110],[286,110],[314,101],[341,93],[354,94],[357,104],
    [348,109],[324,109],[298,120],[272,129],[258,129],[253,123]],'#b8f4e5');
  for(const [x,y] of [[257,113],[352,97]]){
    oval(g,x,y,4,4,'#f4dbfa');oval(g,x+1,y,2,2,'#846dbf');
    rect(g,x+1,y-2,1,1,'#fff6ff');
  }
  muralText(g,'Piitopia',261,112,['#7863ac','#9e5da4','#6464a3','#9464b0']);
  sparkle(g,269,96,3,'#ffe9a5');sparkle(g,339,125,4,'#f9c4ef');
}

function jewelLantern(g,x,base){
  rect(g,x+7,base-35,5,35,'#a67ab7');
  for(let y=base-34;y<base-3;y+=5)rect(g,x+7,y,5,2,'#f5aacf');
  rect(g,x+5,base-3,9,3,'#a778b4');
  oval(g,x+9,base-38,9,10,'#75b9d5');
  oval(g,x+8,base-40,6,7,'#b4e8ed');
  sparkle(g,x+8,base-40,4,'#fff3bd');
  rect(g,x+3,base-31,13,2,'#ecacd4');
  rect(g,x+6,base-50,6,2,'#d7b5da');
}
function storefronts(g,art) {
  // The store and patio edges meet the rear edge of the brick walkway.
  rect(g,42,147,194,3,'#d9a4cc');
  polygon(g,[[49,135],[217,135],[236,146],[236,149],[42,149],[42,146]],'#f7d4e9');
  const cafe=spriteAt(g,art.kissaten,40,147,198);

  mural(g);

  const gacha=spriteAt(g,art.gacha,431,149,94);
  const booth=spriteAt(g,art.booth,589,148,60);
  const boutique=spriteAt(g,art.boutique,831,149,199);

  for(const [x,base,width] of [[11,152,35],[372,150,35],[531,151,36],[705,149,40],[774,151,32],[1065,151,41],[1126,150,31]]){
    oval(g,x+Math.round(width*.5),base,Math.round(width*.41),2,'#c897cc');
    spriteAt(g,art.tree,x,base,width);
  }
  for(const [x,base,width] of [[10,154,12],[231,152,12],[406,151,12],[557,153,12],[725,151,12],[790,152,12],[1055,152,12],[1110,152,12]]){
    oval(g,x+6,base,7,2,'#c08dc2');
    spriteAt(g,art['spiral-lamp'],x,base,width);
  }
  for(const x of [369,572,688,1089]){
    jewelLantern(g,x,155);
  }
  return [cafe,gacha,booth,boutique];
}

function skyline(g,layer) {
  const lower=153;
  const hues=layer===0?['#cfd1fa','#dfccfa','#c7cdf6']:['#a297da','#b9aaed','#acbaf0'];
  for(let i=0;i<32;i++){
    const width=19+(i*41%20);
    const x=i*37-(i%2)*6;
    const height=22+(i*31%41)+(layer===0?17:0);
    const top=lower-height;
    const color=hues[i%hues.length];
    rect(g,x,top,width,height,color);
    rect(g,x+4,top-4-(i%3)*2,width-10,6+(i%3)*2,color);
    if(i%4===1)rect(g,x+width-12,top-15,1,14,color);
    for(let y=top+6;y<lower-5;y+=8)for(let j=4;j<width-3;j+=6){
      if((i*5+y+j)%4===0)continue;
      rect(g,x+j,y,3,3,layer===0?'#eaf0fc':'#dde9f8');
    }
  }
}
function cloud(g,x,y) {
  const points = [[0,16],[0,11],[5,11],[5,7],[13,7],[13,3],[20,3],[20,0],[33,0],[33,4],[40,4],
    [40,8],[49,8],[49,12],[55,12],[55,16],[51,19],[6,19]];
  polygon(g,points.map(([dx,dy])=>[x+dx,y+dy]),'#fbf4ff');
  polygon(g,[[x+4,y+15],[x+18,y+15],[x+18,y+12],[x+29,y+12],[x+29,y+9],
    [x+36,y+9],[x+36,y+13],[x+46,y+13],[x+46,y+16],[x+54,y+16],[x+50,y+19],[x+6,y+19]],'#e1dcf7');
}
function sky(g) {
  const bands=['#8872e3','#9b87ee','#aca0f7','#c2b6fa','#d4ccfc','#e1d7fc','#f7e4f9'];
  for(let i=0;i<bands.length;i++){
    const y=i*22;
    rect(g,0,y,stripWidth,22,bands[i]);
    if(i>0)for(let x=0;x<stripWidth;x+=2){
      rect(g,x+(x%4===0?0:1),y-1,1,1,bands[i]);
      rect(g,x,y+1,1,1,bands[i-1]);
    }
  }
  glitter(g,0,3,stripWidth,85,['#f1d7ff','#ccafff','#fff2ff'],5);
  // Oversize orbit arcs drawn as separated pixels above the skyline.
  for(let i=0;i<4;i++){
    const cx=120+i*307,cy=17+i%2*9;
    for(let x=-63;x<=63;x+=2){
      const y=Math.round(Math.sqrt(1-(x/64)**2)*21);
      rect(g,cx+x,cy+y,1,.5,'#eacaff');
      if(x%6===0)rect(g,cx+x,cy+y+2,.5,.5,'#e5c5ff');
    }
    sparkle(g,cx+62,cy+6,5,'#fff9d6');
  }
  oval(g,303,41,15,15,'#f8e8f3');
  for(let i=0;i<15;i++)cloud(g,i*80-41,11+(i*27%47));
  for(let i=0;i<8;i++){
    const x=17+i*149,y=10+(i*31%46);
    star(g,x,y,'#e4effc');
    rect(g,x+14,y+4,2,1,'#e8f2fd');
  }
}
function balloon(g,x,y) {
  oval(g,x,y,12,13,'#e1a9db');
  oval(g,x,y-1,8,12,'#eec4ec');
  oval(g,x,y-1,4,12,'#fbdae4');
  rect(g,x-6,y-10,4,2,'#fff4f9');
  star(g,x+1,y-1,'#fff2df');
  rect(g,x-6,y+11,12,3,'#d6a4cf');
  rect(g,x-4,y+14,1,5,'#b49abd');rect(g,x+3,y+14,1,5,'#b49abd');
  rect(g,x-4,y+19,8,4,'#d8a2b2');rect(g,x-4,y+18,8,1,'#f0c9b6');
}
function trafficSilhouette(isBus){
  const g=surface(125,48);
  const ink='#4d365d';
  if(isBus){
    polygon(g,[[3,14],[11,7],[110,7],[122,13],[123,35],[115,42],[8,42],[1,37]],ink);
  }else{
    polygon(g,[[1,28],[10,22],[35,20],[54,5],[92,5],[106,19],[119,23],
      [124,30],[123,39],[115,42],[7,42],[1,37]],ink);
  }
  oval(g,22,39,9,8,ink);oval(g,103,39,9,8,ink);
  return g.canvas;
}

function drawTraffic(g,cars,cameraLeft,time){
  for(let i=0;i<cars.length;i++){
    const direction=i%2===0?1:-1;
    const width=i%2===0?127:159;
    const height=Math.round(width*cars[i].height/cars[i].width);
    const x=Math.round(wrap(365+i*273+time*71*direction-cameraLeft*.28,862))-160;
    if(x>streetWidth||x+width<0)continue;
    g.save();
    g.translate(direction===-1?x+width:x,224+i%2*5-height);
    g.scale(direction,1);
    g.drawImage(cars[i],0,0,width,height);
    g.restore();
  }
}

function storefrontLights(g,stores,cameraLeft,time){
  const accents=[
    [[.12,.22],[.32,.13],[.65,.17],[.86,.25]],
    [[.17,.20],[.80,.20],[.62,.61]],
    [[.30,.19],[.70,.20],[.51,.60]],
    [[.11,.15],[.49,.23],[.73,.18],[.87,.51]]
  ];
  const windows=[
    [.16,.52,.17,.20],
    [.21,.34,.18,.31],
    [.31,.29,.38,.52],
    [.06,.40,.17,.33]
  ];
  stores.forEach(({x,y,width,height},index)=>{
    const left=x-cameraLeft;
    if(left>streetWidth||left+width<0)return;
    const cycle=(time*.26+index*.35)%2.4;
    if(cycle<1){
      // Catch a passing glint across a recessed window pane.
      const [u,v,w,h]=windows[index];
      const window={x:left+Math.round(width*u),y:y+Math.round(height*v),
        width:Math.round(width*w),height:Math.round(height*h)};
      const sheen=Math.round(window.x-8+(window.width+16)*cycle);
      g.save();
      g.beginPath();
      g.rect(window.x,window.y,window.width,window.height);
      g.clip();
      polygon(g,[[sheen+5,window.y],[sheen+8,window.y],[sheen-2,window.y+window.height],
        [sheen-5,window.y+window.height]],'#fff3ff46');
      g.restore();
    }
    for(const [sequence,[u,v]] of accents[index].entries()){
      const phase=(time*.8+index*.7+sequence*.42)%3.5;
      if(phase<.42){
        const px=left+Math.round(width*u),py=y+Math.round(height*v);
        sparkle(g,px,py,phase<.12||phase>.33?2:4,sequence%2?'#ffd1ee':'#fff9d5');
      }
    }
  });
}
function wrap(value,period) {
  return ((value%period)+period)%period;
}
export function createStreetArt(canvas,foreground,art) {
  canvas.width=streetWidth*detailScale;
  canvas.height=streetHeight*detailScale;
  foreground.width=canvas.width;
  foreground.height=canvas.height;
  const g=canvas.getContext('2d',{ alpha:false });
  g.imageSmoothingEnabled=false;
  g.scale(detailScale,detailScale);
  const near=foreground.getContext('2d');
  near.imageSmoothingEnabled=false;
  near.scale(detailScale,detailScale);
  const background=surface(stripWidth,streetHeight,detailScale);
  const distant=surface(stripWidth,streetHeight,detailScale);
  const skylineFront=surface(stripWidth,streetHeight,detailScale);
  const buildings=surface(stripWidth,streetHeight,detailScale);
  sky(background);
  skyline(distant,0);
  skyline(skylineFront,1);
  pavement(buildings);
  const stores=storefronts(buildings,art);
  const car=trafficSilhouette(false),bus=trafficSilhouette(true);
  const silhouettes=[car,bus,car];
  return (cameraLeft,time)=>{
    g.drawImage(background.canvas,-Math.round(cameraLeft*.23),0,stripWidth,streetHeight);
    g.drawImage(distant.canvas,-Math.round(cameraLeft*.38),0,stripWidth,streetHeight);
    const bx=Math.round(wrap(92+time*6-Math.round(cameraLeft*.44),stripWidth+80))-30;
    balloon(g,bx,32+Math.round(Math.sin(time*.8)*4));
    for(let i=0;i<7;i++){
      const x=Math.round(wrap(i*179+time*(17+i)-cameraLeft*.5,stripWidth+20))-10;
      const y=37+i%3*10;
      const rise=Math.floor(time*5+i)%3===0?2:0;
      rect(g,x-3,y-rise,2,1,'#8caacb');rect(g,x-1,y,3,1,'#8caacb');
      rect(g,x+2,y-rise,2,1,'#8caacb');
    }
    g.drawImage(skylineFront.canvas,-Math.round(cameraLeft*.68),0,stripWidth,streetHeight);
    g.drawImage(buildings.canvas,-cameraLeft,0,stripWidth,streetHeight);
    storefrontLights(g,stores,cameraLeft,time);
    for(let i=0;i<24;i++){
      const x=(i*47+78)%stripWidth-cameraLeft;
      if(x < -5 || x > streetWidth+5) continue;
      const y=22+(i*43%120)+Math.round(Math.sin(time*.65+i)*3);
      const pulse=(Math.sin(time*1.5+i*2.7)+1)/2;
      if(pulse>.66) sparkle(g,x,y,3+(i%2),i%2?'#fff5d4':'#fcf4ff');
      else rect(g,x,y,1,1,i%2?'#fbc9f4':'#e3d8ff');
    }
    near.clearRect(0,0,streetWidth,streetHeight);
    drawTraffic(near,silhouettes,cameraLeft,time);
  };
}
