// Native-resolution artwork for three continuous screens. Shapes are filled on
// the integer grid, with depth carried by adjacent color planes and cast shadows.
export const streetWidth = 384;
export const streetHeight = 216;
const detailScale = 3;
const stripWidth = streetWidth * 3;
const milk = '#fff7fc', vanilla = '#fff2df', mint = '#ade8d7';
const peach = '#f6c2bb', rose = '#f36ab8', mauve = '#ad69be';
const lilac = '#cb9af6', lightLilac = '#ead6f4', violet = '#8870ce';
const blue = '#79d5f0', glassBlue = '#6388cc', jade = '#54beab';
const plum = '#9a718e';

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
const letters = {
  A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30], C:[14,17,16,16,16,17,14],
  D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16],
  G:[14,17,16,23,17,17,15], H:[17,17,17,31,17,17,17], I:[14,4,4,4,4,4,14],
  J:[7,2,2,2,18,18,12], K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17], N:[17,25,21,19,17,17,17], O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16], Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4], U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,27,17], X:[17,17,10,4,10,17,17],
  Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31],
  a:[0,0,14,1,15,17,15], i:[4,0,12,4,4,4,14], o:[0,0,14,17,17,17,14],
  p:[0,0,30,17,30,16,16], t:[8,8,30,8,8,9,6], ' ':[0,0,0,0,0,0,0],
  '1':[4,12,4,4,4,4,14], '2':[14,17,1,2,4,8,31], '3':[30,1,1,14,1,1,30]
};
function text(g,copy,x,y,color,size=1,slant=0) {
  [...copy].forEach((letter,index)=>{
    letters[letter]?.forEach((bits,row)=>{
      for(let col=0;col<5;col++) if(bits & (16>>col)){
        rect(g,x+(index*6+col)*size+Math.round((6-row)*slant),y+row*size,size,size,color);
      }
    });
  });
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
function glitter(g,x,y,w,h,colors,spacing=4) {
  for(let j=0;j<h;j+=spacing)for(let i=0;i<w;i+=spacing){
    const seed=((i+13)*71 ^ (j+3)*23 ^ (x+9)*43)>>>0;
    if(seed%7<3)rect(g,x+i+(seed%3)*.5,y+j,.5,seed%5===0?1:.5,colors[seed%colors.length]);
  }
}
function filigree(g,x,y,w,color) {
  for(let i=3;i<w-2;i+=8){
    rect(g,x+i,y,3,.5,color);
    rect(g,x+i-1,y+1,1,.5,color);
    rect(g,x+i+3,y+1,1,.5,color);
    rect(g,x+i+1,y+2,.5,.5,color);
  }
}
function sparkle(g,x,y,r,color) {
  polygon(g,[[x,y-r],[x+2,y-2],[x+r,y],[x+2,y+2],[x,y+r],[x-2,y+2],[x-r,y],[x-2,y-2]],color);
}
function bow(g,x,y,main,shade,scale=1) {
  for(const side of [-1,1]){
    const point=(dx,dy)=>[x+side*dx*scale,y+dy*scale];
    polygon(g,[point(1,0),point(12,-7),point(18,-6),point(21,0),point(18,6),point(11,6),point(1,2)],main);
    polygon(g,[point(2,3),point(13,5),point(16,13),point(9,11),point(6,15),point(5,7)],shade);
    rect(g,x+(side===-1?-16:12)*scale,y-3*scale,3*scale,2*scale,milk);
    rect(g,x+(side===-1?-10:8)*scale,y+2*scale,2*scale,2*scale,milk);
  }
  rect(g,x-3*scale,y-3*scale,6*scale,7*scale,vanilla);
}
function plant(g,x,y,flowerColor) {
  rect(g,x-8,y-2,19,2,'#caa9d0');
  polygon(g,[[x-7,y-11],[x+7,y-11],[x+5,y],[x-5,y]],'#cc96a6');
  rect(g,x-8,y-12,16,3,'#e8b2b6');
  rect(g,x-4,y-9,3,7,'#edb7b7');
  for(const [dx,dy,flip] of [[-6,-18,-1],[4,-19,1],[-2,-23,-1]]){
    polygon(g,[[x,y-11],[x+dx,y+dy],[x+dx+flip*5,y+dy-2],[x+dx+flip*4,y+dy+4]],jade);
    rect(g,x+dx-1,y+dy,4,2,mint);
  }
  blossom(g,x+2,y-24,flowerColor);
}
function trim(g,x,y,w,color) {
  rect(g,x,y,w,2,color);
  for(let i=2;i<w-1;i+=6)rect(g,x+i,y+2,2,1,color);
}
function awning(g,x,y,w,colors) {
  for(let i=0;i<w;i+=8){
    const c=colors[(i/8)%colors.length];
    const end=Math.min(i+8,w);
    polygon(g,[[x+i,y],[x+end,y],[x+end+4,y+8],[x+i+4,y+8]],c);
    rect(g,x+i+4,y+8,end-i,3,c);
    rect(g,x+i+5,y+11,Math.max(0,end-i-2),2,c);
  }
  rect(g,x+3,y, w-2,1,milk);
}
function glazing(g,x,y,w,h,base=blue) {
  rect(g,x,y,w,h,base);
  rect(g,x,y,w,4,glassBlue);
  polygon(g,[[x+1,y+h-8],[x+w-9,y+3],[x+w-1,y+3],[x+1,y+h-2]],'#c8e9f0');
  polygon(g,[[x+7,y+h],[x+w-1,y+8],[x+w-1,y+12],[x+14,y+h]],'#b6e0ee');
}
function facade(g,x,y,w,h,front,side,roof) {
  const floor=y+h;
  polygon(g,[[x+w,y],[x+w+12,y+8],[x+w+12,floor-1],[x+w,floor]],side);
  rect(g,x,y,w,h,front);
  rect(g,x-4,y,w+8,4,roof);
  rect(g,x-5,y,w+10,1,milk);
  rect(g,x,y+4,w,3,side);
  rect(g,x-2,floor-3,w+6,3,side);
  rect(g,x-5,floor,w+22,3,'#e2c4e3');
}
const cafeCyan='#91cddd', cafePink='#e5a6cd', cafeWood='#bf9ca9';
const cafeGold='#dcc2b3', cafeIvory='#f6e5db';

function cafeEye(g,x,y) {
  oval(g,x,y,5,5,'#d2e3e6');
  oval(g,x,y-1,4,4,milk);
  oval(g,x+1,y,2,3,'#8bbeb3');
  rect(g,x+1,y-1,2,3,'#7769aa');
  rect(g,x,y-2,1,2,'#fffafb');
}

function cafeLace(g,x,y,w) {
  rect(g,x,y,w,2,'#badfed');
  for(let i=1;i<w-2;i+=4){
    rect(g,x+i,y+1,3,2,milk);
    rect(g,x+i+1,y+3,2,1,cafeIvory);
  }
}

function cafeWindow(g,x,y) {
  rect(g,x-2,y-1,55,36,cafeWood);
  rect(g,x,y,51,34,'#acd6ec');
  for(let i=1;i<51;i+=6)rect(g,x+i,y+1,2,32,i%12===1?'#d4c7e5':'#c7e5f0');
  for(let row=4;row<34;row+=5){
    rect(g,x,y+row,51,1,'#e1e0f2');
    for(let i=1;i<51;i+=6)rect(g,x+i,y+row,2,1,milk);
  }
  rect(g,x-3,y+33,57,2,cafeGold);
}

function cafeChair(g,x,y) {
  oval(g,x,y-14,6,8,cafeGold);
  oval(g,x,y-14,4,6,cafePink);
  rect(g,x-2,y-17,1,3,'#f8d4e5');
  rect(g,x-4,y-7,2,8,cafeWood);
  rect(g,x+4,y-7,2,8,cafeWood);
  oval(g,x+1,y-5,6,2,'#edb8d8');
}

function cafeTable(g,x,y) {
  rect(g,x-2,y-9,5,12,cafeGold);
  oval(g,x,y+3,5,2,cafeWood);
  polygon(g,[[x-15,y-15],[x+15,y-15],[x+13,y-4],[x+7,y+1],[x-6,y],[x-13,y-5]],cafePink);
  for(let i=-11;i<13;i+=5)rect(g,x+i,y-11,1,8,'#f3c4dc');
  oval(g,x,y-15,15,4,'#f4c4df');
  for(let i=-9;i<=9;i+=3)rect(g,x+i,y-2+Math.round(Math.abs(i)*-.24),2,1,milk);
  oval(g,x+2,y-18,6,2,cafeIvory);
  oval(g,x+2,y-20,4,3,'#b68986');
  rect(g,x,y-22,3,1,'#e4bdac');
  rect(g,x-9,y-21,4,4,milk);rect(g,x-10,y-20,1,2,cafeGold);
}

function cafeFence(g,x,y) {
  for(let i=0;i<2;i++){
    const start=x+i*23;
    for(let dx=0;dx<=20;dx+=4){
      const crown=Math.round(5*Math.sin(Math.PI*dx/20));
      rect(g,start+dx,y-8-crown,1,8+crown,cafeGold);
      rect(g,start+dx,y-9-crown,3,1,cafeGold);
      if(dx%8===0)rect(g,start+dx,y-4,2,2,'#91c9b3');
    }
    rect(g,start,y-5,21,1,cafeGold);
    rect(g,start,y-1,21,1,cafeCyan);
    rect(g,start,y-11,2,12,cafeWood);
    blossom(g,start+6,y-6,i?cafePink:cafeCyan);
    blossom(g,start+15,y-5,i?cafeCyan:cafePink);
  }
}

function cafe(g,x) {
  const width=176;
  facade(g,x,43,width,95,'#e8cfc2','#c7a8ad',cafeCyan);
  for(let y=56;y<118;y+=5)for(let i=(y%2)*3;i<width-4;i+=7){
    rect(g,x+i,y,3,1,(i+y)%3?'#eddbd1':'#dcbeb8');
  }
  rect(g,x,119,width,19,'#aed8e6');
  rect(g,x,120,width,2,'#ddedf3');
  rect(g,x,135,width,2,cafeCyan);
  const center=x+88;
  for(const left of [x+8,x+117]){
    cafeWindow(g,left,82);
    rect(g,left-3,66,57,2,cafeGold);
    awning(g,left-4,69,56,[cafeCyan,cafePink]);
    cafeLace(g,left-1,81,55);
  }
  rect(g,center-17,77,34,62,'#93c7cb');
  rect(g,center-14,77,28,61,cafeWood);
  for(const left of [center-12,center+2]){
    glazing(g,left,80,10,39,'#a9d9ed');
    rect(g,left,120,10,15,'#deafba');
    for(let i=1;i<10;i+=3)rect(g,left+i,121,1,13,'#f1d1c9');
  }
  rect(g,center-4,102,3,3,cafeGold);rect(g,center+2,102,3,3,cafeGold);
  oval(g,center,141,19,4,'#ceb4d7');
  oval(g,center,140,18,3,cafePink);
  for(let i=-12;i<=12;i+=4)rect(g,center+i,139+(i%3+3)%3,2,1,lightLilac);

  rect(g,x-1,42,width+2,14,cafeCyan);
  rect(g,x-1,42,width+2,2,'#ccecf4');
  rect(g,x+2,55,width-4,2,'#75b8cc');
  for(const px of [x+20,x+58,x+118,x+156]){
    polygon(g,[[px-15,46],[px-7,49],[px+3,50],[px+14,46],[px+14,50],[px+4,55],[px-6,54],[px-15,50]],cafePink);
    rect(g,px-7,51,12,1,'#f7d4e7');
    cafeEye(g,px,46);
  }

  // Oval centerpiece, layered lace, and three tiny eyes in its ribbon.
  oval(g,center,68,23,14,'#d6b7e7');
  oval(g,center,65,24,12,'#b7dceb');
  oval(g,center,68,21,9,'#c5a4e6');
  rect(g,center-10,63,18,1,'#e9d8f7');
  cafeLace(g,center-18,77,36);
  for(const px of [x+6,center,x+170]){
    bow(g,px,48,cafePink,'#ca92bd');
    cafeEye(g,px,47);
    if(px===center){ cafeEye(g,px-9,44); cafeEye(g,px+9,44); }
  }

  cafeChair(g,x+18,150);cafeChair(g,x+57,150);
  cafeChair(g,x+117,150);cafeChair(g,x+154,150);
  cafeTable(g,x+38,149);cafeTable(g,x+135,149);
  plant(g,x-3,152,cafePink);plant(g,x+175,151,cafeCyan);
  polygon(g,[[x+153,124],[x+166,124],[x+170,148],[x+150,148]],cafeWood);
  polygon(g,[[x+154,126],[x+165,126],[x+168,146],[x+152,146]],cafeIvory);
  blossom(g,x+159,130,cafePink);
  for(let row=134;row<146;row+=3)rect(g,x+154,row,11,1,cafeCyan);
  cafeFence(g,x,157);cafeFence(g,x+132,157);
}
function graffiti(g,x) {
  facade(g,x,112,109,40,'#f5bfea','#ac77cc','#fff0fb');
  for(let j=0;j<4;j++) for(let i=0;i<8;i++){
    const a=x+(i*14+j%2*7)%106;
    rect(g,a,122+j*8,Math.min(10,x+109-a),1,i%3?'#e7a7dc':'#ffecf7');
  }
  polygon(g,[[x+4,137],[x+18,124],[x+89,119],[x+103,129],[x+91,144],[x+22,148]],'#f9dcea');
  text(g,'Piitopia',x+7,121,'#db359b',2,.58);
  polygon(g,[[x+10,140],[x+84,138],[x+88,139],[x+16,143]],'#de85b6');
  star(g,x+12,132,milk);star(g,x+96,123,'#fff0cd');
  for(let i=0;i<4;i++)rect(g,x+86+i*3,136-i*2,2,2,'#eb9ac6');
}
function gacha(g,x,y,color,cap,index) {
  rect(g,x-4,y+40,33,3,'#c6add7');
  polygon(g,[[x,y+19],[x+27,y+19],[x+27,y+39],[x+24,y+42],[x,y+42]],color);
  rect(g,x+23,y+23,4,16,cap);
  rect(g,x+2,y+24,20,1,milk);
  rect(g,x+6,y+34,12,4,cap);rect(g,x+7,y+34,10,2,'#a084af');
  oval(g,x+12,y+29,3,2,vanilla);rect(g,x+12,y+27,1,3,'#d9acc1');
  oval(g,x+13,y+11,13,11,'#a5d5e7');
  rect(g,x+4,y+3,18,3,'#d0eff3');
  for(let i=0;i<7;i++){
    const a=x+5+(i*7%18), b=y+9+(i*11%11);
    oval(g,a,b,3,3,[lilac,peach,'#ffe4a6',mint,rose][(i+index)%5]);
    rect(g,a-1,b-2,2,1,milk);
  }
  rect(g,x+4,y+5,2,5,milk);
  rect(g,x+1,y+18,25,4,cap);rect(g,x+3,y+18,21,1,milk);
  filigree(g,x+1,y+38,24,milk);
  sparkle(g,x+4,y+25,2,milk);sparkle(g,x+21,y+26,2,vanilla);
  rect(g,x+5,y-1,18,3,color);rect(g,x+7,y-2,14,1,milk);
}
function arcade(g,x) {
  facade(g,x,81,144,71,lilac,'#8c58cb','#ab78eb');
  rect(g,x+11,64,120,17,'#ab78eb');
  rect(g,x+15,62,112,3,'#f2e1fa');
  rect(g,x+18,69,106,8,'#694eae');
  filigree(g,x+16,65,111,'#f8c8fb');
  text(g,'CAPSULE CLUB',x+36,69,milk);
  for(const side of [0,1]){
    const crest=x+17+side*110;
    oval(g,crest,60,7,4,'#ab6ddb');
    oval(g,crest,59,5,3,'#ffa5e0');
    sparkle(g,crest,59,3,'#fff1b0');
  }
  glitter(g,x,81,144,15,['#ffdaf8','#8863cb']);
  filigree(g,x+4,86,138,'#ffd3f3');
  star(g,x+24,73,vanilla);star(g,x+117,73,vanilla);
  for(let i=0;i<4;i++){
    const window=x+7+i*34;
    glazing(g,window,98,28,49);
    rect(g,window+13,101,1,43,'#e2d1f1');
  }
  awning(g,x-4,89,145,['#b38afe',milk,'#f999d9',milk]);
  gacha(g,x+12,113,rose,'#cf8bbf',0);
  gacha(g,x+58,113,mint,'#75bbae',1);
  gacha(g,x+104,113,lilac,'#a786d1',2);
  blossom(g,x+16,83,milk);blossom(g,x+129,83,'#ffe6ab');
}
function booth(g,x) {
  facade(g,x,83,101,70,'#f6b9e5','#ab6bca','#d98ee7');
  for(let j=0;j<5;j++)for(let i=0;i<7;i++){
    sparkle(g,x+7+i*14+j%2*4,91+j*12,2,'#f7dff0');
  }
  rect(g,x+5,77,91,15,'#a46dcd');rect(g,x+9,77,83,2,'#fff0f8');
  filigree(g,x+8,89,85,'#f9d2fb');
  text(g,'ENDLESS',x+30,81,milk);
  for(const side of [0,1]){
    const crest=x+21+side*59;
    blossom(g,crest,74,'#c886ed');
    blossom(g,crest+6,72,'#f38fcf');
  }
  sparkle(g,x+16,86,3,'#ffe7ae');sparkle(g,x+84,85,3,mint);
  glazing(g,x+9,101,33,43,'#a5d4ed');
  polygon(g,[[x+9,133],[x+19,120],[x+26,128],[x+34,119],[x+42,127],[x+42,144],[x+9,144]],'#acd9bc');
  polygon(g,[[x+9,138],[x+22,128],[x+30,134],[x+42,129],[x+42,144],[x+9,144]],'#91c9b0');
  for(const [dx,dy,col] of [[19,112,rose],[29,133,'#b499dd'],[36,120,'#ffe0a6']]){
    rect(g,x+dx,dy,1,8,'#77adac');blossom(g,x+dx,dy,col);
  }
  rect(g,x+49,100,36,52,'#7754ad');
  rect(g,x+50,143,35,8,'#d4b6db');
  for(let i=0;i<9;i++){
    const px=x+49+i*4;
    ['#f5d6ed','#c9d9f4','#b5e3dd','#eab7dd'].forEach((c,j)=>rect(g,px,101+j*10,4,10+(j===3?1+i%3:0),c));
    rect(g,px,102,1,28,i%2?'#f8e9f9':'#dbe9f7');
  }
  for(let i=0;i<12;i++)rect(g,x+9+i*7,93+Math.round(Math.sin((i%4)/3*Math.PI)*3),2,2,'#dd9cca');
  for(const i of [10,94]){
    blossom(g,x+i,94,'#e7a9d3');
    sparkle(g,x+i+2,91,2,milk);
  }
  bow(g,x+53,94,rose,'#d5acd9',1);
  rect(g,x+9,148,30,1,'#bd91c5');
  plant(g,x+102,156,'#d5aee6');
}
function dress(g,x,y,color,shade) {
  rect(g,x-2,y-5,4,6,'#ffe0cb');
  rect(g,x-4,y+1,8,5,color);
  polygon(g,[[x-4,y+5],[x+4,y+5],[x+8,y+14],[x+6,y+16],[x-7,y+16],[x-8,y+14]],color);
  rect(g,x-4,y+7,8,2,shade);
  rect(g,x-5,y+14,10,1,milk);
  rect(g,x,y+16,1,6,'#967fa9');
  rect(g,x-4,y+21,9,1,'#967fa9');
}
function boutique(g,x) {
  facade(g,x,69,217,84,'#f5aedc','#a569bc','#e07cbf');
  polygon(g,[[x+54,70],[x+63,61],[x+151,61],[x+162,70]],'#efd3ee');
  bow(g,x+109,52,'#d5b2ed','#b18cca',2);
  oval(g,x+109,52,6,4,milk);oval(g,x+110,52,2,3,'#a38ac9');
  rect(g,x+15,77,187,17,'#9c65b4');
  text(g,'RIBBON PARLOUR',x+26,79,milk,2);
  trim(g,x+4,95,210,'#f9d4ed');
  filigree(g,x+19,74,183,'#fcddf7');
  filigree(g,x+18,93,185,'#ffc6e8');
  glitter(g,x+1,70,213,8,['#fff4fa','#ffcaea']);
  for(const offset of [20,197]){
    sparkle(g,x+offset,67,4,'#ffe9a9');
    star(g,x+offset+4,63,'#fff6cc');
  }
  for(const offset of [10,134]){
    const px=x+offset;
    rect(g,px,112,72,36,'#fce3ef');
    glazing(g,px+2,114,68,32,'#c0deef');
    rect(g,px+34,114,2,31,'#f4d5e9');
    dress(g,px+18,123,'#bea5e8','#a788cd');
    dress(g,px+54,123,offset===10?rose:mint,offset===10?'#d38bb9':'#81bdb8');
    sparkle(g,px+33,122,3,milk);
    rect(g,px-2,147,76,2,'#cd93bc');
  }
  glazing(g,x+93,112,31,37,'#a9d3e9');
  rect(g,x+108,114,1,34,'#fcd8e9');
  rect(g,x+92,147,33,4,'#c58fba');
  rect(g,x+105,135,2,2,vanilla);rect(g,x+111,135,2,2,vanilla);
  awning(g,x-3,99,219,['#f483c7',milk]);
  for (const side of [0,1]){
    const panel=x+6+side*201;
    rect(g,panel,116,7,24,'#dcaad1');
    rect(g,panel+2,118,3,16,'#f9d6eb');
  }
  plant(g,x+3,156,'#ffe4a6');plant(g,x+210,157,milk);
}
function tree(g,x,y,color,shaded,highlight) {
  rect(g,x-15,y-2,33,3,'#d6b9de');
  rect(g,x-2,y-24,5,24,'#bd92ac');
  for(const [dx,dy,r] of [[-9,-30,9],[8,-32,11],[-2,-41,13]]){
    oval(g,x+dx,y+dy,r,r-1,shaded);
    oval(g,x+dx-1,y+dy-2,r-1,r-3,color);
    rect(g,x+dx-4,y+dy-r+3,6,2,highlight);
  }
  blossom(g,x-11,y-30,milk);blossom(g,x+11,y-32,'#f7dba7');
  rect(g,x-9,y-3,18,4,'#c5a7d3');
}
function lamp(g,x,y) {
  rect(g,x-5,y-2,13,3,'#d3b8d8');
  rect(g,x-3,y-5,8,4,violet);
  rect(g,x,y-56,3,53,'#a599ca');
  rect(g,x,y-56,1,50,'#d1c3ec');
  rect(g,x+2,y-57,12,3,'#b8a6d6');
  rect(g,x+12,y-55,3,3,'#b8a6d6');
  polygon(g,[[x+10,y-53],[x+17,y-53],[x+20,y-48],[x+8,y-48]],'#a194c8');
  rect(g,x+10,y-48,8,3,'#fff5cd');
  rect(g,x+12,y-45,4,1,'#f9dbb6');
}
function bench(g,x,y) {
  rect(g,x-2,y-2,28,3,'#d9badb');
  rect(g,x+2,y-12,23,5,'#e2abd3');
  rect(g,x,y-7,28,3,'#c694be');
  rect(g,x+2,y-4,3,4,'#b49dc7');rect(g,x+22,y-4,3,4,'#b49dc7');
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
function frontage(g) {
  rect(g,0,151,stripWidth,40,'#fae3f9');
  rect(g,0,152,stripWidth,4,'#d39edd');
  rect(g,0,190,stripWidth,26,'#8a78bb');
  rect(g,0,188,stripWidth,2,'#ccb4d9');
  rect(g,0,191,stripWidth,1,'#715ba9');
  rect(g,0,213,stripWidth,3,'#7562ab');
  for(let row=0;row<4;row++)for(let i=-1;i<58;i++){
    const x=i*20+row%2*10,y=157+row*8;
    rect(g,x,y,19,7,['#fff0fa','#ffdbf3','#e7c9f6','#f4cbf0'][(i+row+4)%4]);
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
  graffiti(g,247);
  for(const [x,y] of [[27,65],[405,71],[772,75],[1081,71]]){
    rect(g,x,y,14,46,'#aa8bd0');
    rect(g,x+1,y+1,12,43,'#ef96d7');
    rect(g,x+2,y+2,10,40,'#ffceed');
    for(let i=0;i<3;i++){
      sparkle(g,x+7,y+7+i*12,3,['#984dbf','#da4eb3','#976bdf'][i]);
      rect(g,x+4,y+11+i*12,6,.5,'#eb76ca');
    }
    rect(g,x+1,y+45,11,1,'#f9bce8');
  }
  arcade(g,441);booth(g,620);
  boutique(g,832);
  const trees=[[27,mint,jade],[365,'#ead0ef','#cbacd9'],[420,'#c9ebc4','#a1cdb7'],
    [745,mint,jade],[809,'#eaccf0','#c7a7d4'],[1082,'#bee7d2','#92c9bb'],[1135,mint,jade]];
  for(const [x,color,darker] of trees)tree(g,x,159,color,darker,'#eaf5e8');
  for(const x of [20,229,356,438,603,739,824,1064,1123])lamp(g,x,158);
  for(const x of [11,328,410,741,794,1093])bench(g,x,164);
  for(const [x,color] of [[17,rose],[355,milk],[602,'#e2abe5'],[728,'#ffe3ba'],[1074,rose],[1126,lilac]]){
    plant(g,x,164,color);
  }
  for(const [x,y,w] of [[262,156,23],[496,157,17],[697,155,19],[875,157,26],[989,157,24]]){
    garden(g,x,y,w);
  }
}
function skyline(g,layer) {
  const lower=153;
  const hues=layer===0?['#cfd1fa','#dfccfa','#c7cdf6']:['#b2a9ec','#b9aaed','#acbaf0'];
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
  const bands=['#9086ee','#a495f6','#b6a5f9','#c6b5fb','#dac5fd','#ecd1fc','#fae1f9'];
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
  star(g,x+1,y-1,vanilla);
  rect(g,x-6,y+11,12,3,'#d6a4cf');
  rect(g,x-4,y+14,1,5,'#b49abd');rect(g,x+3,y+14,1,5,'#b49abd');
  rect(g,x-4,y+19,8,4,'#d8a2b2');rect(g,x-4,y+18,8,1,'#f0c9b6');
}
function carSprite(color,shadow) {
  const g=surface(63,25);
  rect(g,3,21,57,3,'#a094bd');
  for(const x of [14,47]){
    oval(g,x,19,5,5,'#8b7da7');oval(g,x,19,2,2,'#dbcae8');
  }
  polygon(g,[[2,16],[4,11],[13,10],[23,3],[42,3],[50,10],[58,11],[61,14],[61,19],[54,20],[7,20],[2,18]],color);
  polygon(g,[[17,10],[24,4],[41,4],[47,10]],'#b7def0');
  rect(g,32,4,2,7,shadow);
  rect(g,23,6,5,1,milk);
  rect(g,7,17,45,2,shadow);
  rect(g,54,13,6,2,vanilla);rect(g,3,13,4,2,'#e6a1c0');
  rect(g,11,19,7,2,'#8b7da7');rect(g,44,19,7,2,'#8b7da7');
  return g.canvas;
}
function wrap(value,period) {
  return ((value%period)+period)%period;
}
export function createStreetArt(canvas) {
  canvas.width=streetWidth*detailScale;
  canvas.height=streetHeight*detailScale;
  const g=canvas.getContext('2d',{ alpha:false });
  g.imageSmoothingEnabled=false;
  g.scale(detailScale,detailScale);
  const background=surface(stripWidth,streetHeight,detailScale);
  const distant=surface(stripWidth,streetHeight,detailScale);
  const skylineFront=surface(stripWidth,streetHeight,detailScale);
  const buildings=surface(stripWidth,streetHeight,detailScale);
  sky(background);
  skyline(distant,0);
  skyline(skylineFront,1);
  frontage(buildings);
  // Seat the terrace at the same level as the surrounding sidewalk.
  polygon(buildings,[[43,132],[232,132],[239,156],[239,160],[38,160],[38,154]],'#efd4eb');
  for(let row=0;row<2;row++)for(let col=0;col<16;col++){
    rect(buildings,41+col*12+row*3,145+row*7,11,6,row?'#f9dfef':'#f5d8e7');
  }
  rect(buildings,41,159,195,1,'#e0b8dd');
  cafe(buildings,49);
  const cars=[carSprite('#f4b8d5','#db9ec6'),carSprite('#a9ddd7','#84c0c8'),carSprite('#cbb6ea','#aa99cf')];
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
    for(let i=0;i<24;i++){
      const x=(i*47+78)%stripWidth-cameraLeft;
      if(x < -5 || x > streetWidth+5) continue;
      const y=22+(i*43%120)+Math.round(Math.sin(time*.65+i)*3);
      const pulse=(Math.sin(time*1.5+i*2.7)+1)/2;
      if(pulse>.66) sparkle(g,x,y,3+(i%2),i%2?'#fff5d4':'#fcf4ff');
      else rect(g,x,y,1,1,i%2?'#fbc9f4':'#e3d8ff');
    }
    cars.forEach((car,index)=>{
      const direction=index===1?-1:1;
      const x=Math.round(wrap(time*42*direction+index*430+125,stripWidth+150))-90-cameraLeft;
      const y=index===1?195:186;
      if(direction===1)g.drawImage(car,x,y);
      else{
        g.save();g.translate(x+car.width,y);g.scale(-1,1);g.drawImage(car,0,0);g.restore();
      }
    });
  };
}
