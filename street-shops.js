export const streetWidth=384;
export const streetHeight=216;
const stripWidth=streetWidth*3;
const density=2;
const artNames=['stop','cafe','mural','shop','booth','gacha','apartments','pink-head','pink-feet','blue-head','blue-feet',
  'lime-head','lime-feet','cloud-blue','cloud-pink','cloud-yellow','cloud-mint','car','bus'];

export async function loadStreetArt(){
  const entries=await Promise.all(artNames.map(async name=>{
    const sprite=new Image();
    sprite.src=`./assets/street/${name}.webp`;
    await sprite.decode();
    return [name,sprite];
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
}
function skyline(g,layer) {
  const lower=153;
  const hues=layer===0?['#cce5eb','#d5eaf0','#d7e7f0']:['#a2bfdc','#a8c7dd','#a8c2dc'];
  for(let i=0;i<32;i++){
    const width=19+(i*41%20);
    const x=i*37-(i%2)*6;
    const height=22+(i*31%41)+(layer===0?17:0);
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

function outlined(image,width){
  const height=atWidth(image,width),g=surface(width+8,height+8);
  const silhouette=solid(image,'#635079');
  g.save();
  g.shadowColor='#64517f9c';
  g.shadowOffsetY=3*density;
  g.shadowBlur=3*density;
  g.drawImage(silhouette,4,4,width,height);
  g.restore();
  for(const [x,y] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1]]){
    g.drawImage(silhouette,4+x,4+y,width,height);
  }
  g.drawImage(image,4,4,width,height);
  return {image:g.canvas,width,height};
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
  ['apartments',1005,165,125]
];
const fixtures=[['stop',15,156,55],['mural',224,153,112]];

export function createStreetArt(canvas,foreground,art){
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
  const npcs=[
    ['pink',333,165,81,55],
    ['blue',643,160,93,55],
    ['lime',954,164,77,52]
  ].map(([name,x,y,headWidth,feetWidth])=>({x,y,
    head:outlined(art[name+'-head'],headWidth),feet:outlined(art[name+'-feet'],feetWidth)}));
  const clouds=[
    [art['cloud-blue'],226,22,138],[art['cloud-pink'],586,46,106],
    [art['cloud-yellow'],844,19,124],[art['cloud-mint'],963,50,103],
    [solid(art['cloud-yellow'],'#fff9c8'),-31,57,128],
    [solid(art['cloud-pink'],'#f9d8f7'),431,24,123],
    [solid(art['cloud-blue'],'#fcffff'),1077,1,131]
  ];
  return (camera,time)=>{
    g.drawImage(background.canvas,0,0,stripWidth,streetHeight);
    for(const [i,[image,start,y,width]] of clouds.entries()){
      const x=Math.round(wrap(start+180+time*(7+i%3*1.2),stripWidth+360))-180-camera;
      if(x+width>0&&x<streetWidth)g.drawImage(image,x,y,width,atWidth(image,width));
    }
    g.drawImage(cityFar.canvas,-Math.round(camera*.53),0,stripWidth,streetHeight);
    g.drawImage(cityNear.canvas,-Math.round(camera*.73),0,stripWidth,streetHeight);
    g.drawImage(walk.canvas,-camera,0,stripWidth,streetHeight);
    for(const [name,origin,base,width] of fixtures){
      const h=atWidth(art[name],width);
      g.drawImage(art[name],origin-camera,base-h,width,h);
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
    for(const [index,{x,y,head,feet}] of npcs.entries()){
      const move=npcMotion(time,index);
      const at=x-camera+move.offset;
      if(at+head.width/2<0||at-head.width/2>streetWidth)continue;
      const nod=time?Math.round(Math.sin(time*2.5+index)) : 0;
      g.drawImage(feet.image,at-feet.width/2-4,y-feet.height-4-move.step,feet.width+8,feet.height+8);
      g.drawImage(head.image,at-head.width/2-4,y-feet.height-head.height+6-4+nod-move.step,head.width+8,head.height+8);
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
