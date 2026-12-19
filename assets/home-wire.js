// Finding the angle. Eight wire sculptures and a parting wave for jtroll.com.
(() => {
'use strict';
// A drawing is a front elevation. Each group is a move, line or cubic Bézier.
const camera=[
 [0,100],[113,100],[135,100,145,90,145,68],[145,-43],
 [145,-64,135,-74,115,-74],[80,-74],[57,-74,68,-111,39,-111],
 [-30,-111],[-53,-111,-48,-74,-69,-74],[-78,-74],
 [-84,-74,-77,-91,-88,-91],[-111,-91],[-122,-91,-115,-74,-123,-73],
 [-139,-70,-145,-60,-145,-41],[-145,70],[-145,90,-135,100,-115,100],[0,100],
 [44,100,74,61,74,17],[74,-24,41,-57,0,-57],[-41,-57,-72,-24,-72,17],
 [-72,57,-40,86,0,86],[35,86,53,53,53,17],[53,-12,29,-36,0,-36],
 [-30,-36,-52,-12,-52,17],[-52,46,-29,68,0,68],
 [25,68,33,38,33,17],[33,-1,18,-16,0,-16],[-19,-16,-32,-1,-32,17],
 [-32,35,-18,49,0,49]
];
// The narrowing gap between the two fingertips provides the point of focus.
const pinch=[
 [6,162],[-2,129,-19,119,-46,100],[-72,82,-74,53,-94,30],
 [-104,14,-125,5,-141,-19],[-162,-50,-137,-56,-116,-44],
 [-90,-27,-81,-17,-63,-17],[-19,-17,-9,-44,-37,-66],
 [-58,-82,-77,-88,-102,-71],[-121,-60,-145,-58,-149,-72],
 [-153,-86,-125,-111,-101,-124],[-80,-136,-65,-137,-44,-129],
 [-9,-116,23,-102,38,-82],[50,-66,76,-12,54,-4],
 [39,2,24,-14,17,-33],[-3,-77,8,-113,45,-96],
 [73,-83,104,-18,90,3],[79,20,57,6,57,-20],
 [54,-53,77,-75,98,-54],[115,-38,131,8,113,23],
 [101,33,86,16,90,-2],[91,-25,112,-35,127,-16],
 [146,10,129,57,150,94]
];
const pencil=[
 [34,-74],[34,-151],[34,-171,24,-184,5,-184],[-6,-184],
 [-24,-184,-34,-174,-34,-151],[-34,-133],
 [-34,-120,34,-120,34,-133],[34,-144,-34,-144,-34,-132],
 [-34,-107],[-34,-96,34,-96,34,-107],[34,-119,-34,-119,-34,-107],
 [-34,119],[-34,126,-33,129,-29,137],[-12,169],[-7,179,8,179,12,169],[17,159,-18,159,-12,169],[-4,185],[-2,190,2,190,4,185],
 [30,136],[33,130,34,128,34,120],[34,-74],
 [34,-88,12,-88,12,-74],[12,123],[12,141,33,137,33,125],
 [33,113,13,113,9,129],[4,146,-9,146,-12,129],[-16,113,-34,112,-34,124],
 [-34,136,-12,141,-12,123],[-12,-75]
];
// The strap threads back through the case and finishes as the pulse trace.
const watch=[
 [-89,14],[-89,-51],[-89,-80,-72,-98,-43,-98],[42,-98],
 [58,-98,64,-105,62,-121],[57,-164],[55,-181,46,-188,28,-188],
 [-28,-188],[-46,-188,-55,-181,-57,-164],[-62,-121],
 [-64,-105,-58,-98,-42,-98],[43,-98],[72,-98,89,-80,89,-51],
 [89,-43],[89,-30,108,-46,108,-26],[108,-13],
 [108,5,89,-10,89,3],[89,51],[89,80,72,98,43,98],[-42,98],
 [-58,98,-64,105,-62,121],[-57,164],[-55,181,-46,188,-28,188],
 [28,188],[46,188,55,181,57,164],[62,121],
 [64,105,58,98,42,98],[-43,98],[-72,98,-89,80,-89,51],
 [-89,27],[-89,11,-82,4,-67,4],[-47,4],
 [-38,4,-37,-15,-30,-15],[-23,-15,-21,32,-14,32],
 [-7,32,-3,-46,6,-46],[14,-46,17,16,24,16],
 [30,16,31,4,38,4],[58,4]
];
// One side profile, from rear bumper through both tyres and the rooftop lidar.
const car=[
 [-139,1],[-157,1],[-175,1,-184,15,-184,32],[-184,41],
 [-184,58,-173,64,-153,64],[-146,64],
 [-124,64,-143,26,-100,26],[-82,26,-67,41,-67,59],
 [-67,77,-81,92,-100,92],[-119,92,-134,77,-134,59],
 [-134,40,-119,26,-100,26],[-57,26,-77,64,-54,64],[53,64],
 [76,64,56,26,99,26],[118,26,133,41,133,59],
 [133,77,118,92,99,92],[80,92,66,77,66,59],
 [66,40,81,26,99,26],[142,26,122,64,145,64],[155,64],
 [175,64,185,55,184,38],[182,18],[180,-3,166,-12,136,-18],
 [122,-21,112,-22,100,-32],[65,-59,50,-69,16,-69],
 [1,-69,-1,-73,-1,-83],[-1,-99,0,-103,-15,-103],
 [-40,-103],[-54,-103,-54,-99,-54,-85],[-54,-77,-56,-69,-67,-69],
 [-96,-69],[-116,-69,-127,-65,-141,-53],[-165,-27],
 [-175,-17,-177,1,-159,1],[-136,1],[-122,1,-124,-47,-94,-47],
 [5,-47],[39,-47,58,-32,78,-14],[86,-7,85,1,70,1],
 [-58,1],[-78,1,-63,-47,-47,-47],[-31,-47]
];
// A single stroke rounds the speech bubble, then curls into a typing ellipsis.
const chat=[
 [-155,-19],[-155,-88,-89,-139,0,-139],[92,-139,156,-90,156,-15],
 [156,60,88,109,4,109],[-10,109,-24,108,-34,106],
 [-45,104,-51,110,-67,122],[-87,137,-113,146,-126,144],
 [-134,143,-134,139,-128,132],[-112,114,-100,85,-109,76],
 [-134,55,-155,29,-155,-15],[-155,-42,-136,-49,-111,-32],
 [-87,-16,-88,-1,-64,-1],[-43,-1,-43,-33,-62,-33],
 [-82,-33,-82,-1,-60,-1],[0,-1],[21,-1,21,-33,0,-33],
 [-21,-33,-21,-1,0,-1],[60,-1],[82,-1,82,-33,62,-33],
 [42,-33,42,-1,64,-1],[78,-1,88,-7,94,-16]
];
// Two bent binding rings, a page rule and a star for Events.
const calendar=[
 [-134,-39],[-134,-84],[-134,-111,-121,-124,-93,-124],[-86,-124],
 [-63,-124,-59,-91,-74,-91],[-93,-91,-92,-162,-74,-162],
 [-54,-162,-71,-124,-47,-124],[48,-124],
 [72,-124,55,-162,75,-162],[93,-162,94,-91,75,-91],
 [60,-91,64,-124,87,-124],[94,-124],
 [121,-124,134,-111,134,-84],[134,100],[134,126,119,141,93,141],
 [-93,141],[-119,141,-134,126,-134,100],[-134,-33],
 [-134,-52,-129,-57,-112,-57],[117,-57],[140,-57,140,-52,113,-52],
 [20,-52],[4,-52,4,-43,9,-32],[27,7],[73,13],
 [83,14,84,19,77,26],[44,58],[52,101],[54,111,49,114,40,109],
 [0,87],[-40,109],[-49,114,-54,111,-52,101],[-44,58],
 [-77,26],[-84,19,-83,14,-73,13],[-27,7],[-7,-35],
 [-2,-46,3,-46,9,-32]
];
// The back rim peeks around the edge of a tilted coin.
const coin=[
 [65,-60],[54,-74,37,-81,15,-81],[-49,-81,-58,-11,15,0],
 [88,11,78,81,15,81],[-7,81,-27,72,-37,58],
 [-27,72,-7,81,8,81],[14,81,15,84,15,94],[15,166],
 [-61,166,-124,92,-124,0],[-124,-92,-61,-166,15,-166],[-15,-166],
 [-91,-166,-154,-92,-154,0],[-154,92,-91,166,-15,166],[15,166],
 [91,166,154,92,154,0],[154,-92,91,-166,15,-166],
 [15,-90],[15,111]
];
const hand=[
 [-42,135],[-42,98,-70,95,-87,63],[-99,40,-116,10,-126,-6],
 [-139,-29,-117,-43,-96,-23],[-85,-12,-76,3,-67,9],
 [-60,14,-55,13,-58,2],[-69,-41,-91,-96,-83,-107],
 [-74,-121,-56,-116,-50,-97],[-40,-66,-32,-32,-27,-32],
 [-22,-31,-29,-89,-29,-118],[-29,-147,0,-148,4,-120],
 [7,-94,11,-36,16,-36],[23,-36,25,-88,31,-108],
 [39,-132,64,-124,62,-100],[58,-68,44,-18,51,-17],
 [57,-16,70,-57,83,-72],[98,-89,120,-76,110,-53],
 [100,-25,88,8,83,33],[74,86,45,99,46,135]
];
const rad=Math.PI/180;
const clamp=t=>Math.max(0,Math.min(1,t));
function ease(t){t=clamp(t); return t*t*t*(10+t*(6*t-15))}
function sample(curve) {
 const list=[[...curve[0],0]];
 let s=0;
 for(let line of curve.slice(1)){
   const [a,b]=list.at(-1),[c,d,e,f,g,h]=line;
   const n=line.length===2?1:96;
   for(let j=1;j<=n;j++){
    let t=j/n,u=1-t,x=c,y=d;
    if(n>1){
     x=u*u*u*a+3*u*t*(u*c+t*e)+t*t*t*g;
     y=u*u*u*b+3*u*t*(u*d+t*f)+t*t*t*h;
    }
    const prev=list.at(-1);
    s+=Math.hypot(x-prev[0],y-prev[1]);
    list.push([x,y,s]);
   }
 }
 return {list,s};
}
// Depth is a smooth function of arc length, frozen before the sculpture turns.
function build(curve,tilt,scale,phase,period,amp,pose){
 const {list,s}=sample(curve),points=[],a=tilt*rad,C=Math.cos(a),S=Math.sin(a);
 const count=Math.ceil(s/1.5);
 for(let j=0,k=1;j<=count;j++){
   let l=j*s/count;
   while(k<list.length-1&&list[k][2]<l) k++;
   const [x0,y0,s0]=list[k-1],[x1,y1,s1]=list[k],t=(l-s0)/(s1-s0);
   let x=scale*(x0+(x1-x0)*t),y=scale*(y0+(y1-y0)*t);
   const z=amp*(Math.sin(2*Math.PI*l/period+phase)+.15*Math.sin(2*Math.PI*l/192+phase))*Math.max(12,141-.0038*(x*x+y*y)/(scale*scale));
   points.push([C*x-S*y,C*y+S*x,z]);
 }
 return {points,pose};
}

const sculptures=[
 build(pinch,1,1.08,1.46549,209.81346,1.1,[77.01902, 44.25023, 21.75859]),
 build(chat,-6,1.045,1.2196,274.49915,1.1,[60.7982, 41.19899, 22.68717]),
 build(calendar,5,.993,2.36184,308.95898,1.07,[47.87668, -39.39497, -65.56111]),
 build(pencil,39,1.047,4.01463,346.4848,1.13,[-44.76944, 38.73344, -59.49158]),
 build(watch,12,1.012,4.82870,301.27323,1.1,[-50.46397, 46.36478, 37.79528]),
 build(car,0,1.015,0.2078,300.06976,1.08,[47.87668, -39.39497, -65.56111]),
 build(coin,13,1.05,2.73401,281.60268,1.08,[40.12036, 66.41644, -37.76913]),
 build(camera,0,1.104,.3820485,264.521,1.104,[68.8,57.2,33])
];
const names=['Pinch','Chat bubble','Events calendar','Pencil','Smartwatch','Autonomous car','SoFi coin','Camera'];
const waveIndex=sculptures.length;
const models=[...sculptures,build(hand,-8,1.18,4.3,274,.75,[45,58,22])];
function rotation(a,b,c){
 const x=a*rad,y=b*rad,z=c*rad;
 const A=Math.cos(x),B=Math.sin(x),C=Math.cos(y),D=Math.sin(y),E=Math.cos(z),F=Math.sin(z);
 return [E*C,E*D*B-F*A,E*D*A+F*B, F*C,F*D*B+E*A,F*D*A-E*B, -D,C*B,C*A];
}
function spin(points,m){
 return points.map(([x,y,z])=>[m[0]*x+m[1]*y+m[2]*z,m[3]*x+m[4]*y+m[5]*z,m[6]*x+m[7]*y+m[8]*z]);
}

const sin=Math.sin,PI=Math.PI;
const knots=models.map(m=>spin(m.points,rotation(...m.pose)));
function turn(index,amount,back=false){
 if(amount<=0)return knots[index];
 if(amount>=1)return models[index].points;
 const {pose,points}=models[index],k=1-amount,bend=sin(PI*amount);
 const arc=back?[-15,12,9]:[6,-7,-9];
 const angles=pose.map((v,i)=>v*k+arc[i]*bend);
 return spin(points,rotation(...angles));
}
function distance(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])}
function lead(p,q,length){
 const s=length/distance(p,q);
 return p.map((v,i)=>v+s*(v-q[i]));
}
function curve(a,b,c,d,t){
 let u=1-t;
 return a.map((v,i)=>u*u*u*v+3*u*t*(u*b[i]+t*c[i])+t*t*t*d[i]);
}
// Join the old tail to the new head with matching tangents. Slide a moving
// window over the joined strand, measuring in arc length for constant feed.
const paths=new Map();
function join(from,to){
 const key=knots.length*from+to;
 if(paths.has(key))return paths.get(key);
 const src=knots[from],dst=knots[to];
 const a=src.at(-1),b=lead(a,src.at(-4),105),d=dst[0],c=lead(d,dst[3],103);
 const path=src.slice();
 for(let i=1;i<140;i++)path.push(curve(a,b,c,d,i/140));
 const start=path.length;
 path.push(...dst);
 const lengths=[0];
 for(let i=1;i<path.length;i++)lengths.push(lengths.at(-1)+distance(path[i-1],path[i]));
 const track={path,lengths,start,end:src.length-1};
 paths.set(key,track);
 return track;
}
function marker(track,value){
 const {path,lengths}=track;
 let a=0,b=lengths.length-1;
 while(a+1<b){const c=(a+b)>>1;if(lengths[c]<value)a=c;else b=c}
 let t=(value-lengths[a])/(lengths[b]-lengths[a]);
 return [b,path[a].map((v,j)=>v+t*(path[b][j]-v))];
}
function feed(i,j,t){
 const track=join(i,j),{lengths,start,end}=track;
 const [l,p]=marker(track,t*lengths[start]);
 const [r,q]=marker(track,lengths[end]+t*(lengths.at(-1)-lengths[end]));
 return [p,...track.path.slice(l,r),q];
}
// Draw the last part of the curve into the depth of the disc.
function retract(ps,v){
 if(v<=0)return ps;
 if(v>=1)return [];
 const out=[],start=Math.floor(v*ps.length);
 for(let j=start;j<ps.length;j++){
  const [x,y,z]=ps[j],u=(j-start)/ps.length;
  const h=1-ease(v)*.68;
  const f=ease((u+.215*Math.max(0,1-5*v))/.215);
  const a=(1-f)*1.35+ease(v)*.55;
  out.push([(x*Math.cos(a)-y*sin(a))*h*f,(y*Math.cos(a)+x*sin(a))*h*f,z*h*f-150*(1-f)]);
 }
 return out;
}
function goodbye(t){
 let k=ease(t/1.75);
 let phase=clamp((t-1.64)/2.55);
 let wave=sin(4*PI*phase)*sin(PI*phase)**1.4;
 let ps=turn(waveIndex,k);
 if(t<1.24)ps=retract(ps,1-ease(t/1.24));
 const angle=wave*.177;
 const c=Math.cos(angle),s=sin(angle);
 return ps.map(([x,y,z])=>[x*c-(y-124)*s,x*s+(y-124)*c+124,z]);
}

// Orthographic tube renderer. Shade only the visible wire, using an analytic
// capsule intersection for each segment. All buffers are reused between frames.
const sat=x=>x<0?0:x>1?1:x;
function lightTable(){
 const out=new Float32Array(256*256*3);
 for(let i=0;i<65536;i++){
  let x=((i&255)-127.5)/127.5,y=((i>>8)-127.5)/127.5;
  let z=Math.sqrt(Math.max(0,1-x*x-y*y));
  const key=sat(.42+.58*(-.454*x-.714*y+.54*z));
  const strip=sat(-.28*x-.44*y+.853*z);
  const edge=sat(.81*x+.54*y+.23*z);
  out[3*i]=.425+.54*key+.055*z;
  out[3*i+1]=strip**35+.11*strip**6;
  out[3*i+2]=edge**7+.18*(1-z)**2;
 }
 return out
}
const lut=lightTable();
class Enamel{
 constructor(canvas,r=3.65){
  this.radius=r;this.canvas=canvas;
  this.ctx=canvas.getContext('2d');
  this.layer=document.createElement('canvas');
 }
 resize(size){
  if(this.size===size)return;
  this.size=size;
  this.canvas.width=this.canvas.height=this.layer.width=this.layer.height=size;
  this.g=this.layer.getContext('2d');
  this.image=this.g.createImageData(size,size);
  this.z=new Float32Array(size*size).fill(-1e4);
  this.normal=new Uint16Array(size*size);
  this.elements=new Uint32Array(size*size);
  this.n=0;
 }
 draw(ps,dark,thickness=1){
  const w=this.size,s=w/500,r=this.radius*thickness*s,rr=(r+.68)**2;
  const {z,normal,elements:ids,image,ctx,g}=this,rgba=image.data;
  for(let j=0;j<this.n;j++){
   const b=ids[j];z[b]=-1e4;rgba[b*4+3]=0;
  }
  let n=0;
  for(let k=1;k<ps.length;k++){
   const p=ps[k-1],q=ps[k];
   const ax=(250+p[0])*s,ay=(250+p[1])*s,az=p[2]*s;
   const dx=(q[0]-p[0])*s,dy=(q[1]-p[1])*s,dz=(q[2]-p[2])*s;
   const len=Math.sqrt(dx*dx+dy*dy)+1e-8,tx=dx/len,ty=dy/len;
   const slope=dz/Math.sqrt(len*len+dz*dz);
   const x0=Math.max(0,Math.floor(ax+Math.min(0,dx)-r-.7));
   const x1=Math.min(w-1,Math.ceil(ax+Math.max(0,dx)+r+.7));
   const y0=Math.max(0,Math.floor(ay+Math.min(0,dy)-r-.7));
   const y1=Math.min(w-1,Math.ceil(ay+Math.max(0,dy)+r+.7));
   for(let j=y0;j<=y1;j++){
    let v=j-ay;
    for(let i=x0;i<=x1;i++){
     let u=i-ax,forward=u*tx+v*ty,side=v*tx-u*ty;
     let d=forward<0?forward:forward>len?forward-len:0;
     let t2=side*side+d*d;
     if(t2>rr)continue;
     const idx=j*w+i,alpha=4*idx+3;
     const cov=sat(r+.6-Math.sqrt(t2));
     if(cov<.002)continue;
     let t=sat((forward+slope*Math.sqrt(Math.max(0,r*r-side*side)))/len);
     let x=u-dx*t,y=v-dy*t;
     let h=az+dz*t+Math.sqrt(Math.max(0,r*r-x*x-y*y));
     if(z[idx]===-1e4)ids[n++]=idx;
     if(h>z[idx]){
      z[idx]=h;
      normal[idx]=(sat(.5+.5*x/r)*255+.5|0)+((sat(.5+.5*y/r)*255+.5|0)<<8);
     }
     if(rgba[alpha]<cov*255)rgba[alpha]=cov*255;
    }
   }
  }
  this.n=n;
  const offsets=[1,2,3.5,5,8,12,17,23,31].map(d=>Math.round(d*s*.64)+w*Math.round(d*s));
  for(let i=0;i<n;i++){
   let idx=ids[i],h=z[idx],a=normal[idx]*3;
   const depth=sat(.5+.0027*h/s);
   let shadow=0;
   for(let j=0;j<offsets.length;j++){
    let diff=z[idx-offsets[j]]-h;
    if(diff>r*1.9){
     shadow=Math.max(shadow,sat((diff-r*1.9)/(5*s))*(1-j*.103));
    }
   }
   const gloss=lut[a+1]*(1-shadow),bounce=lut[a+2];
   const lum=lut[a]*(.83+.17*depth)*(1-.39*shadow);
   const red=dark?246:211,green=dark?91:19,blue=dark?107:39;
   const b=idx*4;
   rgba[b]=red*lum+12+30*depth+66*gloss+77*bounce;
   rgba[b+1]=green*lum+13+4*depth+86*gloss+21*bounce;
   rgba[b+2]=blue*lum+13+2*depth+78*gloss+16*bounce;
  }
  ctx.clearRect(0,0,w,w);
  if(n===0)return;
  g.putImageData(image,0,0);
  ctx.save();
  // Two independent passes so the penumbra doesn't shadow the contact pass.
  const shadow=(x,y,blur,alpha)=>{
   ctx.shadowColor=dark?'rgba(0,0,0,'+alpha+')':'rgba(9,24,38,'+alpha+')';
   ctx.shadowOffsetX=w*2+x*s;ctx.shadowOffsetY=y*s;ctx.shadowBlur=blur*s;
   ctx.drawImage(this.layer,-2*w,0);
  };
  shadow(6,16,23,dark?.5:.205);
  shadow(1,3.2,6,dark?.46:.117);
  ctx.restore();
  ctx.drawImage(this.layer,0,0);
 }
}

const $=s=>document.querySelector(s);
const stage=$('#wire-stage'),foot=$('#wire-wave'),pause=$('#wire-pause');
if(!stage||!foot||!pause)return;
const count=names.length;
const hero=new Enamel(stage.firstElementChild);
const end=new Enamel(foot.firstElementChild,5.3);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const root=document.documentElement;
let dark=root.dataset.theme==='dark',paused=reduced.matches;
let index=0,target=0,phase=paused?'hold':'rise',time=0,fast=false,queued=null;
let backArc=false;
let x=0,y=0,tx=0,ty=0,grip=null,dragged=false,attract=0;
let onScreen=false,atFoot=false,wave=0,exit=0;
let pending=0,alarm=0,prev=0,lastPose='',lastWave=-1,dirty=true;
const duration={rise:4.45,hold:4.4,return:3.65,feed:2.45};
function schedule(){
 if(pending||document.hidden)return;
 clearTimeout(alarm);alarm=0;
 pending=requestAnimationFrame(tick);
}
function refresh(){
 dirty=true;schedule();
}
function label(){
 pause.setAttribute('aria-pressed',paused);
 pause.title=paused?'Play animation':'Pause animation';
 pause.setAttribute('aria-label',pause.title);
 const name=names[index];
 stage.setAttribute('aria-label',phase==='hold'?name+'. Drag to turn or tap for the next sculpture.':'Drag to turn the wire or tap to reveal the shape.');
}
function change(next,carry=0){
 phase=next;time=carry;label();
}
function step(dt){
 time+=dt*(fast?{rise:3.55,hold:1,return:3.6,feed:1.8}[phase]:1);
 if(time<duration[phase])return;
 const over=time-duration[phase];
 switch(phase){
  case 'rise':fast=false;change('hold');break;
  case 'hold':backArc=true;target=(index+1)%count;change('return',over);break;
  case 'return':change('feed',over);break;
  case 'feed':
   backArc=false;index=target;
   if(queued!==null&&queued!==index){
    target=queued;queued=null;change('feed');
   }else{queued=null;change('rise',over)}
 }
}
function choose(i){
 // A selection takes precedence over a partially completed scroll exit.
 if(exit>0||stage.getBoundingClientRect().top<-12){
  stage.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
 }
 if(paused){
  index=target=i;queued=null;fast=false;change('hold');refresh();return;
 }
 fast=true;
 if(phase==='feed'){queued=i}
 else if(i===index){
  target=index;
  if(phase==='return')change('rise',(1-time/duration.return)*duration.rise);
  if(phase==='hold'){fast=false;time=0}
 }else{
  target=i;
  if(phase==='rise')change('return',(1-time/duration.rise)*duration.return);
  if(phase==='hold'){backArc=true;change('return')}
 }
 label();schedule();
}
function display(){
 const t=ease(time/duration[phase]);
 const a=phase==='rise'?t:phase==='hold'?1:phase==='return'?1-t:0;
 const key=[index,target,phase,backArc,dark,hero.size,a,phase==='feed'?t:0,x,y,exit].join('/');
 if(!dirty&&key===lastPose)return;
 lastPose=key;
 let ps=phase==='feed'?feed(index,target,t):turn(index,a*(1-ease(exit*1.85)),backArc);
 if(x||y)ps=spin(ps,rotation(y,x,0));
 if(exit>0)ps=retract(ps,ease((exit-.24)/.76));
 hero.draw(ps,dark,1-ease((exit-.76)/.24));
}
function tick(stamp){
 pending=0;
 const dt=prev?Math.min(.1,(stamp-prev)/1000):0;
 prev=stamp;
 let moving=false;
 if(onScreen&&exit<1){
  if(!grip){
   attract-=dt;
   if(attract<=0)tx=ty=0;
  }
  const gain=1-Math.exp(-dt*(grip?27:7.8));
  x+=gain*(tx-x);y+=gain*(ty-y);
  if(Math.abs(x-tx)<.008)x=tx;
  if(Math.abs(y-ty)<.008)y=ty;
  if(!paused&&!grip&&exit===0)step(dt);
  display();
  moving=x!==tx||y!==ty||(!grip&&attract>0)||(!paused&&!grip&&exit===0&&phase!=='hold');
 }else if(exit>=1&&lastPose!=='away'){
  hero.draw([],dark);lastPose='away';
 }
 if(atFoot){
  if(!paused&&wave<4.25)wave=Math.min(4.25,wave+dt);
  const pose=paused&&wave===0?4.25:wave;
  if(dirty||pose!==lastWave){
   end.draw(goodbye(pose),dark);
   lastWave=pose;
  }
  moving||=!paused&&wave<4.25;
 }
 dirty=false;
 if(moving)schedule();
 else if(onScreen&&!paused&&!grip&&exit===0&&phase==='hold'){
  const left=Math.max(0,(duration.hold-time)*1000);
  alarm=setTimeout(()=>{if(phase==='hold'&&!paused)time=duration.hold;prev=0;schedule()},left);
 }else prev=0;
}
function viewport(){
 const r=stage.getBoundingClientRect(),f=foot.getBoundingClientRect();
 onScreen=r.bottom>-.17*r.width&&r.top<innerHeight+.17*r.width;
 const retreat=clamp((-r.top-.04*r.width)/(.51*r.width));
 exit=paused?0:retreat;
 const visible=f.top<innerHeight-f.width*.15&&f.bottom>0;
 if(visible&&!atFoot){wave=0;lastWave=-1}
 atFoot=visible;
 schedule();
}
function resize(){
 for(const [element,paint] of [[stage,hero],[foot,end]]){
  const span=element.clientWidth*1.36;
  paint.resize(Math.min(paint===hero?780:430,Math.ceil(span*Math.min(2.25,Math.max(1.45,devicePixelRatio)))));
 }
 viewport();refresh();
}
function setPaused(v){
 paused=v;
 if(reduced.matches&&v){index=target;queued=null;fast=false;change('hold');wave=4.25}
 prev=0;label();viewport();refresh();
}
pause.onclick=()=>setPaused(!paused);
new MutationObserver(()=>{
 dark=root.dataset.theme==='dark';
 refresh();
}).observe(root,{attributes:true,attributeFilter:['data-theme']});
reduced.onchange=()=>setPaused(reduced.matches);
stage.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 dragged=false;
 grip={id:e.pointerId,startX:e.clientX,startY:e.clientY,x,y};
 stage.setPointerCapture(e.pointerId);schedule();
};
stage.onpointermove=e=>{
 if(!e.isPrimary)return;
 const b=stage.getBoundingClientRect();
 if(grip){
  const dx=e.clientX-grip.startX,dy=e.clientY-grip.startY;
  if(!dragged&&Math.hypot(dx,dy)<4)return;
  dragged=true;
  tx=grip.x+dx/b.width*178;
  ty=grip.y-dy/b.width*145;
 }else if(!paused&&e.pointerType!=='touch'){
  tx=13*((e.clientX-b.left)/b.width-.5);
  ty=-10*((e.clientY-b.top)/b.height-.5);
  attract=.57;
 }else return;
 schedule();
};
function release(){
 if(!grip)return;
 if(dragged&&phase==="hold")time=0;
 grip=null;attract=0;tx=ty=0;schedule();
}
stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=release;
stage.onpointerleave=()=>{if(!grip){attract=0;tx=ty=0;schedule()}};
stage.onclick=e=>{
 if(dragged&&e.detail){dragged=false;return}
 choose(phase==='rise'?index:phase==='hold'?(index+1)%count:target);
};
stage.onkeydown=e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault();e.stopPropagation();choose(((queued??target)+(e.key==='ArrowRight'?1:count-1))%count);
 }
};
foot.onclick=()=>{
 if(paused){wave=wave===4.25?2.52:4.25}
 else wave=1.75;
 refresh();
};
document.addEventListener('visibilitychange',()=>{
 cancelAnimationFrame(pending);pending=prev=0;clearTimeout(alarm);
 if(!document.hidden)viewport();
});
window.addEventListener('resize',resize);
window.addEventListener('pageshow',viewport);
if('ResizeObserver' in window){
 const observer=new ResizeObserver(viewport);
 observer.observe(document.body);
}
window.addEventListener('scroll',viewport,{passive:true});
label();resize();
})();
