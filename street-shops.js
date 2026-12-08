// Native-resolution artwork for three continuous screens. Shapes are filled on
// the integer grid, with depth carried by adjacent color planes and cast shadows.
export const streetWidth = 384;
export const streetHeight = 216;
const stripWidth = streetWidth * 3;
const milk = '#fff5f7', vanilla = '#f9dded', mint = '#ade5d0';
const rose = '#eeaad0', lilac = '#cdb3ec', jade = '#81bba9';

function surface(width,height) {
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  const context=canvas.getContext('2d');
  context.imageSmoothingEnabled=false;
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
function blossom(g,x,y,color,size=1) {
  oval(g,x-2*size,y,2*size,2*size,color);
  oval(g,x+2*size,y,2*size,2*size,color);
  oval(g,x,y-2*size,2*size,2*size,color);
  oval(g,x,y+2*size,2*size,2*size,color);
  rect(g,x-size,y-size,2*size,2*size,'#ffdf9e');
}
function cream(g,x,base){
  polygon(g,[[x-6,base-1],[x-5,base-5],[x-3,base-6],[x-2,base-8],
    [x,base-8],[x+1,base-11],[x+2,base-11],[x+3,base-8],
    [x+5,base-7],[x+4,base-5],[x+6,base-4],[x+6,base-1],[x+3,base],[x-4,base]],'#eacde5');
  rect(g,x-4,base-4,8,2,'#fef0f8');
  rect(g,x-2,base-7,6,2,'#fff8fc');
  rect(g,x+1,base-9,2,2,'#fef0f8');
}
function plant(g,x,y,flowerColor){
  oval(g,x,y,9,2,'#a2c6b7');
  polygon(g,[[x-7,y-10],[x+7,y-10],[x+5,y],[x-5,y]],'#be91b8');
  rect(g,x-8,y-11,16,3,'#e2add0');
  rect(g,x-3,y-8,2,7,'#d4a1c8');
  for(const [dx,dy,flip] of [[-5,-16,-1],[4,-17,1],[-1,-20,-1]]){
    polygon(g,[[x,y-10],[x+dx,y+dy],[x+dx+flip*4,y+dy-2],[x+dx+flip*4,y+dy+3]],jade);
  }
  blossom(g,x+1,y-22,flowerColor);
}
function candy(g,x,y,r,shell,stripe){
  oval(g,x,y,r,r,shell);
  g.save();
  g.beginPath();
  for(let row=-r;row<=r;row++){
    const w=Math.round(r*Math.sqrt(1-(row/r)**2));
    g.rect(x-w,y+row,2*w+1,1);
  }
  g.clip();
  for(let band=-2;band<=2;band++){
    const yy=y+band*7;
    polygon(g,[[x-r,yy+4],[x+r,yy-3],[x+r,yy],[x-r,yy+7]],stripe);
  }
  g.restore();
  rect(g,x-Math.round(r*.48),y-Math.round(r*.57),3,1,'#fff4dd');
}
function tree(g,x,y,color,shaded,highlight){
  oval(g,x,y,13,3,'#99c4b5');
  rect(g,x-2,y-32,5,32,'#b88cae');
  rect(g,x-1,y-30,2,29,'#f9dbed');
  for(let i=0;i<5;i++)rect(g,x-1,y-28+i*6,3,2,'#e0a7c9');
  oval(g,x+7,y-16,7,4,shaded);
  candy(g,x,y-41,15,color,highlight);
}
function lamp(g,x,y){
  oval(g,x+3,y-1,7,2,'#a6bcb8');
  rect(g,x,y-43,5,42,'#f4deea');
  for(let j=0;j<8;j++){
    rect(g,x,y-42+j*5,5,2,'#dc9fca');
    rect(g,x+2,y-43+j*5,3,1,'#dc9fca');
  }
  rect(g,x,y-47,12,5,'#fdefef');
  rect(g,x+10,y-45,3,3,'#d9b7d9');
  polygon(g,[[x+7,y-43],[x+17,y-43],[x+19,y-39],[x+5,y-39]],'#b08abb');
  rect(g,x+8,y-39,8,4,'#ffdeeb');
  rect(g,x-2,y-3,9,3,'#cd9fc2');
}
function bench(g,x,y,shell,shade){
  oval(g,x,y,16,3,'#aa9dc3');
  oval(g,x,y-4,15,5,shade);
  rect(g,x-13,y-9,27,5,vanilla);
  for(let i=-11;i<=11;i+=4)rect(g,x+i,y-5,2,1,'#e2b1d4');
  oval(g,x,y-10,15,6,shell);
  rect(g,x-7,y-13,10,1,'#fff1fa');
}
function creamFence(g,x,y,length){
  rect(g,x,y-2,length,3,'#c49bbd');
  rect(g,x,y-4,length,3,'#fff0f8');
  for(let offset=6;offset<length-3;offset+=11)cream(g,x+offset,y-3);
}
function garden(g,x,y,w) {
  rect(g,x-2,y-1,w+4,3,'#d7b7db');
  rect(g,x,y-6,w,7,'#cbb2d7');
  rect(g,x,y-7,w,2,'#efd8ec');
  for(let i=3;i<w-2;i+=6){
    const dx=x+i;
    const stem=3+(i*5%7);
    rect(g,dx,y-7-stem,1,stem,'#8bc5ad');
    rect(g,dx-2,y-9,2,1,'#a4dbc2');
    rect(g,dx+1,y-11,2,1,'#a4dbc2');
    blossom(g,dx,y-8-stem,[milk,'#f6c5e1','#ffe2b7'][(i/6-.5)%3]);
  }
}
function candyWalk(g) {
  rect(g,0,139,stripWidth,52,'#b392c4');
  rect(g,0,139,stripWidth,6,'#b5daca');
  for(let row=0;row<4;row++){
    const y=145+row*11;
    for(let col=0;col<Math.ceil(stripWidth/22);col++){
      const x=col*22;
      const dark=(row+col)%2===1;
      rect(g,x,y,21,10,dark?'#c19ed4':'#f7d3e5');
      rect(g,x+1,y,19,1,dark?'#d8b9e7':'#ffedf5');
      rect(g,x+1,y+8,19,1,dark?'#ae8bc8':'#dfb6d5');
      if(dark){
        rect(g,x+4,y+3,13,4,'#ae8fc5');
        rect(g,x+5,y+4,12,3,'#cbaade');
        rect(g,x+6,y+5,10,1,'#dfc4eb');
      }else if(col%3!==0){
        rect(g,x+7,y+5,2,1,'#e6b6d5');
        rect(g,x+15,y+3,1,1,'#efd0e5');
      }
    }
  }
  rect(g,0,189,stripWidth,2,'#e9d8ed');
  rect(g,0,191,stripWidth,25,'#a58cb9');
  rect(g,0,192,stripWidth,2,'#b7a0c9');
  rect(g,0,213,stripWidth,3,'#997eaf');
  for(let x=0;x<stripWidth;x+=18){
    rect(g,x,189,17,1,x%36?'#e6c5df':'#fdf0f6');
    if(x%54===0)rect(g,x+7,202,17,1,'#e9d8e9');
    rect(g,x+4,196+(x*17%16),2,1,'#bda6ce');
  }
  for(const x of [379,761])for(let i=0;i<6;i++){
    rect(g,x+i*6,194,4,21,'#d8c3e2');
  }
  g.save();
  g.translate(0,-12);
  const trees=[
    [35,'#96cebc','#7db8ac','#dcf1df'],[115,'#dcafd9','#b48fbf','#f7deef'],
    [237,'#f0add0','#ce8fba','#fbe0ec'],[350,'#bba7de','#a088cc','#e7dafa'],
    [433,'#9fd8c7','#81b4a7','#dcf4df'],[523,'#e7acd0','#c490b8','#f9ddeb'],
    [636,'#c5a8e3','#a88ecb','#efe0f8'],[738,'#aedccb','#89baab','#e3f3e5'],
    [816,'#e3afd9','#c19acb','#f8e0ef'],[930,'#9ad5bb','#81b39e','#d6f0e1'],
    [1041,'#e8add1','#cd8eb8','#f6dbe6'],[1128,'#bda9e2','#a28ac8','#ede0f8']
  ];
  for(const [x,color,darker,stripe] of trees)tree(g,x,159,color,darker,stripe);
  for(const x of [20,229,356,438,603,739,824,1064,1123])lamp(g,x,158);
  for(const [x,shell,shade] of [[29,'#eda8bd','#cd87a7'],[329,'#abd9bf','#82b0a5'],
    [406,'#f1bcd9','#cf9cbe'],[562,'#cdb1dc','#ae91c2'],[720,'#eda8bd','#cc86a4'],
    [796,'#abd9bf','#84bba8'],[1088,'#e8aec6','#cc8da9']])bench(g,x,160,shell,shade);
  for(const [x,length] of [[61,49],[166,45],[248,49],[315,37],[454,52],[578,43],
    [681,41],[851,53],[987,48],[1107,35]])creamFence(g,x,160,length);
  for(const [x,color] of [[17,rose],[355,milk],[602,'#e2abe5'],[728,'#ffe3ba'],[1074,rose],[1126,lilac]]){
    plant(g,x,164,color);
  }
  for(const [x,y,w] of [[100,157,34],[180,157,20],[262,156,23],[496,157,17],[697,155,19],[875,157,26],[989,157,24]]){
    garden(g,x,y,w);
  }
  g.restore();
  for(let i=0;i<29;i++){
    const x=8+i*41,y=139+(i*7%5);
    const color=['#eda9cb','#b3daca','#e5bbdf','#c9b1df'][i%4];
    oval(g,x,y,3,2,color);
    rect(g,x-1,y-1,2,1,'#fbe4b9');
  }
}
function candyHills(g,layer){
  if(layer===0){
    for(let i=0;i<10;i++){
      const x=25+i*126, peak=65+(i*11%20), half=53+i%3*5;
      polygon(g,[[x-half-9,142],[x-half+16,110],[x-19,peak+15],[x-9,peak+4],
        [x+7,peak],[x+21,peak+12],[x+42,110],[x+half+16,143]],i%2?'#e9c4d0':'#dcd0f2');
      polygon(g,[[x-30,peak+35],[x-19,peak+15],[x-9,peak+4],[x+7,peak],[x+21,peak+12],
        [x+36,peak+34],[x+20,peak+32],[x+10,peak+39],[x-4,peak+32],[x-18,peak+38]],'#fef1fa');
      rect(g,x-24,peak+48,45,3,'#eee2f8');
      rect(g,x-30,peak+58,60,3,'#f3dde9');
    }
    return;
  }
  for(let i=0;i<13;i++){
    const x=i*95+14, y=133+i%3*6;
    oval(g,x,y,60,14,i%2?'#a9d7c7':'#bae2d3');
    oval(g,x+22,y+6,55,11,'#b4dbc8');
  }

}
function cloud(g,x,y) {
  const points = [[0,16],[0,11],[5,11],[5,7],[13,7],[13,3],[20,3],[20,0],[33,0],[33,4],[40,4],
    [40,8],[49,8],[49,12],[55,12],[55,16],[51,19],[6,19]];
  polygon(g,points.map(([dx,dy])=>[x+dx,y+dy]),'#fcf4fc');
  polygon(g,[[x+4,y+15],[x+18,y+15],[x+18,y+12],[x+29,y+12],[x+29,y+9],
    [x+36,y+9],[x+36,y+13],[x+46,y+13],[x+46,y+16],[x+54,y+16],[x+50,y+19],[x+6,y+19]],'#e7d9f2');
}
function sky(g) {
  rect(g,0,0,stripWidth,153,'#d7c9f1');
  rect(g,0,0,stripWidth,26,'#cbb8e7');
  rect(g,0,87,stripWidth,66,'#ead6f1');
  rect(g,0,115,stripWidth,38,'#f4dde9');
  oval(g,303,41,15,15,'#feedf6');
  for(let i=0;i<8;i++){
    const x=17+i*149,y=10+(i*31%46);
    star(g,x,y,'#e4effc');
    rect(g,x+14,y+4,2,1,'#e8f2fd');
  }
}
function driftClouds(g,cameraLeft,time){
  const period=1280;
  const parallax=cameraLeft*.22;
  for(let i=0;i<16;i++){
    const x=Math.round(wrap(i*80+time*6-parallax,period))-64;
    if(x>-56&&x<streetWidth)cloud(g,x,10+(i*27%48));
  }
}
function balloon(g,x,y) {
  oval(g,x,y,12,13,'#e1a9db');
  oval(g,x,y-1,8,12,'#eec4ec');
  oval(g,x,y-1,4,12,'#fbdae4');
  rect(g,x-6,y-10,4,2,'#fff4f9');
  star(g,x+1,y-1,vanilla);
  rect(g,x-6,y+11,12,3,'#d6a4cf');
  rect(g,x-4,y+14,1,5,'#b49abd');rect(g,x+3,y+14,1,5,'#b49abd');
  rect(g,x-4,y+19,8,4,'#d8a2b2');rect(g,x-4,y+18,8,1,'#f0c9b6');
}
function trafficSilhouette(isBus,ink){
  const g=surface(125,48);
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

function wrap(value,period) {
  return ((value%period)+period)%period;
}
export function createStreetArt(canvas,foreground) {
  canvas.width=streetWidth;
  canvas.height=streetHeight;
  foreground.width=streetWidth;
  foreground.height=streetHeight;
  const near=foreground.getContext('2d');
  const g=canvas.getContext('2d',{ alpha:false });
  g.imageSmoothingEnabled=false;
  const background=surface(stripWidth,streetHeight);
  const distant=surface(stripWidth,streetHeight);
  const hills=surface(stripWidth,streetHeight);
  const promenade=surface(stripWidth,streetHeight);
  sky(background);
  candyHills(distant,0);
  candyHills(hills,1);
  candyWalk(promenade);
  const silhouettes=[
    trafficSilhouette(false,'#695384'),
    trafficSilhouette(true,'#98759c'),
    trafficSilhouette(false,'#495d72')
  ];
  return (cameraLeft,time)=>{
    g.drawImage(background.canvas,-Math.round(cameraLeft*.23),0);
    driftClouds(g,cameraLeft,time);
    g.drawImage(distant.canvas,-Math.round(cameraLeft*.38),0);
    const bx=Math.round(wrap(92+time*6-Math.round(cameraLeft*.44),stripWidth+80))-30;
    balloon(g,bx,32+Math.round(Math.sin(time*.8)*4));
    for(let i=0;i<7;i++){
      const x=Math.round(wrap(i*179+time*(17+i)-cameraLeft*.5,stripWidth+20))-10;
      const y=37+i%3*10;
      const rise=Math.floor(time*5+i)%3===0?2:0;
      rect(g,x-3,y-rise,2,1,'#8caacb');rect(g,x-1,y,3,1,'#8caacb');
      rect(g,x+2,y-rise,2,1,'#8caacb');
    }
    g.drawImage(hills.canvas,-Math.round(cameraLeft*.68),0);
    g.drawImage(promenade.canvas,-cameraLeft,0);
    near.clearRect(0,0,streetWidth,streetHeight);
    drawTraffic(near,silhouettes,cameraLeft,time);
  };
}
