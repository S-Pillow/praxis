// A small 3D renderer on a plain 2D canvas: flat-colored shapes, one sun with soft shadows, darkened corners.
// No WebGL, no libraries, no page code. A classic script, so a page using it also opens straight from disk.
// Y points up. One frame is drawn per call; nothing runs in between.
'use strict';
globalThis.Diorama = (() => {
const {sin,cos,PI,hypot,round,min,max,floor,ceil,abs,sqrt} = Math;
const tau = 2*PI;

// Shape builders. A color is a number such as 0xfa4123, or a material object (see README.md).
function model(seed=1) {
  const triangles = [];
  function random() {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed/4294967296;
  }
  function face(a,b,c,color,d,variation=1) {
    const u=b.map((v,i)=>v-a[i]), v=c.map((n,i)=>n-a[i]);
    const x=u[1]*v[2]-u[2]*v[1], y=u[2]*v[0]-u[0]*v[2], z=u[0]*v[1]-u[1]*v[0];
    const length=hypot(x,y,z);
    if(!length) return;
    const n = [x/length*variation,y/length*variation,z/length*variation];
    triangles.push({a,b,c,color,n});
    if(d) triangles.push({a,b:c,c:d,color,n});
  }
  function ring(x,y,z,r,sides,angle=0,depth=r) {
    return Array.from({length:sides},(_,i)=>{
      const a=angle+tau*i/sides;
      return [x+r*cos(a),y,z+depth*sin(a)];
    });
  }
  function connect(low,high,color) {
    for(let i=0;i<low.length;i++){
      const j=(i+1)%low.length;
      face(low[i],high[i],high[j],color,low[j]);
    }
  }
  function cap(points,color) {
    for(let i=2;i<points.length;i++) face(points[0],points[i],points[i-1],color);
  }
  function cone(x,y,z,r,top,h,color,sides=24,angle=0) {
    const low=ring(x,y,z,r,sides,angle);
    const high=ring(x,y+h,z,top,sides,angle);
    connect(low,high,color);
    cap(high,color);
    cap(low.reverse(),color);
  }
  function box(x,y,z,w,h,d,color,angle=0) {
    const bottom=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>
      [x+(u*w*cos(angle)+v*d*sin(angle))/2,y,z+(v*d*cos(angle)-u*w*sin(angle))/2]);
    const top=bottom.map(([a,b,c])=>[a,b+h,c]);
    connect(bottom,top,color);
    cap(top,color);
    cap(bottom.reverse(),color);
  }
  function rod(a,b,r,color,sides=6) {
    const [dx,dy,dz]=b.map((v,i)=>v-a[i]);
    const len=hypot(dx,dy,dz), flat=hypot(dx,dz);
    if(!flat) return cone(a[0],a[1],a[2],r,r,dy,color,sides);
    const points=Array.from({length:sides},(_,i)=>{
      const c=r*cos(tau*i/sides), s=r*sin(tau*i/sides);
      return [a[0]+c*dz/flat-s*dx*dy/(flat*len),a[1]+s*flat/len,a[2]-c*dx/flat-s*dz*dy/(flat*len)];
    });
    connect(points,points.map(p=>[p[0]+dx,p[1]+dy,p[2]+dz]),color);
  }
  return {triangles,random,face,ring,connect,cap,cone,box,rod};
}

// An orthographic camera circling the point (0, center, 0).
function camera(angle,elevation,scale,width,height,center) {
  const s=sin(angle), c=cos(angle), e=sin(elevation), k=cos(elevation);
  return {s,c,e,k,scale,width,height,center,project([x,y,z]) {
    const f=x*s+z*c;
    return [width*.5+(x*c-z*s)*scale,height*.5+((center-y)*k+f*e)*scale,(y-center)*e+f*k];
  }};
}

// Finds the nearest triangle for every pixel. `points` holds nine numbers per triangle.
function raster(view,points,depth,ids) {
  const {width,height,scale,center,s,c,e,k}=view, halfW=width*.5, halfH=height*.5;
  depth.fill(-100);
  for(let id=0,p=0;p<points.length;id++,p+=9){
    let y=center-points[p+1], f=points[p]*s+points[p+2]*c;
    const ax=halfW+(points[p]*c-points[p+2]*s)*scale, ay=halfH+(y*k+f*e)*scale, az=f*k-y*e;
    y=center-points[p+4]; f=points[p+3]*s+points[p+5]*c;
    const bx=halfW+(points[p+3]*c-points[p+5]*s)*scale, by=halfH+(y*k+f*e)*scale, bz=f*k-y*e;
    y=center-points[p+7]; f=points[p+6]*s+points[p+8]*c;
    const cx=halfW+(points[p+6]*c-points[p+8]*s)*scale, cy=halfH+(y*k+f*e)*scale, cz=f*k-y*e;
    const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay;
    const det=ux*vy-uy*vx;
    if(abs(det)<1e-7)continue;
    const x0=max(0,ceil(min(ax,bx,cx))), x1=min(width-1,floor(max(ax,bx,cx)));
    const y0=max(0,ceil(min(ay,by,cy))), y1=min(height-1,floor(max(ay,by,cy)));
    const du=vy/det,dv=-uy/det;
    for(let y=y0;y<=y1;y++){
      let u=(x0-ax)*du-(y-ay)*vx/det, v=(x0-ax)*dv+(y-ay)*ux/det;
      for(let i=y*width+x0,end=y*width+x1;i<=end;i++,u+=du,v+=dv){
        if(u< -1e-7 || v< -1e-7 || u+v>1.0000001)continue;
        const z=az+u*(bz-az)+v*(cz-az);
        if(z>depth[i]){
          depth[i]=z;
          if(ids) ids[i]=id;
        }
      }
    }
  }
}

const offsets=Array.from({length:16},(_,i)=>[cos(i*2.4),sin(i*2.4)]);

// Draws `triangles` on `canvas`. `reach` is the width of the area the sun covers, in model units.
function stage(canvas,triangles,{reach=20,shadowSize=1200,center=1}={}) {
  const ctx=canvas.getContext('2d');
  if(!ctx) return null;
  const points=new Float64Array(triangles.flatMap(({a,b,c})=>[...a,...b,...c]));
  const shadow=new Float32Array(shadowSize*shadowSize);
  let sun, depth=new Float32Array(0), ids=new Uint32Array(0);

  // Sets the light. Call it when the time of day changes, not for every frame.
  function illuminate({angle,elevation,bright,shade,glow}) {
    sun=camera(angle,elevation,shadowSize/reach,shadowSize,shadowSize,center);
    raster(sun,points,shadow);
    for(const tri of triangles){
      const [x,y,z]=tri.n, material=tri.color;
      const facing=x*sun.s*sun.k+y*sun.e+z*sun.c*sun.k, light=max(0,facing);
      const base=typeof material==='number' ? material : material.color;
      const rgb=[base>>16,(base>>8)&255,base&255];
      const ambient=.57+.18*y+.045*z;
      tri.rgb=rgb.map((v,i)=>v*ambient*shade[i]);
      tri.direct=rgb.map((v,i)=>v*light*.54*bright[i]);
      if(material.glows){
        tri.rgb=glow;
        tri.direct=[0,0,0];
      }
      if(material.sea){
        tri.rgb=material.sea.deep.map((v,i)=>v*shade[i]);
        tri.direct=material.sea.sunlit.map((v,i)=>v*bright[i]*(.85+(light-.8)*.95));
      }
      // How fast the flat face recedes from the sun across the shadow map. Without it, a face nearly in line
      // with the sun falls in and out of its own shadow and shows stripes. The limit only avoids dividing by zero.
      const across=x*sun.c-z*sun.s, down=(x*sun.s+z*sun.c)*sun.e-y*sun.k;
      const steep=(facing<0 ? -1 : 1)/(max(.004,abs(facing))*sun.scale);
      tri.slope=[-across*steep,-down*steep];
    }
  }

  // Draws one frame. `fit` is how many model units must fit across and down. A draft is small and quick, for dragging.
  function draw({angle,elevation,center,fit,zoom=1,draft=false,draftSize=500,maxPixels=2250000}) {
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if(!w || !h || !sun) return null;
    const density=draft ? min(1,draftSize/max(w,h)) : min(2.2,sqrt(maxPixels/(w*h)));
    const width=canvas.width=max(1,round(w*density)), height=canvas.height=max(1,round(h*density));
    const scale=min(width/fit[0],height/fit[1])*zoom;
    const view=camera(angle,elevation,scale,width,height,center);
    const {c,s,e,k}=view;
    const frame=ctx.createImageData(width,height), data=frame.data;
    if(depth.length!==width*height){
      depth=new Float32Array(width*height);
      ids=new Uint32Array(width*height);
    }
    raster(view,points,depth,ids);
    const samples=offsets.map(([dx,dy],i)=>{
      const r=round(scale*(.038+.018*i));
      return [round(dx*r)+round(dy*r)*width,r/scale];
    });
    // Each pixel's place in the model tells whether the sun reaches it and how close its neighbors are.
    for(let j=0;j<height;j++){
      const up=(height*.5-j)/scale;
      for(let i=0;i<width;i++){
        const index=j*width+i, d=depth[index];
        if(d===-100)continue;
        const side=(i-width*.5)/scale, forward=d*k-up*e;
        const x=side*c+forward*s, z=forward*c-side*s, y=up*k+d*e+view.center;
        const tri=triangles[ids[index]];
        const f=x*sun.s+z*sun.c;
        const px=shadowSize*.5+(x*sun.c-z*sun.s)*sun.scale, py=shadowSize*.5+((sun.center-y)*sun.k+f*sun.e)*sun.scale;
        const sx=round(px), sy=round(py), [slopeX,slopeY]=tri.slope;
        const own=(y-sun.center)*sun.e+f*sun.k+.029+(sx-px)*slopeX+(sy-py)*slopeY;
        const pixel=sx+sy*shadowSize;
        let visibility=0;
        for(let dy=-1;dy<=1;dy++){
          for(let dx=-1;dx<=1;dx++) if(shadow[pixel+dy*shadowSize+dx]<=own+dx*slopeX+dy*slopeY)visibility+=1/9;
        }
        let factor=1;
        if(tri.color.fade) factor=tri.color.fade(y);
        else if(!draft){
          for(let n=0;n<samples.length;n++){
            const delta=depth[index+samples[n][0]]-d;
            const radius=samples[n][1];
            if(delta>radius*.6 && delta<1.6)factor-=.047*min(1,(delta/radius-.6))*(1-delta/1.6);
          }
        }
        for(let ch=0;ch<3;ch++){
          data[index*4+ch]=factor*(tri.rgb[ch]+visibility*tri.direct[ch]);
        }
        data[index*4+3]=255;
      }
    }
    ctx.putImageData(frame,0,0);
    return {ctx,view};
  }
  return {illuminate,draw};
}
return {model,stage};
})();
