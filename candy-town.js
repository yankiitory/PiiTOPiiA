import * as T from 'three';
import { add, box, cyl, groupAt, line, oval, ribbon, ring, star } from './fairground-parts.js';

const tau = 2*Math.PI;
const milk = '#fff8ee', lilac = '#b89ce7', violet = '#8c6baf', soda = '#75c4e6';
const mint = '#a5dfd0', lime = '#cde99e', berry = '#dca9d7', ink = '#65567e';
const cocoa = '#956f82', milkChocolate = '#af8694';

function tubeBetween(p, a, b, thickness, color) {
  const start=new T.Vector3(...a), end=new T.Vector3(...b);
  const axis=end.clone().sub(start);
  const mesh=add(p,new T.CylinderGeometry(thickness,thickness,axis.length(),8),color);
  mesh.position.copy(start).lerp(end,.5);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
  return mesh;
}

function ferrisHeel(shoe) {
  const x=-.69, y=.50;
  for(const side of [-1,1]) {
    const z=side*.32;
    tubeBetween(shoe,[x-.38,.025,z],[x,y,z],.046,mint);
    tubeBetween(shoe,[x+.37,.025,z],[x,y,z],.046,mint);
    box(shoe,x,.028,z,.97,.075,.13,violet);
  }
  const wheel=groupAt(shoe,x,y,0);
  for(const z of [-.23,.23]) {
    ring(wheel,0,0,z,.45,.035,mint).rotation.x=0;
    oval(wheel,0,0,z,.088,.088,.055,lilac);
  }
  for(let i=0;i<8;i++) {
    const a=i*tau/8, dx=.45*Math.cos(a),dy=.45*Math.sin(a);
    for(const z of [-.22,.22]) tubeBetween(wheel,[0,0,z],[dx,dy,z],.02,mint);
    oval(wheel,dx,dy,0,.091,.082,.29,i%2?berry:lime);
  }
  return wheel;
}

// A shoe last with a scooped opening, colored lining and a platform that follows the arch.
function pump(parent, scale, colour, fullSize) {
  const shoe=groupAt(parent,0,0,0,scale);
  // x, height of the sole, upper height, half width, depth of the opening
  const last=[
    [-1.31,1.01,.35,.12,.10],[-1.23,.99,.53,.33,.37],[-1.06,.99,.57,.44,.42],
    [-.78,.94,.54,.46,.42],[-.57,.79,.44,.42,.30],[-.30,.55,.34,.38,.22],
    [.04,.29,.30,.4,.13],[.33,.19,.37,.49,.02],[.69,.16,.45,.54,0],
    [1.03,.17,.42,.53,0],[1.24,.19,.34,.42,0],[1.36,.22,.21,.24,0],[1.39,.27,.09,.04,0]
  ];
  const cross=[
    [0,0],[.75,.015],[1,.17],[1,.72],[.88,.96],[.66,1],[.36,1.05],[0,1.06],
    [-.36,1.05],[-.66,1],[-.88,.96],[-1,.72],[-1,.17],[-.75,.015],[0,0]
  ];
  function vertex(row,j) {
    const [x,bottom,height,width,opening]=last[row], [depth,h]=cross[j];
    const dip=j>=5 && j<=9 ? opening*(1-Math.abs(depth)) : 0;
    return [x,bottom+height*h-dip,width*depth];
  }
  const body=[],lining=[];
  for(let i=1;i<last.length;i++) for(let j=1;j<cross.length;j++) {
    const dest=(i<=6 && j>=5 && j<=10)?lining:body;
    const a=vertex(i-1,j-1),b=vertex(i-1,j),c=vertex(i,j),d=vertex(i,j-1);
    dest.push(...a,...d,...b,...b,...d,...c);
  }
  // Close the toe and heel where the last narrows to a seam.
  for (const i of [0,last.length-1]) for(let j=1;j<cross.length;j++) {
    const [x,y,h]=last[i], a=vertex(i,j-1), b=vertex(i,j);
    body.push(x,y+h*.5,0,...(i===0?a:b),...(i===0?b:a));
  }
  for (const [vertices,finish] of [[body,colour],[lining,violet]]) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();
    add(shoe,g,finish);
  }
  // A thick toe platform and narrow high heel leave the spoked wheel visible under the arch.
  oval(shoe,.83,.145,0,.58,.145,.50,lilac);
  cyl(shoe,-1.08,.51,0,.16,.095,.99,colour,12);
  oval(shoe,-1.08,.038,0,.14,.05,.17,violet);
  for(const side of [-1,1]) {
    const welt=last.slice(1,-1).map(([x,y,h,w])=>[x,y+.065,side*w*.95]);
    line(shoe,welt,.035,milk);
    line(shoe,[[-1.12,1.39,side*.36],[-.99,1.71,side*.32],[-.66,1.83,side*.21]],.066,colour);
  }
  line(shoe,[[-.66,1.83,-.21],[-.62,1.85,0],[-.66,1.83,.21]],.069,colour);
  box(shoe,-.9,1.70,.344,.23,.16,.06,lime).rotation.z=-.22;
  box(shoe,-.9,1.70,.38,.13,.075,.018,violet).rotation.z=-.22;
  for(const side of [-1,1]) {
    star(shoe,.86,.40,side*.514,.135,berry).rotation.y=side===1?0:Math.PI;
    star(shoe,1.11,.37,side*.459,.082,lime).rotation.y=side===1?0:Math.PI;
  }
  return fullSize ? ferrisHeel(shoe) : shoe;
}

export function shoeCarousel(p) {
  const platform=groupAt(p,0,0,0);
  cyl(p,0,.09,0,1.91,2.00,.18,lilac,40);
  cyl(platform,0,.225,0,1.83,1.89,.17,mint,40);
  ring(platform,0,.31,0,1.83,.045,milk);
  cyl(p,0,1.11,0,.24,.34,1.72,lilac,16);
  for(let i=0;i<6;i++) {
    const a=i*tau/6, x=1.31*Math.cos(a),z=1.31*Math.sin(a);
    cyl(platform,x,1.09,z,.035,.035,1.58,milk,8);
    const seat=groupAt(platform,x,.40+.10*Math.cos(2*a),z);
    seat.rotation.y=-a-Math.PI/2;
    pump(seat,.37,[berry,soda,lime][i%3],false);
  }
  // Sloped enamel canopy, with alternating radial panels and pearl scallops.
  for(let i=0;i<16;i++) {
    const a=i*tau/16;
    add(p,new T.CylinderGeometry(.76,1.97,.46,2,1,true,a,tau/16),i%2?lilac:milk,0,1.99,0);
    const mid=a+tau/32;
    oval(p,1.87*Math.sin(mid),1.72,1.87*Math.cos(mid),.37,.19,.16,i%2?berry:mint).rotation.y=mid;
    oval(p,1.94*Math.sin(mid),1.76,1.94*Math.cos(mid),.075,.074,.075,milk);
  }
  cyl(p,0,1.76,0,1.95,1.9,.09,violet,40);
  ring(p,0,1.80,0,1.96,.043,lime);
  cyl(p,0,2.23,0,.81,.83,.10,milk,32);
  const display=groupAt(p,.07,2.27,0,1.31);
  display.rotation.y=-.21;
  const heelWheel=pump(display,1,soda,true);
  const bow=ribbon(p,.03,1.72,2.00,.78,violet);
  bow.rotation.z=-.08;
  return {platform,heelWheel,animate(time) {
    platform.rotation.y=time*.36;
    heelWheel.rotation.z=-time*.60;
  }};
}

export function chocolateRoof(p,x,y,z,w,d) {
  box(p,x,y+.025,z,w+.10,.14,d+.10,cocoa);
  for(const side of [-1,1]) {
    for(let i=0;i<4;i++) {
      const h=[.13,.28,.095,.18][i],off=(i-1.5)*w*.24;
      oval(p,x+off,y-h*.36,z+side*(d/2+.026),.083,h,.052,cocoa);
    }
    for(let i=0;i<3;i++) {
      const h=i===1?.21:.10;
      oval(p,x+side*(w/2+.023),y-.055,z+(i-1)*d*.29,.056,h,.095,cocoa);
    }
  }
  for(let i=0;i<6;i++) {
    const sprinkle=box(p,x+(i%3-1)*w*.31,y+.11,z+(i<3?-.27:.28),.11,.033,.041,[berry,mint,lime][i%3]);
    sprinkle.rotation.y=i*1.2;
  }
}

const glass=new T.MeshPhysicalMaterial({color:'#d4f6ff',transparent:true,opacity:.12,roughness:.19,depthWrite:false});
export function prizeMachine(p) {
  p.scale.setScalar(1.23);
  box(p,0,.32,0,1.23,.64,.87,lilac);
  box(p,0,1.25,-.4,1.21,1.44,.085,mint);
  box(p,0,1.98,0,1.30,.22,.96,lilac);
  box(p,0,1.98,.51,1.14,.13,.056,milk);
  for(const x of [-.565,.565]) for(const z of [-.39,.39]) box(p,x,1.26,z,.085,1.33,.09,lilac);
  box(p,0,.66,0,1.22,.09,.86,soda);
  box(p,0,1.28,.433,1.04,1.17,.014,glass);
  for (const [x,y,s] of [[-.40,1.73,.19],[-.35,1.77,.11],[.41,.91,.12]]) {
    tubeBetween(p,[x,y,.448],[x+s*.6,y+s,.448],.010,milk);
  }
  for(let row=0;row<2;row++) {
    const y=.71+row*.46;
    box(p,0,y,-.055,1.04,.043,.65,milk);
    for(let i=0;i<3;i++) {
      const x=(i-1)*.335,c=[berry,milk,lime,mint][(i+row*3)%4];
      oval(p,x,y+.14,.02,.125,.14,.09,c);
      oval(p,x,y+.28,.045,.14,.115,.10,c);
      for(const s of [-1,1]) {
        oval(p,x+s*.106,y+.37,.048,.058,.060,.046,c);
        oval(p,x+s*.054,y+.29,.138,.019,.021,.013,ink);
      }
      oval(p,x,y+.245,.14,.045,.031,.02,milk);
    }
  }
  cyl(p,.13,1.76,.20,.02,.02,.22,ink,8);
  for(const s of [-1,1]) line(p,[[.13,1.69,.2],[.13+s*.115,1.59,.2],[.13+s*.076,1.53,.2]],.018,violet);
  const deck=box(p,0,.53,.49,1.22,.12,.27,soda);
  deck.rotation.x=.12;
  cyl(p,-.35,.66,.51,.026,.034,.15,violet,8);
  oval(p,-.35,.75,.51,.068,.068,.068,berry);
  for(const x of [.21,.40]) cyl(p,x,.61,.53,.058,.058,.05,x>.3?lime:milk);
  box(p,0,.26,.445,.60,.19,.028,ink);
  box(p,0,.32,.472,.54,.035,.033,milk);
  star(p,-.45,.28,.46,.10,lime);
  ribbon(p,.45,1.99,.55,.30,berry);
}

export function djBooth(p) {
  const console=groupAt(p,0,.78,0);
  console.rotation.x=.34;
  box(p,0,.40,0,1.25,.72,.60,lilac);
  box(console,0,0,0,1.48,.13,.78,violet);
  for(const s of [-1,1]) {
    const x=s*.42;
    cyl(console,x,.083,0,.257,.257,.046,ink,24);
    ring(console,x,.11,0,.197,.014,soda);
    cyl(console,x,.115,0,.085,.085,.036,s===1?berry:lime,12);
    line(console,[[x+.19,.14,-.24],[x+.22,.16,-.12],[x+.11,.16,-.035]],.022,milk);
    box(p,s*.94,.53,-.08,.43,1.06,.55,violet);
    for(const [y,r] of [[.34,.17],[.78,.115]]) {
      oval(p,s*.94,y,.215,r,r,.055,ink);
      ring(p,s*.94,y,.269,r*.74,.023,soda).rotation.x=0;
    }
  }
  for(let i=0;i<3;i++) {
    box(console,(i-1)*.077,.083,.04,.023,.032,.32,milk);
    box(console,(i-1)*.077,.115,.09*Math.sin(i*3+1),.065,.046,.071,berry);
  }
  box(p,0,.45,.312,1.05,.39,.028,ink);
  for(let i=0;i<10;i++) {
    const h=.075+.19*Math.abs(Math.sin(i*1.13));
    box(p,(i-4.5)*.093,.32+h/2,.336,.06,h,.02,i%3?mint:berry);
  }
}

function peppermint(parent,x,y,z,size,colour) {
  const sweet=groupAt(parent,x,y,z,size);
  const paper=oval(sweet,0,0,0,.41,.41,.16,milk);
  for(const side of [-1,1]) {
    const points=[],faces=[];
    for(let petal=0;petal<6;petal++) {
      const base=points.length/3;
      for(let j=0;j<=9;j++) {
        const r=.405*j/9,angle=petal*tau/6+j*.080;
        const depth=side*(.011+paper.scale.z*Math.sqrt(Math.max(0,1-(r/.41)**2)));
        for(const a of [angle,angle+.45]) points.push(r*Math.cos(a),r*Math.sin(a),depth);
        if(j) {const n=base+j*2; faces.push(n-2,n,n-1,n-1,n,n+1);}
      }
    }
    if (side<0) faces.reverse();
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(faces);g.computeVertexNormals();add(sweet,g,colour);
  }
  return sweet;
}

function candyTree(p,kind) {
  cyl(p,0,.72,0,.064,.086,1.44,milk,10);
  for(let i=0;i<5;i++) cyl(p,0,.17+i*.26,0,.077,.081,.092,i%2?berry:mint,10);
  if(kind===0) {
    peppermint(p,0,1.58,0,1.18,berry);
    line(p,[[0,.61,0],[-.22,.81,.04],[-.36,1.09,.06]],.045,milk);
    oval(p,-.36,1.13,.06,.20,.21,.18,lime);
  } else if(kind===1) {
    for(let i=0;i<5;i++) oval(p,0,.98+i*.20,0,.29-i*.025,.159,.29-i*.025,[lilac,mint,milk,berry,lime][i]);
    oval(p,0,1.99,0,.205,.22,.205,berry);
  } else {
    for(const [x,y,z,r,c] of [[-.34,1.38,.03,.26,lilac],[.30,1.60,.04,.28,mint],[0,1.90,0,.32,berry]]) {
      tubeBetween(p,[0,.72,0],[x,y,z],.046,milk);
      oval(p,x,y,z,r,r,r,c);
    }
  }
}

function wonderEye(p) {
  oval(p,0,0,0,.48,.42,.38,milk);
  oval(p,.015,.015,.33,.245,.265,.098,violet);
  oval(p,.015,.015,.41,.137,.164,.04,ink);
  oval(p,-.06,.11,.454,.062,.064,.018,milk);
  for(let i=-1;i<=1;i++) tubeBetween(p,[i*.18,.32,.14],[i*.24,.52-.06*Math.abs(i),.15],.035,violet);
}

export function plantCandyGarden(at) {
  const grove=[
    [-4.75,-1.55,1.03,0,.38],[-3.89,-2.90,1.32,1,-.3],[-1.97,-4.51,.78,2,.5],
    [.88,-4.78,1.15,0,-.4],[2.04,-4.04,.56,1,1.0],[4.12,-2.52,1.11,2,-.8],
    [4.79,-.92,1.00,0,.18],[4.74,.34,.49,1,.6],[4.16,2.96,.70,1,.28],
    [1.01,4.65,.48,0,-.15],[-1.50,4.33,.61,2,-.4],[-3.68,3.16,.75,0,.1],
    [-4.55,1.79,.52,1,.35],[-.08,-4.94,.44,1,-.3]
  ];
  for(const [x,z,size,kind,yaw] of grove) {
    const g=at(x,z,yaw);g.scale.setScalar(size);candyTree(g,kind);
  }
  for(const [x,z,h,size,yaw,tilt,c] of [
    [-3.11,-3.50,2.02,1.40,.34,.16,berry],[.96,-3.11,2.60,1.30,-.32,-.17,lilac],
    [4.12,2.05,1.29,.91,-.33,.19,berry],[-1.86,1.10,1.12,.76,.29,-.19,mint]
  ]) {
    const g=at(x,z,yaw);
    tubeBetween(g,[0,0,0],[.08,h,0],.047,mint);
    ribbon(g,.08,h,0,size,c).rotation.z=tilt;
  }
  for(const [x,z,h,s,yaw] of [[-4.83,.41,1.36,.84,.30],[1.27,.46,1.19,.76,-.28],[3.25,-3.68,1.18,.91,2.68]]) {
    const p=at(x,z,yaw);
    tubeBetween(p,[-.08,0,0],[0,h,0],.066,lilac);
    wonderEye(groupAt(p,0,h,0,s));
  }
}

export function decorateFountain(p) {
  // The fountain is a tiered dessert dish with scalloped icing and a wafer spoon.
  for(let i=0;i<18;i++) {
    const a=i*tau/18;
    oval(p,1.15*Math.sin(a),.22,1.15*Math.cos(a),.17,.115,.095,i%2?milk:berry).rotation.y=a;
  }
  for(let i=0;i<10;i++) {
    const a=i*tau/10;
    oval(p,.54*Math.sin(a),.83,.54*Math.cos(a),.124,.111,.098,milk);
  }
  peppermint(p,0,1.53,0,.70,berry);
  const wafer=groupAt(p,.18,1.23,.035);
  wafer.rotation.z=-.32;
  cyl(wafer,0,.20,0,.064,.064,.61,milkChocolate,8);
  for(let i=0;i<4;i++) cyl(wafer,0,i*.14,0,.065,.065,.041,milk,8);
}
