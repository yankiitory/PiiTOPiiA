// Native-resolution artwork for three continuous screens. Shapes are filled on
// the integer grid, with depth carried by adjacent color planes and cast shadows.
export const streetWidth = 384;
export const streetHeight = 216;
const stripWidth = streetWidth * 3;
const milk = '#fff9e9', vanilla = '#ffefbf', mint = '#ade5c5';
const peach = '#f7bd9e', rose = '#f08eb4';
const lilac = '#cdb3ec';
const blue = '#a6dcd5', glassBlue = '#78b9be', jade = '#76b894';
const cocoa = '#ad7057', chocolate = '#925846';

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
function sparkle(g,x,y,r,color) {
  polygon(g,[[x,y-r],[x+2,y-2],[x+r,y],[x+2,y+2],[x,y+r],[x-2,y+2],[x-r,y],[x-2,y-2]],color);
}
function berry(g,x,y){
  polygon(g,[[x-4,y-3],[x-2,y-4],[x+3,y-4],[x+5,y-2],[x+4,y+1],
    [x+1,y+5],[x-1,y+5],[x-4,y+2]],'#e76881');
  rect(g,x-2,y-4,4,2,'#77ba82');
  rect(g,x-2,y,1,1,'#fff0b0');
  rect(g,x+2,y+1,1,1,'#fff0b0');
  rect(g,x,y+3,1,1,'#fbc8a4');
}
function cream(g,x,base){
  polygon(g,[[x-6,base-1],[x-5,base-5],[x-3,base-6],[x-2,base-8],
    [x,base-8],[x+1,base-11],[x+2,base-11],[x+3,base-8],
    [x+5,base-7],[x+4,base-5],[x+6,base-4],[x+6,base-1],[x+3,base],[x-4,base]],'#f5d9aa');
  rect(g,x-4,base-4,8,2,'#fff6dc');
  rect(g,x-2,base-7,6,2,'#fff9e7');
  rect(g,x+1,base-9,2,2,'#fff6dc');
}
function plant(g,x,y,flowerColor){
  oval(g,x,y,9,2,'#b8946e');
  polygon(g,[[x-7,y-10],[x+7,y-10],[x+5,y],[x-5,y]],'#bf8960');
  rect(g,x-8,y-11,16,3,'#ecb07b');
  rect(g,x-3,y-8,2,7,'#dba46e');
  for(const [dx,dy,flip] of [[-5,-16,-1],[4,-17,1],[-1,-20,-1]]){
    polygon(g,[[x,y-10],[x+dx,y+dy],[x+dx+flip*4,y+dy-2],[x+dx+flip*4,y+dy+3]],jade);
  }
  blossom(g,x+1,y-22,flowerColor);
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
  rect(g,x+3,y,w-2,1,milk);
  for(let i=3;i<w-3;i+=5)rect(g,x+i,y+12,3,2,'#fff4d6');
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
function cafe(g,x) {
  const y=76, w=171, floor=153;
  facade(g,x,y,w,77,'#daa172','#a96952','#b87b5b');
  // Chocolate drip cornice and pastel sprinkles.
  for(let i=3;i<w-3;i+=8){
    const drip=3+(i*13%7);
    rect(g,x+i,y+2,7,drip,chocolate);
    rect(g,x+i+1,y+drip+2,5,1,chocolate);
    rect(g,x+i+(i%3),y+3,2,1,i%3===0?mint:vanilla);
  }
  rect(g,x+13,88,145,16,'#8d5144');
  trim(g,x+13,103,145,'#f5cb96');
  text(g,'KISSA',x+56,90,vanilla,2);
  for(const ex of [x+33,x+135]){
    oval(g,ex,96,5,3,'#eac1cd');
    oval(g,ex,96,3,2,milk);
    rect(g,ex,95,2,2,'#82b6ad');
  }
  for(let i=5;i<w;i+=13)cream(g,x+i,87);
  awning(g,x-4,108,174,['#ef9cab',vanilla]);
  for(const offset of [10,109]){
    const px=x+offset;
    rect(g,px-2,121,56,27,'#efc78d');
    glazing(g,px,123,52,23,'#99cfc8');
    rect(g,px,137,52,1,'#edd2c6');
    rect(g,px+25,124,1,20,vanilla);
    for(let i=0;i<4;i++){
      const a=px+6+i*12;
      rect(g,a-2,144,7,1,milk);rect(g,a,141,4,3,peach);
      rect(g,a,140,4,1,vanilla);rect(g,a+1,139,2,1,rose);
    }
    rect(g,px-2,147,56,2,'#bd91a7');
  }
  glazing(g,x+72,122,27,27,'#98c5db');
  rect(g,x+72,144,27,7,cocoa);
  rect(g,x+91,135,3,2,vanilla);
  plant(g,x+3,floor+4,milk); plant(g,x+167,floor+4,rose);
  // Sculpted cup sign, with stepped porcelain and coffee-colored shading.
  oval(g,x+94,73,26,3,'#efbd8f');
  oval(g,x+114,60,11,8,'#ecb299');
  oval(g,x+114,59,7,4,'#bfdff7');
  polygon(g,[[x+70,54],[x+111,54],[x+108,66],[x+101,71],[x+79,71],[x+73,65]],vanilla);
  oval(g,x+90,54,20,4,'#fff8ed');oval(g,x+89,54,16,2,'#b47b60');
  rect(g,x+80,59,3,7,'#fffafa');star(g,x+93,63,'#efb6bc');

}
function graffiti(g,x) {
  facade(g,x,112,109,40,'#ecc699','#c8956d','#ffe1a6');
  for(let i=4;i<109;i+=14)cream(g,x+i,116);
  for(let j=0;j<4;j++) for(let i=0;i<8;i++){
    const a=x+(i*14+j%2*7)%106;
    rect(g,a,122+j*8,Math.min(10,x+109-a),1,i%3?'#dcb38e':'#fae2ae');
  }
  polygon(g,[[x+4,137],[x+18,124],[x+89,119],[x+103,129],[x+91,144],[x+22,148]],'#fbdfda');
  text(g,'Piitopia',x+7,121,'#be658e',2,.58);
  for(const px of [x+14,x+95]){
    oval(g,px,126,4,3,'#fff3ef');
    rect(g,px,125,2,2,'#a390c7');
  }
  polygon(g,[[x+10,140],[x+84,138],[x+88,139],[x+16,143]],'#e089a3');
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
  rect(g,x+5,y-1,18,3,color);rect(g,x+7,y-2,14,1,milk);
}
function arcade(g,x) {
  facade(g,x,81,144,71,'#f3cf90','#cb9265','#e2ae70');
  rect(g,x+11,64,120,17,'#ead8a4');
  rect(g,x+15,62,112,3,'#fff0ca');
  rect(g,x+18,69,106,8,'#b1715a');
  text(g,'CAPSULE CLUB',x+36,69,milk);
  candy(g,x+72,52,11,'#e694ac','#f9c1c4');
  star(g,x+24,73,vanilla);star(g,x+117,73,vanilla);
  for(let i=0;i<4;i++){
    const window=x+7+i*34;
    glazing(g,window,98,28,49);
    rect(g,window+13,101,1,43,'#e2d1f1');
  }
  awning(g,x-4,89,145,['#afd8b4',milk,'#f5b08e',milk]);
  gacha(g,x+12,113,rose,'#cf8bbf',0);
  gacha(g,x+58,113,mint,'#75bbae',1);
  gacha(g,x+104,113,lilac,'#a786d1',2);
  blossom(g,x+16,83,milk);blossom(g,x+129,83,'#ffe6ab');
}
function booth(g,x){
  const cx=x+47;
  oval(g,cx,152,41,3,'#c8ac7b');
  polygon(g,[[x+12,91],[x+23,86],[x+41,85],[x+48,88],[x+56,85],[x+75,87],
    [x+86,93],[x+91,107],[x+88,125],[x+77,140],[x+64,151],[x+31,151],
    [x+15,141],[x+7,128],[x+3,111],[x+5,100]],'#e998a8');
  polygon(g,[[x+86,93],[x+91,107],[x+88,125],[x+77,140],[x+64,151],[x+57,151],
    [x+76,127],[x+83,112]],'#d88198');
  polygon(g,[[x+23,85],[x+33,80],[x+42,81],[x+46,73],[x+52,73],[x+51,82],
    [x+65,79],[x+74,84],[x+64,90],[x+52,89],[x+49,94],[x+43,92],[x+35,88]],'#83ba91');
  rect(g,x+20,96,54,12,'#ffe9c8');text(g,'ENDLESS',x+27,98,'#a66563');
  for(const [dx,dy] of [[10,103],[18,116],[13,127],[25,136],[74,113],[80,104],[79,124],[72,136],[19,92],[72,93]]){
    rect(g,x+dx,dy,2,2,'#ffe0a9');
  }
  rect(g,cx-17,111,34,39,'#ab6376');
  for(let i=0;i<8;i++){
    rect(g,cx-16+i*4,112,4,28+i%3,i%2?'#ffe6c1':'#f6c6c3');
    rect(g,cx-16+i*4,114,1,24,'#fff6d8');
  }
  for(let i=-15;i<=13;i+=7)cream(g,cx+i,116);
  rect(g,cx-17,148,34,3,'#eebb9f');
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
  facade(g,x,69,217,84,'#f0bdba','#cb939c','#eab4a7');
  rect(g,x,93,217,5,'#ffeacb');
  rect(g,x,107,217,5,'#ffe7c8');
  polygon(g,[[x+54,70],[x+63,61],[x+151,61],[x+162,70]],'#efd3ee');
  for(const [dx,dy] of [[-65,61],[-38,58],[-12,55],[15,55],[42,58],[67,61]]){
    cream(g,x+109+dx,dy+8);
    berry(g,x+109+dx,dy-4);
  }
  oval(g,x+109,51,11,4,'#f5c0ce');
  oval(g,x+109,47,11,4,'#e79bab');
  rect(g,x+100,49,19,2,'#fff0c3');
  rect(g,x+15,77,187,17,'#b77c79');
  text(g,'RIBBON PARLOUR',x+26,79,milk,2);
  trim(g,x+4,95,210,'#f9d4ed');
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
  awning(g,x-3,99,219,['#f4b0b1',milk]);
  for (const side of [0,1]){
    const panel=x+6+side*201;
    rect(g,panel,116,7,24,'#dcaad1');
    rect(g,panel+2,118,3,16,'#f9d6eb');
  }
  plant(g,x+3,156,'#ffe4a6');plant(g,x+210,157,milk);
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
  oval(g,x,y,13,3,'#c99e6c');
  rect(g,x-2,y-32,5,32,'#b88766');
  rect(g,x-1,y-30,2,29,'#ffedbb');
  for(let i=0;i<5;i++)rect(g,x-1,y-28+i*6,3,2,'#e0a7a0');
  oval(g,x+7,y-16,7,4,shaded);
  candy(g,x,y-41,15,color,highlight);
}
function lamp(g,x,y){
  oval(g,x+3,y-1,7,2,'#c4a578');
  rect(g,x,y-43,5,42,'#f6e6bc');
  for(let j=0;j<8;j++){
    rect(g,x,y-42+j*5,5,2,'#dc9ea7');
    rect(g,x+2,y-43+j*5,3,1,'#dc9ea7');
  }
  rect(g,x,y-47,12,5,'#fbefcb');
  rect(g,x+10,y-45,3,3,'#e6b393');
  polygon(g,[[x+7,y-43],[x+17,y-43],[x+19,y-39],[x+5,y-39]],cocoa);
  rect(g,x+8,y-39,8,4,'#ffef9d');
  rect(g,x-2,y-3,9,3,'#d29e7b');
}
function bench(g,x,y,shell,shade){
  oval(g,x,y,16,3,'#c39b75');
  oval(g,x,y-4,15,5,shade);
  rect(g,x-13,y-9,27,5,vanilla);
  for(let i=-11;i<=11;i+=4)rect(g,x+i,y-5,2,1,'#e3ac89');
  oval(g,x,y-10,15,6,shell);
  rect(g,x-7,y-13,10,1,'#fff0df');
}
function creamFence(g,x,y,length){
  rect(g,x,y-2,length,3,'#c28e67');
  rect(g,x,y-4,length,3,'#fff0cf');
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
function frontage(g) {
  rect(g,0,139,stripWidth,52,'#bf9366');
  rect(g,0,139,stripWidth,6,'#c7d8a2');
  for(let row=0;row<4;row++){
    const y=145+row*11;
    for(let col=0;col<Math.ceil(stripWidth/22);col++){
      const x=col*22;
      const dark=(row+col)%2===1;
      rect(g,x,y,21,10,dark?'#c99162':'#ffebb6');
      rect(g,x+1,y,19,1,dark?'#e4ad7c':'#fff5d1');
      rect(g,x+1,y+8,19,1,dark?'#ae7853':'#ebcd96');
      if(dark){
        rect(g,x+4,y+3,13,4,'#b4825c');
        rect(g,x+5,y+4,12,3,'#d3a379');
        rect(g,x+6,y+5,10,1,'#e3b88d');
      }else if(col%3!==0){
        rect(g,x+7,y+5,2,1,'#e4c789');
        rect(g,x+15,y+3,1,1,'#ecd29b');
      }
    }
  }
  rect(g,0,189,stripWidth,2,'#ffe8b5');
  rect(g,0,191,stripWidth,25,'#956352');
  rect(g,0,192,stripWidth,2,'#ad7960');
  rect(g,0,213,stripWidth,3,'#895b51');
  for(let x=0;x<stripWidth;x+=18){
    rect(g,x,189,17,1,x%36?'#e9c492':'#fff3c9');
    if(x%54===0)rect(g,x+7,202,17,1,'#edc598');
    rect(g,x+4,196+(x*17%16),2,1,'#b28465');
  }
  for(const x of [379,761])for(let i=0;i<6;i++){
    rect(g,x+i*6,194,4,21,'#d9ad86');
  }
  g.save();
  g.translate(0,-12);
  cafe(g,49);graffiti(g,243);
  arcade(g,441);booth(g,620);
  boutique(g,832);
  const trees=[[28,'#8ed1b4','#70b49d','#e3eed0'],[373,'#e3aecb','#b689ae','#f8dfec'],
    [420,'#f3c788','#cda674','#fff0be'],[747,'#abd4b5','#75a88c','#e7efc2'],
    [809,'#deb3d5','#bd91b4','#fbe0e4'],[1082,'#f3ba98','#c89571','#fde0af'],[1135,'#afdac5','#85b49b','#e7f2d3']];
  for(const [x,color,darker,stripe] of trees)tree(g,x,159,color,darker,stripe);
  for(const x of [20,229,356,438,603,739,824,1064,1123])lamp(g,x,158);
  for(const [x,shell,shade] of [[29,'#eda8bd','#cd87a7'],[329,'#abd9bf','#82b0a5'],
    [406,'#e9bd83','#ce9f6e'],[562,'#cdb1dc','#ae91c2'],[720,'#eda8bd','#cc86a4'],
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
    const color=['#eb9cae','#b4cb91','#e7bc7f','#d6b4d9'][i%4];
    oval(g,x,y,3,2,color);
    rect(g,x-1,y-1,2,1,'#fbe4b9');
  }
}
function skyline(g,layer){
  if(layer===0){
    for(let i=0;i<10;i++){
      const x=25+i*126, peak=65+(i*11%20), half=53+i%3*5;
      polygon(g,[[x-half-9,142],[x-half+16,110],[x-19,peak+15],[x-9,peak+4],
        [x+7,peak],[x+21,peak+12],[x+42,110],[x+half+16,143]],i%2?'#e9c4d0':'#f1d6bc');
      polygon(g,[[x-30,peak+35],[x-19,peak+15],[x-9,peak+4],[x+7,peak],[x+21,peak+12],
        [x+36,peak+34],[x+20,peak+32],[x+10,peak+39],[x-4,peak+32],[x-18,peak+38]],'#fff4df');
      rect(g,x-24,peak+48,45,3,'#f9e0d4');
      rect(g,x-30,peak+58,60,3,'#f6e3d7');
    }
    return;
  }
  for(let i=0;i<13;i++){
    const x=i*95+14, y=133+i%3*6;
    oval(g,x,y,60,14,i%2?'#bcdaa9':'#cee0af');
    oval(g,x+22,y+6,55,11,'#bfdaa3');
  }
  for(let i=0;i<24;i++){
    const x=i*48+(i%2)*3,w=17+i*7%18,h=15+i*11%27;
    const floor=139, y=floor-h;
    const color=['#e8c4a1','#dfb9ad','#e7cf9f','#d9c3cf'][i%4];
    rect(g,x,y,w,h,color);
    oval(g,x+Math.floor(w/2),y,Math.floor(w/2),5,'#fbe4ca');
    rect(g,x+2,y+7,w-4,2,'#f5daba');
    for(let r=y+12;r<floor-3;r+=8)for(let j=4;j<w-3;j+=8)rect(g,x+j,r,3,3,'#fff1d0');
  }
}
function cloud(g,x,y) {
  const points = [[0,16],[0,11],[5,11],[5,7],[13,7],[13,3],[20,3],[20,0],[33,0],[33,4],[40,4],
    [40,8],[49,8],[49,12],[55,12],[55,16],[51,19],[6,19]];
  polygon(g,points.map(([dx,dy])=>[x+dx,y+dy]),'#fff8e8');
  polygon(g,[[x+4,y+15],[x+18,y+15],[x+18,y+12],[x+29,y+12],[x+29,y+9],
    [x+36,y+9],[x+36,y+13],[x+46,y+13],[x+46,y+16],[x+54,y+16],[x+50,y+19],[x+6,y+19]],'#e5dee9');
}
function sky(g) {
  rect(g,0,0,stripWidth,153,'#b4dce9');
  rect(g,0,0,stripWidth,26,'#a6d3ec');
  rect(g,0,87,stripWidth,66,'#cce8e3');
  rect(g,0,115,stripWidth,38,'#e2ecd8');
  oval(g,303,41,15,15,'#fff0c9');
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
function trafficSilhouette(isBus){
  const g=surface(125,48);
  const ink='#65464f';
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
  const skylineFront=surface(stripWidth,streetHeight);
  const buildings=surface(stripWidth,streetHeight);
  sky(background);
  skyline(distant,0);
  skyline(skylineFront,1);
  frontage(buildings);
  const car=trafficSilhouette(false),bus=trafficSilhouette(true);
  const silhouettes=[car,bus,car];
  return (cameraLeft,time)=>{
    g.drawImage(background.canvas,-Math.round(cameraLeft*.23),0);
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
    g.drawImage(skylineFront.canvas,-Math.round(cameraLeft*.68),0);
    g.drawImage(buildings.canvas,-cameraLeft,0);
    // Steam rises from the café cup in discrete pixel steps.
    const steamX=137-cameraLeft;
    if(steamX>0&&steamX<streetWidth){
      for(let i=0;i<3;i++){
        const rise=Math.round((time*8+i*7)%21);
        const x=steamX+Math.round(Math.sin(rise*.30)*3);
        rect(g,x,40-rise,6-Math.floor(rise/7),1,rise<13?'#fff7df':'#e7f0df');
      }
    }
    // Brief glints on signs and shop windows, expressed on the same pixel grid.
    for(const [i,x,y] of [[0,127,81],[1,510,62],[2,667,89],[3,891,122]]){
      const phase=(time*.75+i*.84)%4;
      if(phase>.15&&phase<.65) sparkle(g,x-cameraLeft,y,phase<.38?2:3,'#fff4dc');
    }
    near.clearRect(0,0,streetWidth,streetHeight);
    drawTraffic(near,silhouettes,cameraLeft,time);
  };
}
