export function runScene(signal,update){
 let last=performance.now(),frame;
 function draw(now){
  update(Math.min((now-last)/1000,.05));
  last=now;
  if(!signal.aborted)frame=requestAnimationFrame(draw);
 }
 frame=requestAnimationFrame(draw);
 signal.addEventListener('abort',()=>cancelAnimationFrame(frame),{once:true});
}

export function movement(stick,signal){
 const keys=new Set(), knob=stick.querySelector('span');
 const arrows=['arrowleft','arrowright','arrowup','arrowdown','a','d','w','s'];
 let x=0,y=0,pointer=null;
 function clear(){
  pointer=null;
  x=y=0;
  knob.style.transform='';
 }
 function aim(event){
  const bounds=stick.getBoundingClientRect();
  const radius=bounds.width*.36;
  const dx=event.clientX-(bounds.left+bounds.width/2);
  const dy=event.clientY-(bounds.top+bounds.height/2);
  const norm=Math.max(radius,Math.hypot(dx,dy));
  x=dx/norm;y=dy/norm;
  knob.style.transform=`translate(${x*radius}px,${y*radius}px)`;
 }
 window.addEventListener('keydown',event=>{
  const key=event.key.toLowerCase();
  if(!arrows.includes(key))return;
  keys.add(key);
  event.preventDefault();
 },{signal});
 window.addEventListener('keyup',event=>keys.delete(event.key.toLowerCase()),{signal});
 window.addEventListener('blur',()=>{keys.clear();clear();},{signal});
 stick.addEventListener('pointerdown',event=>{
  if(pointer!==null)return;
  pointer=event.pointerId;
  stick.setPointerCapture(pointer);
  aim(event);
 },{signal});
 stick.addEventListener('pointermove',event=>{if(event.pointerId===pointer)aim(event);},{signal});
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
  stick.addEventListener(type,event=>{if(event.pointerId===pointer)clear();},{signal});
 }
 return ()=>{
  const keyX=Number(keys.has('arrowright')||keys.has('d'))-Number(keys.has('arrowleft')||keys.has('a'));
  const keyY=Number(keys.has('arrowdown')||keys.has('s'))-Number(keys.has('arrowup')||keys.has('w'));
  const length=Math.max(1,Math.hypot(keyX+x,keyY+y));
  return {x:(keyX+x)/length,y:(keyY+y)/length};
 };
}

export const stickMarkup='<div class="cup-stick" role="group" aria-label="Direcional"><span></span></div>';

export function fill(ctx,color,x,y,w,h){
 ctx.fillStyle=color;
 ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}

export function polygon(ctx,color,points){
 ctx.beginPath();
 for(const [i,[x,y]] of points.entries()){
  if(i===0)ctx.moveTo(Math.round(x),Math.round(y));
  else ctx.lineTo(Math.round(x),Math.round(y));
 }
 ctx.closePath();
 ctx.fillStyle=color;
 ctx.fill();
}
