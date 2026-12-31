// The page: three times of day, dragging, keys and the full-page view. The drawing is in diorama.js.
'use strict';
{
const {min,max} = Math;
const select=selector=>document.querySelector(selector);
const canvas=select('canvas');
const stage=Diorama.stage(canvas,beaconIsland());
const looks=[
  {angle:-.92,elevation:.94,bright:[1,.975,.915],shade:[.87,.98,1.11],glow:[255,180,42]},
  {angle:-.92,elevation:.42,bright:[1.36,.72,.31],shade:[1.05,.72,.78],glow:[255,199,65],halo:1.35},
  {angle:-.92,elevation:.94,bright:[.33,.48,.68],shade:[.35,.52,.80],glow:[255,199,65],halo:2.2}
];
let lighting=0, angle=.57, zoom=1, expanded=false, lift=0;
let pointer=null, lastX=0, lastY=0, frameRequest, settle, draftSize=500;

function render(draft=false) {
  const start=performance.now();
  const drawn=stage?.draw({
    angle, elevation:.445, zoom, draft, draftSize,
    center:(innerWidth<=760 && !expanded ? 2.14 : 2.52)+lift,
    fit:expanded ? [14.38,13.65] : [14.65,14.1]
  });
  if(!drawn)return;
  const {ctx,view}=drawn, {width,height,scale}=view;
  // A soft contact shadow behind the cut-away water.
  ctx.globalCompositeOperation='destination-over';
  ctx.save();
  ctx.translate(width*.5+scale*.25,height*.5+scale*3.98);
  ctx.scale(scale*7,scale*2.55);
  const shadowPaint=ctx.createRadialGradient(0,0,0,0,0,1);
  shadowPaint.addColorStop(0,'#08324659');
  shadowPaint.addColorStop(.55,'#08324632');
  shadowPaint.addColorStop(1,'#08324600');
  ctx.fillStyle=shadowPaint;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
  ctx.globalCompositeOperation='source-over';
  const {halo}=looks[lighting];
  if(halo){
    const [x,y]=view.project([-1.03,7.22,-.65]);
    const radius=scale*halo;
    const glow=ctx.createRadialGradient(x,y,0,x,y,radius);
    glow.addColorStop(0,'#fffad5d9');
    glow.addColorStop(.32,'#ffaf364c');
    glow.addColorStop(1,'#ff812600');
    ctx.fillStyle=glow;
    ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  // On a slow phone, make the next draft smaller instead of letting the drag fall behind.
  if(draft){
    const time=performance.now()-start;
    if(time>28)draftSize=max(320,draftSize*.88);
    else if(time<12)draftSize=min(500,draftSize*1.06);
  }
}
// Draw on the next frame. A quick draft is followed by the sharp picture once things hold still.
function update(quick=false) {
  cancelAnimationFrame(frameRequest);
  clearTimeout(settle);
  const draft=quick || pointer!==null;
  frameRequest=requestAnimationFrame(()=>render(draft));
  if(quick && pointer===null)settle=setTimeout(()=>update(),160);
}

const buttons=document.querySelectorAll('.switcher button');
buttons.forEach((btn,i)=>btn.onclick=()=>{
  lighting=i;
  document.body.dataset.light=i;
  buttons.forEach((b,index)=>b.setAttribute('aria-pressed',index===i));
  stage?.illuminate(looks[i]);
  update();
});
canvas.onpointerdown=event=>{
  if(pointer!==null || event.button!==0)return;
  pointer=event.pointerId;
  lastX=event.clientX;
  lastY=event.clientY;
  canvas.setPointerCapture(pointer);
};
canvas.onpointermove=event=>{
  if(event.pointerId!==pointer)return;
  angle-=(event.clientX-lastX)*5/canvas.clientWidth;
  if(expanded) lift=max(-4,min(4,lift+(event.clientY-lastY)*13/(canvas.clientHeight*zoom)));
  lastX=event.clientX;
  lastY=event.clientY;
  update();
};
canvas.onlostpointercapture=()=>{pointer=null;update()};
function toggleView(){
  expanded=!expanded;
  document.body.classList.toggle('viewer',expanded);
  select('.tools').hidden=!expanded;
  if(expanded)tools[3].focus({preventScroll:true});
  else select('.primary').focus({preventScroll:true});
  lift=0;
  zoom=1;
  update();
}
const tools=document.querySelectorAll('.tools button');
tools[0].onclick=()=>{zoom=max(.65,zoom/1.15);update()};
tools[1].onclick=()=>{zoom=min(1.75,zoom*1.15);update()};
tools[2].onclick=()=>{zoom=1;lift=0;angle=.57;update()};
tools[3].onclick=select('.primary').onclick=toggleView;
document.onkeydown=event=>{
  if(select('dialog').open || event.ctrlKey || event.metaKey || event.altKey)return;
  if(expanded && event.key==='Escape')toggleView();
  if(!expanded && document.activeElement!==canvas)return;
  if(event.key==='ArrowLeft' || event.key==='ArrowRight'){
    event.preventDefault();
    angle+=event.key==='ArrowLeft'?.2:-.2;
    update(event.repeat);
  }
  if(expanded && event.key==='+')tools[1].click();
  if(expanded && event.key==='-')tools[0].click();
  if(expanded && (event.key==='ArrowUp'||event.key==='ArrowDown')){
    event.preventDefault();
    lift=max(-4,min(4,lift+(event.key==='ArrowUp' ? .5 : -.5)));
    update(event.repeat);
  }
};
select('.about').onclick=()=>select('dialog').showModal();
select('dialog button').onclick=()=>select('dialog').close();
stage?.illuminate(looks[0]);
new ResizeObserver(()=>update()).observe(canvas);
}
