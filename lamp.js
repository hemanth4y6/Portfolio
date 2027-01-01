
(()=>{
const root=document.getElementById('hr-blue-lamp'),TAU=2*Math.PI,{cos,sin,sqrt,min,max,abs}=Math;
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,t)=>a.map(x=>x*t);
const unit=a=>mul(a,1/(Math.hypot(...a)||1)), cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
function turn([x,y,z],a,b,c=0){
 const X=x*cos(a)+z*sin(a),Z=z*cos(a)-x*sin(a),Y=y*cos(b)-Z*sin(b);
 return [X*cos(c)-Y*sin(c),X*sin(c)+Y*cos(c),y*sin(b)+Z*cos(b)]
}
const axisX=[1,0,0],axisY=[0,1,0],axisZ=[0,0,1],zero=[0,0,0];
function build(){
 const vertices=[],faces=[];
 function mesh(n,m,point,mat){
  const off=vertices.length/6;
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const a=i/n,b=j/m,p=point(a,b),
   u=sub(point(a+.00003,b),point(a-.00003,b)),v=sub(point(a,b+.00003),point(a,b-.00003));
   vertices.push(...p,...unit(cross(u,v)));
   if(i*j){const h=off+j*(n+1)+i;faces.push(h-n-2,h-n-1,h,mat,h-n-2,h,h-1,mat)}
  }
 }
 function sphere(p,r,mat){
  mesh(r>.2?60:22,r>.2?36:14,(u,v)=>add(p,mul([cos(TAU*u)*sin(Math.PI*v),cos(Math.PI*v),sin(TAU*u)*sin(Math.PI*v)],r)),mat)
 }
 function lathe(o,axis,profile,mat,n=40,arc=TAU,start=0){
  let x=unit(cross(axis,abs(axis[1])<.95?axisY:axisX)),y=cross(axis,x);
  for(let i=1;i<profile.length;i++){
   const [a,r]=profile[i-1],[b,s,c]=profile[i];
   mesh(n,1,(u,v)=>add(o,add(mul(axis,a+(b-a)*v),mul(add(mul(x,cos(start+arc*u)),mul(y,sin(start+arc*u))),r+(s-r)*v))),c??mat)
  }
 }
 function rod(a,b,r,mat,n=14){
  const h=Math.hypot(...sub(b,a));lathe(a,unit(sub(b,a)),[[0,.00001],[0,r],[h,r],[h,.00001]],mat,n)
 }
 {
  // Lamp arms and pivot hardware share the same joints in every projection.
  const base=[.045,-1.23,0],foot=[.045,-.91,0],elbow=[-.9,.145,0],top=[.335,1.03,0];
  lathe(base,axisY,[[0,.001],[0,.52],[.025,.56,1],[.05,.57],[.129,.56],[.161,.535],[.185,.48],[.195,.13],[.215,.115],[.31,.105],[.31,.001]],3,76);
  lathe(base,axisY,[[.034,.568],[.056,.572]],0,72);
  for(const [p,q] of [[foot,elbow],[elbow,top]]){
   const d=unit(sub(q,p)),n=cross(d,axisZ);
   for(const s of [-1,1]){
    const delta=mul(n,s*.068);
    rod(add(p,delta),add(q,delta),.034,3);
    const start=add(add(p,delta),mul(d,.16)),end=add(add(q,delta),mul(d,-.16));
    rod(add(start,[0,0,.029]),add(end,[0,0,.029]),.006,0,7)
   }
   for(const frac of [.1,.89]){
    const center=add(p,mul(sub(q,p),frac));
    rod(add(center,mul(n,-.09)),add(center,mul(n,.09)),.02,1)
   }
   const o=add(p,mul(d,.19));
   mesh(245,6,(u,v)=>add(add(o,mul(d,.53*u+.008*sin(v*TAU))),mul(add(mul(n,cos(u*TAU*22)),mul(axisZ,sin(u*TAU*22))),.032+.008*cos(v*TAU))),0)
  }
  [foot,elbow,top].forEach(p=>{
   lathe(p,axisZ,[[-.101,.001],[-.101,.09],[-.088,.105],[.088,.105],[.101,.09],[.101,.001]],3,36);
   for(const s of [-1,1])lathe(p,mul(axisZ,s),[[.101,.061],[.12,.061],[.126,.049],[.126,.001]],0,20)
  });
  const head=[.604,.967,.025],direction=unit([.61,-.77,.25]);
  rod(top,head,.054,1);
  lathe(head,direction,[[-.23,.001],[-.23,.05],[-.166,.056],[-.16,.112],[-.14,.141],[.087,.143],[.11,.177],[.145,.2],[.476,.408],[.52,.418],[.53,.405],[.51,.388,4],[.145,.16,4],[.14,.001,4]],3,68);
  lathe(head,direction,[[.5,.418],[.518,.422]],0,70);
  sphere(add(head,mul(direction,.355)),.16,5);
  for(let i=0;i<14;i++)lathe(head,direction,[[-.105,.144],[-.015,.145]],1,2,.105,i*TAU/14);
 }
 return {v:new Float32Array(vertices),f:new Uint32Array(faces),p:new Float32Array(vertices.length)}
}
// Analytic studio reflections stored in view-space normal maps.
const maps=[];
function paint(id){
 const table=new Uint32Array(256*256);
 const g=(x,w)=>Math.exp(-x*x/(w*w)),clip=x=>min(255,max(0,x))|0;
 for(let j=0;j<256;j++)for(let i=0;i<256;i++){
  const x=(i-127.5)/127.5,y=(j-127.5)/127.5,z=sqrt(max(0,1-x*x-y*y));
  const a=2*x*z,b=2*y*z,c=2*z*z-1;
  const rim=(1-z)**3,lit=max(0,-.42*x+.78*y+.44*z);
  const key=g(a+.46,.36)*g(b-.61,.24)*max(0,c+.48),edge=g(a-.84,.09)*g(b-.08,.63);
  const strip=g(a+.63+.31*b,.08)*g(b-.11,.75)*max(0,c+.36);
  let r,h,l;
  if(id<2){
   let f=b+.21*a+.12*c;
   let metal=77+87*Math.tanh(f*6)+96*g(f+.66,.31)+70*g(f-.51,.28)+90*g(f+.29,.048)+62*g(f-.12,.031)+120*edge+95*strip+100*key-106*g(a-.25,.21)*max(0,b);
   metal=metal*(1-.48*rim)+rim*47;
   if(id===1)metal=16+metal*.18+60*strip+95*key+46*edge;
   r=metal*.963+11*max(0,-b);h=metal*.99+4;l=metal*1.045+8*max(0,b)
  }else if(id===4||id===5){
   r=id===4?191+60*lit:244;h=id===4?220+30*lit:253;l=255
  }else{
   const f=.14+.78*lit+.15*max(0,x)+.12*max(0,-y)+rim*.21;
   const gloss=111*key+53*strip+99*edge+75*rim+50*g(b-.72+.12*a,.1)*max(0,c);
   r=5+21*f+gloss*.96;h=12+65*f*f+gloss*1.16;l=58+200*f+gloss*.91;
  }
  table[j*256+i]=(255<<24)|(clip(l)<<16)|(clip(h)<<8)|clip(r)
 }
 return table
}
for(let i=0;i<6;i++)maps.push(paint(i));
function raster(model,yaw,pitch,side,img,depth,split,on){
 const {v,f,p}=model,buf=new Uint32Array(img.data.buffer),scale=side/3.1;
 depth.fill(-10000);buf.fill(0);
 const a=cos(yaw),b=sin(yaw),c=cos(pitch),d=sin(pitch);
 for(let i=0;i<v.length;i+=6){
  let x=v[i],y=v[i+1],z=v[i+2],t=a*z-b*x;
  p[i]=side*.5+scale*(a*x+b*z);p[i+1]=side*.497-scale*(c*y-d*t);p[i+2]=scale*(d*y+c*t);
  x=v[i+3];y=v[i+4];z=v[i+5];t=a*z-b*x;
  p[i+3]=a*x+b*z;p[i+4]=c*y-d*t;p[i+5]=d*y+c*t
 }
 for(let n=0;n<f.length;n+=4){
  const A=f[n]*6,B=f[n+1]*6,C=f[n+2]*6,mat=f[n+3];
  const color=maps[!on&&(mat===4||mat===5)?0:mat];
  const x=p[A],y=p[A+1],z=p[A+2],u=p[B]-x,vv=p[B+1]-y,s=p[C]-x,t=p[C+1]-y,D=u*t-s*vv;
  if(abs(D)<.0001)continue;
  const x0=max(0,Math.ceil(x+min(0,u,s))),x1=min(side-1,Math.floor(x+max(0,u,s)));
  const y0=max(0,Math.ceil(y+min(0,vv,t))),y1=min(side-1,Math.floor(y+max(0,vv,t)));
  for(let Y=y0;Y<=y1;Y++){
   let I=(t*(x0-x)-s*(Y-y))/D,J=(u*(Y-y)-vv*(x0-x))/D;
   for(let X=x0;X<=x1;X++,I+=t/D,J-=vv/D){
    if(I<-.00001||J<-.00001||I+J>1.00001)continue;
    const ix=Y*side+X,K=1-I-J,Z=z*K+p[B+2]*I+p[C+2]*J;
    if(Z<=depth[ix])continue;
    depth[ix]=Z;
    const nx=p[A+3]*K+p[B+3]*I+p[C+3]*J,ny=p[A+4]*K+p[B+4]*I+p[C+4]*J,nz=p[A+5]*K+p[B+5]*I+p[C+5]*J;
    const inv=(nz<0?-127:127)/sqrt(nx*nx+ny*ny+nz*nz+.0000001);
    let mx=nx*inv,my=ny*inv;
    const tint=color[((127.99+my)|0)*256+((127.99+mx)|0)];
    if(!on&&mat===3)buf[ix]=0xff000000|(((tint&0xfefefe)>>>1)+((tint&0xfcfcfc)>>>2));
    else buf[ix]=tint
   }
  }
 }
 const reach=side*.04|0;
 for(let y=1;y<side-1;y++)for(let x=1;x<side-1;x++){
  const i=y*side+x,z=depth[i];if(z===-10000&&buf[i]===0)continue;
  if(x<side*split/100){
   const edge=max(abs(z-depth[i+1]),abs(z-depth[i-1]),abs(z-depth[i+side]),abs(z-depth[i-side]))>side*.008;
   const hatch=(x+2*y)%max(5,side*.017|0)===0;
   buf[i]=on?(edge?0xffb74511:hatch?0xffe0a86a:0xfffff1df):(edge?0xffffd9a8:hatch?0xffad7645:0xff52260f);
  }else if(z!==-10000){
   let occ=0;
   for(let step=3;step<=reach;step=step*3){
    for(let t=0;t<4;t++){
     const dz=depth[i+(t<2?step:step*side)*(t%2?1:-1)]-z;
     if(dz>step*1.5&&dz<side*.41)occ+=.05*(1-dz/(side*.45))
    }
   }
   if(occ){
    const j=i*4,q=1-occ;img.data[j]*=q;img.data[j+1]*=q;img.data[j+2]*=q
   }
  }
 }
}
const q=s=>root.querySelector(s),canvas=q('canvas'),ctx=canvas.getContext('2d'),slider=q('.divider'),light=q('.switch'),seam=q('.seam');
const sketch=q('.sketch'),final=q('.final'),floor=q('.floor'),stage=q('.stage');
const motion=window.portfolioMotion||matchMedia('(prefers-reduced-motion: reduce)');
const splitKey='hemanth.portfolio.split';
const defaultSplit=Number(slider.defaultValue);
function readSplit(){
 try{
  const saved=localStorage.getItem(splitKey);
  const value=Number(saved);
  if(saved?.trim()&&Number.isInteger(value)&&value>=0&&value<=100)return value;
 }catch{ /* Storage is optional. */ }
 return defaultSplit;
}
const poseKey='hemanth.portfolio.lampPose';
function readPose(){
 try{
  const p=JSON.parse(localStorage.getItem(poseKey));
  if(Number.isFinite(p?.yaw)&&Number.isFinite(p.pitch)&&abs(p.pitch)<=.72)return p;
 }catch{ /* Ignore unavailable or invalid saved data. */ }
 return {yaw:-.25,pitch:.19};
}
const pose=readPose();
const state={yaw:pose.yaw,pitch:pose.pitch,split:readSplit(),on:!document.documentElement.classList.contains('dim'),speed:1};
if(!ctx)return;
function savePose(){
 try{
  localStorage.setItem(poseKey,JSON.stringify({yaw:state.yaw,pitch:state.pitch,scrollY}));
 }catch{ /* Continue to render normally without storage. */ }
}
// Capture idle rotation at the last visible frame without writing on every frame.
window.addEventListener('pagehide',savePose);
document.addEventListener('visibilitychange',()=>{if(document.hidden)savePose()});
const model=build();
let frame, depth, drag=null, last=0, raf=0, dirty=true, inView=true, hovering=false, focusPause=false, moving=false, suppressClick=false;
let splitGoal=state.split, wantedPitch=state.pitch, width=stage.clientWidth, priorSplit=-1;
const visible=()=>inView && !document.hidden;
const rotates=()=>visible() && state.on && !motion.matches && !hovering && !focusPause && !drag;

function construction(size,cut){
 if(!cut)return;
 const project=point=>{
  const [x,y]=turn(point,state.yaw,state.pitch);
  return [.5+x/3.1,.497-y/3.1]
 };
 const base=project([.045,-1.23,0]),foot=project([.045,-.91,0]),elbow=project([-.9,.145,0]),top=project([.335,1.03,0]);
 ctx.save();ctx.scale(size,size);ctx.beginPath();ctx.rect(0,0,cut,1);ctx.clip();
 ctx.lineWidth=.00165;ctx.strokeStyle=state.on?'rgba(22,72,184,.56)':'rgba(144,188,255,.58)';
 function line(a,b){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()}
 for(const [x,y] of [foot,elbow,top]){
  line([x-.113,y],[x+.11,y]);line([x,y-.095],[x,y+.105]);
  ctx.beginPath();ctx.arc(x,y,.05,0,TAU);ctx.stroke()
 }
 line([base[0]-.33,base[1]],[base[0]+.32,base[1]]);
 ctx.setLineDash([.012,.009]);
 line(foot,elbow);line(elbow,top);
 ctx.beginPath();ctx.arc(...elbow,.14,-.56,1.15);ctx.stroke();
 ctx.restore()
}
function draw(){
 const side=moving?min(600,max(360,Math.round(width*1.12))):min(1200,max(620,Math.round(width*2)));
 if(canvas.width!==side||!frame){
  canvas.width=canvas.height=side;frame=ctx.createImageData(side,side);depth=new Float32Array(side*side)
 }
 const boundary=state.split===0?0:state.split===100?100:5+.9*state.split;
 raster(model,state.yaw,state.pitch,side,frame,depth,boundary,state.on);
 ctx.putImageData(frame,0,0);
 construction(side,boundary/100);
 if(priorSplit!==state.split){
  slider.value=Math.round(state.split);
  slider.setAttribute('aria-valuetext',Math.round(state.split)+'% sketch, '+Math.round(100-state.split)+'% finished');
  seam.style.left=(5+.9*state.split)+'%';
  seam.classList.toggle('end',boundary===100||boundary===0);
  floor.style.clipPath='inset(0 0 0 '+max(0,min(100,(boundary-24)*100/58))+'%)';
  sketch.setAttribute('aria-pressed',String(boundary===100));
  final.setAttribute('aria-pressed',String(boundary===0));
  priorSplit=state.split;
 }
 stage.style.setProperty('--glow',(50+26*cos(state.yaw)+7*sin(state.yaw)).toFixed(1)+'%');
 root.classList.add('ready');
}
function schedule(){
 if(visible() && !raf)raf=requestAnimationFrame(tick);
}
function request(){dirty=true;schedule()}
// Put most of the turn near the top, while the lamp is still in full view.
// Keep the unwrapped angle so a fast wheel movement cannot skip a revolution.
let extent=1, priorAngle=0, pending=0, lastTurn=-Infinity;
function scrollAngle(){
 const p=max(0,min(scrollY/extent,1));
 return TAU*1.12*p*(1.65-.65*p);
}
function sizeTurn(){
 const bottom=max(1,stage.getBoundingClientRect().bottom+scrollY);
 if(abs(extent-bottom)<1)return;
 extent=bottom;
 priorAngle=scrollAngle();
}
sizeTurn();
document.fonts?.ready.then(sizeTurn);
window.addEventListener('resize',sizeTurn);
if('ResizeObserver' in window)new ResizeObserver(sizeTurn).observe(root);
// A reload can restore the old scroll offset after the model is initialized.
// That offset is already reflected in the saved angle.
let restoring=pose.scrollY>0&&performance.getEntriesByType('navigation')[0]?.type==='reload';
window.addEventListener('pageshow',()=>requestAnimationFrame(()=>{restoring=false}),{once:true});
window.addEventListener('scroll',()=>{
 const angle=scrollAngle(),delta=angle-priorAngle;
 priorAngle=angle;
 if(restoring&&abs(scrollY-pose.scrollY)<1){restoring=false;return}
 // The light controls idle rotation only. Scrolling works in both light states.
 if(!delta||motion.matches||drag)return;
 pending+=delta;
 lastTurn=performance.now();
 if(!visible()){
  state.yaw=(state.yaw+pending)%TAU;
  pending=0;
  savePose();
 }else schedule();
},{passive:true});
function tick(time){
 raf=0;
 if(!visible())return;
 const scrolling=!!pending||time-lastTurn<160,auto=!scrolling&&rotates(),dt=max(0,min(time-last,70));
 if(!dirty && dt<(scrolling?14:32)){schedule();return}
 last=time;
 if(pending){
  const step=abs(pending)<.003?pending:pending*(1-Math.exp(-dt/48));
  state.yaw=(state.yaw+step)%TAU;
  pending-=step;
  if(!pending)savePose();
 }
 if(auto){
  // Linger on the broad side views, then turn through the narrow profile.
  state.yaw=(state.yaw+dt*(.000224+.00059*sin(state.yaw)**2))%TAU;
 }
 const smooth=motion.matches?1:1-Math.exp(-dt/94);
 state.split+=(splitGoal-state.split)*smooth;
 state.pitch+=(wantedPitch-state.pitch)*smooth;
 if(abs(state.split-splitGoal)<.35)state.split=splitGoal;
 if(abs(state.pitch-wantedPitch)<.001)state.pitch=wantedPitch;
 const easing=state.split!==splitGoal||state.pitch!==wantedPitch;
 moving=!!(auto||easing||drag||scrolling);
 draw();dirty=false;
 if(auto||easing||scrolling)schedule()
}
const page=document.documentElement;
const themeColor=document.querySelector('meta[name="theme-color"]');
let transition=null;
function applyLight(on){
 state.on=on;
 page.classList.toggle('dim',!on);
 light.setAttribute('aria-checked',String(on));
 light.title=on?'Switch lamp off for dark mode':'Switch lamp on for light mode';
 themeColor.content=on?'#e6f1ff':'#102452';
 request();
}
function endTransition(){
 transition?.skipTransition();
}
function toggle(){
 const on=!state.on;
 savePose();
 // Save on input, even if the page reloads during the theme transition.
 try{localStorage.setItem('hemanth.portfolio.lamp',on?'on':'off')}
 catch{ /* The switch still works when storage is blocked. */ }
 endTransition();
 if(motion.matches||!document.startViewTransition){
  applyLight(on);
  return;
 }
 // Position the soft edge at the shade, following the current 3D angle.
 const bounds=stage.getBoundingClientRect();
 const x=bounds.left+bounds.width*(.5+.26*cos(state.yaw)+.07*sin(state.yaw));
 const y=bounds.top+bounds.height*.27;
 page.style.setProperty('--lamp-x',x+'px');
 page.style.setProperty('--lamp-y',y+'px');
 page.style.setProperty('--lamp-reach',Math.ceil(Math.hypot(max(x,innerWidth-x),max(y,innerHeight-y)))+'px');
 const change=document.startViewTransition(()=>applyLight(on));
 transition=change;
 // A scroll can cancel the visual effect before its first frame on mobile.
 // The theme update still runs when the transition is skipped.
 change.ready.catch(error=>{if(error.name!=='AbortError')console.warn(error)});
 change.finished.finally(()=>{if(transition===change)transition=null});
}
// Hand control back immediately if the visitor scrolls or begins a drag.
window.addEventListener('scroll',endTransition,{passive:true});
window.addEventListener('pointerdown',endTransition,{passive:true});
motion.addEventListener('change',endTransition);
light.onclick=e=>{if(!suppressClick||e.detail===0)toggle();suppressClick=false};
light.onpointerdown=e=>{
 if(e.button!==0||drag)return;
 suppressClick=false;
 pending=0;
 drag={x:e.clientX,y:e.clientY,id:e.pointerId,angle:state.yaw,pitch:state.pitch};
 light.setPointerCapture(e.pointerId);
};
light.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!suppressClick && Math.hypot(dx,dy)<6)return;
 suppressClick=true;
 state.yaw=(drag.angle+dx*4.6/width)%TAU;
 wantedPitch=state.pitch=max(-.72,min(.72,drag.pitch+dy*2/width));request()
};
light.onlostpointercapture=()=>{drag=null;savePose();request()};
light.onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault();state.yaw+=e.key==='ArrowLeft'?-.28:.28;savePose();request()
 }
};
const drawing=q('.drawing');
drawing.onpointerenter=e=>{if(e.pointerType==='mouse'){hovering=true;request()}};
drawing.onpointerleave=()=>{hovering=false;request()};
drawing.addEventListener('focusin',e=>{focusPause=e.target.matches(':focus-visible');request()});
drawing.addEventListener('focusout',()=>{focusPause=false;request()});
function setSplit(value){
 splitGoal=value;
 // Save the chosen position, never the in-between frames of a button animation.
 try{localStorage.setItem(splitKey,String(value))}
 catch{ /* Keep the comparison usable without storage. */ }
 request()
}
slider.oninput=()=>{state.split=slider.valueAsNumber;setSplit(state.split)};
function choose(value){
 setSplit(splitGoal===value?defaultSplit:value);
}
sketch.onclick=()=>choose(100);
final.onclick=()=>choose(0);
function visibility(){
 if(!visible()){cancelAnimationFrame(raf);raf=0}
 else{last=performance.now();request()}
}
document.addEventListener('visibilitychange',visibility);
motion.addEventListener('change',()=>{pending=0;lastTurn=-Infinity;request()});
if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
 inView=entries[0].isIntersecting;visibility()
}).observe(stage);
window.addEventListener('resize',()=>{width=stage.clientWidth;request()});
applyLight(state.on);
visibility();
})();
