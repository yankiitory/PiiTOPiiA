// Local storefront coordinates face the sidewalk at z = 0.
function frontage(T,k,x,w,h,wall,trim,name) {
  const g=new T.Group();g.position.x=x;
  const {box,ball,label}=k;
  box(g,0,h/2,-3,w,h,4,wall);
  box(g,0,h-.12,-3,w+.35,.34,4.35,trim);
  box(g,0,.25,-.88,w+.16,.48,.48,trim);
  const windowWidth=w*.31;
  for(const side of [-1,1]){
    const cx=side*w*.307;
    box(g,cx,2.03,-.87,windowWidth+.22,2.72,.22,trim);
    box(g,cx,2.03,-.73,windowWidth,2.49,.07,'#b8e0df');
    for(const offset of [-.25,.25])box(g,cx+offset*windowWidth,2.03,-.65,.06,2.45,.07,'#fff4e7');
    box(g,cx,2.75,-.65,windowWidth,.07,.07,'#fff4e7');
    box(g,cx,.69,-.60,windowWidth+.35,.17,.46,trim);
  }
  box(g,0,1.68,-.85,w*.215,3.36,.3,trim);
  box(g,0,2.04,-.66,w*.174,2.10,.07,'#c5eae8');
  ball(g,w*.076,1.26,-.50,.09,.09,.08,'#ffde94');
  box(g,0,h-.86,-.88,w*.90,1.04,.32,trim);
  label(g,name,0,h-.84,-.69,w*.84,.99,{ink:'#fff6df',font:'bold 118px Georgia'});
  return g;
}
function awning(g,k,w,y,a,b) {
  const n=Math.ceil(w/.53);
  for(let i=0;i<n;i++){
    const x=(i+.5)*w/n-w/2,c=i%2?a:b;
    k.box(g,x,y,-.62,w/n,.14,1.32,c).rotation.x=.23;
    k.ball(g,x,y-.15,.02,w/n*.49,.22,.10,c);
  }
}
function flower(g,k,x,y,z,s,c){
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5;k.ball(g,x+Math.cos(a)*s,y+Math.sin(a)*s,z,.65*s,.65*s,.24*s,c);
  }
  k.ball(g,x,y,z+.06,s*.5,s*.5,s*.22,'#ffe5a0');
}
export function buildCafe(T,k){
  const block=new T.Group(), shop=frontage(T,k,-2,12,6.25,'#daa781','#795054','喫茶   •   KISSA');
  block.add(shop);awning(shop,k,12,3.85,'#b87364','#fff1cf');
  for(const x of [-6.45,6.45,-3.8,3.8]){
    k.cyl(shop,x,.33,.03,.48,.34,.64,'#ba816e');
    for(let i=0;i<5;i++){const a=i*2.4;k.ball(shop,x+Math.cos(a)*.26,.77+i*.09,.03+Math.sin(a)*.21,.26,.34,.25,'#9cbd94');}
    flower(shop,k,x,.99,.34,.15,'#f7bbcf');
  }
  // Cakes, saucers and hanging lights sit inside the recessed display windows.
  for(const side of [-1,1]){
    const cx=side*3.68;
    k.box(shop,cx,1.25,-.54,3.45,.10,.3,'#986d61');
    for(let i=-1;i<=1;i++){
      const x=cx+i*.99;
      k.cyl(shop,x,1.34,-.52,.34,.29,.06,'#fff6db');
      k.cyl(shop,x,1.49,-.53,.24,.27,.23,i%2?'#daa38b':'#b17b6d');
      k.ball(shop,x,1.61,-.53,.25,.11,.2,'#ffdfd3');
      k.ball(shop,x,1.72,-.53,.075,.075,.072,'#d7758d');
    }
    k.cyl(shop,cx,2.99,-.55,.025,.025,.53,'#876064');
    k.cyl(shop,cx,2.65,-.54,.09,.3,.23,'#efc88b');
    k.ball(shop,cx,2.52,-.54,.15,.08,.12,'#fff5cd');
  }
  // An oversized porcelain cup above the chocolate cornice.
  k.cyl(shop,0,6.85,-2.5,1.03,.65,1.12,'#fff0cc');
  k.cyl(shop,0,7.423,-2.5,.91,.91,.028,'#82544c');
  const handle=new T.Mesh(new T.TorusGeometry(.43,.12,8,20),new T.MeshStandardMaterial({color:'#fff0cc'}));handle.position.set(.94,6.96,-2.5);shop.add(handle);
  k.cyl(shop,0,6.35,-2.5,1.3,1.17,.12,'#f9dbc3');
  for(let i=0;i<15;i++)k.ball(shop,-5.7+i*.8,6.08,-.99,.38,.2+(i%3)*.13,.17,'#795054');
  k.box(block,7.35,1.98,-2.12,6.5,3.96,1.05,'#d7b5c8');
  for(let j=0;j<6;j++)for(let i=0;i<6;i++)k.box(block,4.7+i*1.02+(j%2)*.24,.36+j*.62,-1.57,.98,.58,.04,(i+j)%3?'#efd0d7':'#e9c2cf');
  const tag=k.label(block,'piitopia',7.45,2.19,-1.46,6,3,{font:'italic 900 150px Georgia',ink:'#f74ca1',stroke:'#fff3fa'});tag.rotation.z=.085;
  return block;
}
export function buildArcade(T,k){
  const block=new T.Group();
  const g=frontage(T,k,-4.35,10.8,5.55,'#d4c4ed','#917fac','CAPSULE CLUB');block.add(g);
  awning(g,k,10.8,3.8,'#d8c7f6','#fbecfc');
  for(const [i,c] of ['#f6a8c9','#93dacf','#bcb0ec'].entries()){
    const x=-3.15+i*3.15;
    k.box(g,x,.88,.26,2,1.76,1.25,c);
    k.ball(g,x,2.35,.26,.99,.92,.72,'#c7f0f2');
    for(let j=0;j<6;j++)k.ball(g,x+.47*Math.cos(j*2.4),2.17+(j%2)*.28,.81+.07*Math.sin(j),.19,.18,.14,['#ffc2c7','#c5b3ed','#ffe399'][j%3]);
    k.box(g,x,3.16,.26,1.93,.22,1.15,c);
    k.ball(g,x,1.21,.90,.28,.28,.1,'#fff3e9');
    k.box(g,x,.54,.90,.94,.26,.07,'#796b92');
  }
  const p=frontage(T,k,5.7,6.8,6.18,'#edcde8','#aa91c7','Endless');block.add(p);
  k.box(p,1.24,2.36,-.55,2.63,4,.22,'#776c9d');
  for(let i=0;i<13;i++)k.box(p,.05+i*.195,2.68,-.34,.20,3.05+(i%3)*.10,.18,['#b7ece5','#edcbea','#bfcef5','#f7e8ce'][i%4]);
  k.box(p,-1.73,2.39,-.48,2.22,3.2,.17,'#a9dfec');
  for(let i=0;i<8;i++)flower(p,k,-2.56+(i%3)*.64,1.14+i*.34,-.32,.23,['#f4b9d4','#d4baff','#ffdfb9'][i%3]);
  for(let i=0;i<5;i++)flower(p,k,-2.76+i*1.39,5.85,-.65,.24,'#fff2cf');
  return block;
}
export function buildBoutique(T,k){
  const g=frontage(T,k,0,15.7,6.65,'#edbbd6','#aa779e','Ribbon Parlour');
  awning(g,k,15.85,4.19,'#fabedc','#fff2d8');
  for(const x of [-6.9,-2,2,6.9])k.box(g,x,2.13,-.56,.16,4.14,.3,'#ab8aa7');
  for(const [i,x] of [-5.8,-3.8,3.8,5.8].entries()){
    const c=['#c6afe9','#f7aeca','#a6dcdb','#f7d59f'][i];
    k.cyl(g,x,1.69,-.5,.23,.59,.71,c);
    k.ball(g,x,2.21,-.5,.31,.3,.14,c);
    k.ball(g,x,2.67,-.51,.18,.22,.14,'#fff4dd');
  }
  for(const side of [-1,1]){
    const wing=k.ball(g,side*.83,7.09,-2.45,.97,.54,.36,'#e5a8d9');wing.rotation.z=side*.32;
    for(let j=0;j<4;j++)k.ball(g,side*(.61+j*.21),7.03+(j%2)*.22,-2.13,.078,.078,.038,'#fff3dc');
  }
  k.ball(g,0,7.07,-2.39,.42,.42,.36,'#cacaed');
  k.ball(g,0,7.07,-2.09,.23,.23,.10,'#faf3df');
  k.ball(g,0,7.07,-1.99,.11,.15,.06,'#82709b');
  for(const x of [-7,7])flower(g,k,x,5.62,-.64,.36,'#ffd6ac');
  return g;
}
