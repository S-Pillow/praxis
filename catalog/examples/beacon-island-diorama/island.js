// Beacon Island itself: every rock, tree, window and wave, built from the shapes in diorama.js.
// Replace this file to show something else. The same seed always gives the same island.
'use strict';
globalThis.beaconIsland = () => {
const {sin,cos,PI,floor} = Math;
const tau = 2*PI;
const {triangles,random,face,ring,connect,cap,cone,box,rod} = Diorama.model(517);
const white=0xfff9e9, red=0xfa4123, iron=0x203447, wood=0xb5703e, lamp={color:0xffcb52,glows:true};
const sea={color:0x29c5cc,sea:{deep:[12,126,161],sunlit:[44,82,53]}};
const cutWater={color:0x118da9,fade:y=>1.19+.47*y};
function rock(x,z,r,h,y=-.15,color=0x858991) {
  const count=5+floor(random()*4), angle=random()*tau;
  const bottom=ring(x,y,z,r,count,angle,r*.86);
  const mid=ring(x,y+h*.68,z,r*.87,count,angle,r*.76);
  const top=ring(x+r*.1,y+h,z,r*.56,count,angle,r*.48);
  top.forEach(p=>p[1]+=random()*h*.13);
  connect(bottom,mid,color);
  connect(mid,top,color);
  cap(top,color);
}
// A solid slice of sea with a triangulated, wind-rippled surface.
function water(x,z) {
  return .055*sin(4*x+z*2)+.035*cos(5*z-x)+.02*sin(x*7-z*6);
}
const grid=54;
const surface=Array.from({length:grid+1},(_,i)=>Array.from({length:grid+1},(_,j)=>{
  const x=10*i/grid-5, z=10*j/grid-5;
  return [x,water(x,z),z];
}));
for(let i=0;i<grid;i++){
  for(let j=0;j<grid;j++){
    const a=surface[i][j], b=surface[i][j+1], c=surface[i+1][j+1], d=surface[i+1][j];
    face(a,b,c,sea);
    face(a,c,d,sea);
  }
  for(const [a,b] of [[surface[i][0],surface[i+1][0]],[surface[grid][i],surface[grid][i+1]],
    [surface[i+1][grid],surface[i][grid]],[surface[0][i+1],surface[0][i]]]){
    face(a,[a[0],-1.12,a[2]],[b[0],-1.12,b[2]],cutWater,b,-1);
  }
}
for(let i=0;i<210;i++){
  const x=random()*9.6-4.8,z=random()*9.6-4.8;
  box(x,water(x,z)+.035,z,.06+random()*.33,.018,.038,0xa8fcf7);
}
const stone=[0x555968,0x737b83,0x93979a,0x635f61,0xacaba0,0x747277];
for(let i=0;i<48;i++){
  const t=i*2.4, r=.74+random()*.36;
  rock(-.35+cos(t)*3*r,-.72+sin(t)*2.34*r,.42+random()*.58,.52+random()*.74,-.22,stone[i%6]);
}
for(let i=0;i<65;i++){
  const t=i*2.4,r=.91+random()*.24;
  rock(-.35+cos(t)*3.25*r,-.72+sin(t)*2.66*r,.1+random()*.38,.2+random()*.52,-.15,stone[i%6]);
}
cone(-.38,0,-.72,2.67,2.42,1.14,0x697377,13);
cone(-.38,1.1,-.72,2.45,2.38,.18,0x91ac49,13);
function tree(x,z,h,y=1.12) {
  cone(x,y,z,h*.052,h*.04,h*.48,0x814527,7);
  for(let i=0;i<3;i++){
    cone(x,y+h*(.18+i*.22),z,h*(.234-i*.034),.006,h*.49,[0x0c6656,0x138261,0x269568][i],9,i*.33);
  }
}
for(const [x,z,h] of [[-2.38,-1.55,2.5],[-2.58,-.8,1.8],[-2.8,-2.06,1.65],
  [-1.96,-2.25,2.1],[.46,-2.32,2.2],[1.24,-2.39,2.85],[1.95,-1.96,2.1],
  [2.18,-1.31,1.56],[-2.16,.49,1.35],[-1.63,.85,.91],[1.88,.37,1.1]]) tree(x,z,h);
// Lighthouse masonry, gallery, lantern and weather vane.
function lighthouse(x,z) {
  const band=(y,r,t,h,color,sides=36)=>cone(x,y,z,r,t,h,color,sides);
  band(1.27,1.16,1.16,.22,iron);
  band(1.49,1.05,1,.26,white);
  for(let i=0;i<5;i++) band(1.75+i*.88,1-i*.072,1-(i+1)*.072,.88,i%2?red:white);
  for(let i=0;i<4;i++){
    const y=2.94+i*.89, r=1-(y-1.75)*.082;
    box(x,y,z+r-.025,.205,.35,.11,iron);
    box(x,y-.02,z+r+.02,.26,.05,.13,white);
  }
  box(x,1.5,z+.98,.44,.85,.13,iron);
  box(x,1.52,z+1.05,.32,.74,.05,red);
  box(x,2.36,z+1.03,.59,.095,.27,iron);
  for(let i=0;i<4;i++)box(x,1.24+i*.064,z+1.56-i*.15,.71,.07,.19,0xb7aea0);
  band(6.14,.65,.95,.26,iron);
  band(6.4,1.02,1.02,.115,iron);
  for(let i=0;i<18;i++){
    const a=tau*i/18,b=tau*(i+1)/18;
    const post=(a,y)=>[x+.96*cos(a),y,z+.96*sin(a)];
    rod(post(a,6.5),post(a,6.99),.025,iron);
    for(const y of [6.72,6.99])rod(post(a,y),post(b,y),.024,iron);
  }
  band(6.51,.61,.61,.23,red);
  band(6.74,.64,.64,.085,iron);
  band(6.825,.565,.565,.81,lamp,12);
  for(let i=0;i<12;i++) {
    const a=tau*i/12;
    cone(x+.57*cos(a),6.81,z+.57*sin(a),.036,.036,.84,iron,6);
  }
  band(7.62,.69,.69,.095,iron);
  band(7.715,.79,.79,.08,red);
  band(7.795,.79,.2,.47,red,24);
  band(8.265,.19,.15,.14,iron);
  band(8.405,.05,.025,.52,iron);
  band(8.895,.085,.055,.1,red);
}
lighthouse(-1.03,-.65);

// Keeper's cottage and the landing.
function cottage(x,y,z) {
  box(x,y,z,1.8,1.1,1.3,white);
  box(x,y,z,1.88,.16,1.36,iron);
  for(const side of [-1,1]){
    const end=x+side*.9;
    face([end,y+1.1,z-.65],[end,y+1.74,z],[end,y+1.1,z+.65],white);
    const ridge=[x-1.04,y+1.79,z], eave=[x-1.04,y+1.09,z+side*.83];
    const across=p=>[p[0]+2.08,p[1],p[2]];
    const up=p=>[p[0],p[1]+.105,p[2]];
    face(up(ridge),up(eave),across(up(eave)),red,across(up(ridge)));
    face(eave,up(eave),across(up(eave)),red,across(eave));
    face(ridge,eave,up(eave),red,up(ridge));
    face(across(ridge),across(eave),across(up(eave)),red,across(up(ridge)));
    for(let i=0;i<11;i++)rod([x-1+i*.2,y+1.9,z],[x-1+i*.2,y+1.2,z+side*.83],.013,0xe93213);
    box(end,y+.46,z,.08,.43,.4,iron);
    box(end+side*.05,y+.5,z,.023,.33,.3,lamp);
    box(x+side*.55,y+.48,z+.65,.36,.44,.07,iron);
    box(x+side*.55,y+.53,z+.69,.26,.34,.02,lamp);
    box(x+side*.55,y+.52,z+.71,.035,.35,.02,iron);
  }
  box(x,y+.15,z+.655,.36,.72,.075,red);
  box(x+.52,y+1.48,z-.18,.25,.64,.24,white);
  box(x+.52,y+2.12,z-.18,.31,.09,.3,iron);
}
cottage(.99,1.27,-.52);
for(let i=0;i<13;i++)box(1,.58,1.05+.18*i,1,.12,.16,0xd89450);
for(let i=0;i<8;i++)box(1,1.18-i*.078,.41+i*.19,.78,.1,.2,0xcd965d);
for(let i=0;i<3;i++){
  for(const side of [-1,1]){
    const x=1+.46*side, z=1.6+i*.78;
    cone(x,-.1,z,.072,.072,1,wood,9);
    cone(x,.84,z,.078,.078,.08,white,9);
    if(i) rod([x,.81,z],[x,.81,z-.78],.02,wood);
  }
}
box(.78,.7,2.34,.36,.34,.34,wood);
box(.78,.85,2.34,.37,.05,.35,iron);
function boat(x,z) {
  const hull=(y,r,d)=>ring(x,y,z,r,12,0,d);
  connect(hull(-.1,1,.42),hull(.18,1.2,.5),red);
  connect(hull(.18,1.2,.5),hull(.47,1.28,.55),iron);
  cap(hull(.47,1.28,.55),wood);
  connect(hull(.47,1.28,.55),hull(.53,1.28,.55),white);
  box(x+.1,.48,z,1.19,.41,.81,white);
  box(x-.07,.89,z,.81,.38,.73,0xffb12d);
  for(let i=0;i<3;i++) box(x-.32+.25*i,.96,z,.17,.24,.75,iron);
  box(x-.07,.96,z,.83,.24,.55,iron);
  box(x-.07,1.27,z,.98,.09,.9,white);
  cone(x+.45,.86,z,.145,.145,.64,red);
  cone(x+.45,1.42,z,.16,.16,.14,iron);
  cone(x-.19,1.36,z,.027,.027,.49,iron);
  for(let i=-1;i<=1;i++)for(const side of [-1,1]){
    const points=ring(0,0,0,.137,10).map(([a,,b])=>[x+i*.59+a,.35+b,z+side*(.55-.06*i*i)]);
    connect(points,points.map(([a,b,c])=>[a,b,c+side*.08]),0x131e2b);
  }
}
boat(-1.8,3.33);
function buoy(x,z){
  cone(x,-.03,z,.24,.18,.39,red,12);
  cone(x,.36,z,.08,.08,.42,white);
  cone(x,.78,z,.11,.1,.15,red);
}
buoy(3.85,1.79);
buoy(-3.93,-2.68);
// Seabirds with bent wings.
for(const [x,y,z,size] of [[-3.35,5.85,.6,.84],[-4.56,4.8,-.34,.55],[1.45,6.35,-2.15,.82],[2.56,6.89,-2.42,.55],[2.9,5.91,-1.69,.5]]){
  for(const s of [-1,1]){
    const elbow=[x+s*size*.48,y+size*.27,z];
    face([x,y,z],elbow,[x+s*size*.51,y+size*.27,z+.14*size],iron,[x,y,z+.22*size]);
    face(elbow,[x+s*size*.51,y+size*.27,z+.14*size],[x+s*size,y+size*.15,z-.09],iron);
  }
}
return triangles;
};
