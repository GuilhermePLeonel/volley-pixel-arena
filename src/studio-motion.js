import {DIVE_DISTANCE,diveAssist,BALL_GRAVITY, PLAYER_JUMP_GRAVITY, PLAYER_JUMP_SPEED, clamp, launch, shotDuration} from './physics.js';

export const playerClips={
 idle:{label:'Parado',duration:2},
 run:{label:'Corrida',duration:1.25},
 jump:{label:'Salto',duration:1.47},
 attack:{label:'Cortada',duration:1.68,contact:.81,approach:1.25},
 block:{label:'Bloqueio',duration:1.53,contact:.72},
 pass:{label:'Manchete',duration:1.8,contact:.45},
 set:{label:'Levantamento',duration:1.9,contact:.48},
 serve:{label:'Saque viagem',duration:1.88,contact:.85,approach:.8},
 dive:{label:'Mergulho',duration:1.6,contact:.40},
 roll:{label:'Rolamento',duration:1.6,contact:.40},
};

export const ballClips={
 spin:{label:'Giro 360°',duration:3},
 pass:{label:'Passe',duration:1.65},
 set:{label:'Levantamento',duration:1.72},
 attack:{label:'Cortada',duration:.85},
 serve:{label:'Saque viagem',duration:1.25},
};

const unit=t=>clamp(t,0,1);
const ease=t=>t*t*(3-2*t);
const jumpDuration=2*PLAYER_JUMP_SPEED/PLAYER_JUMP_GRAVITY;
const floor=.24;
const point=(x,y,z)=>({x,y,z});
const offset=(origin,x,y,z)=>point(origin.x+x,y,origin.z+z);

function segment(start,to,at,duration,gravity=BALL_GRAVITY){
 const ball={...start};
 launch(ball,to,duration,gravity);
 return {ball,at,duration};
}

function sampleBall(segments,time,clip){
 if(!segments.length)return null;
 let selected=segments[0];
 for(const path of segments){
  if(path.at>time)break;
  selected=path;
 }
 const {ball,at,duration}=selected;
 const t=clamp(time-at,0,duration);
 const y=Math.max(floor,ball.y+ball.vy*t-.5*ball.gravity*t*t);
 const ground=t>=duration&&y<=floor+.00001;
 const impact=ground?{x:0,y:1,z:0,ground:true,strength:.24,time:at+duration}:
  {x:ball.vx,y:ball.vy,z:ball.vz,stretch:(clip==='attack'||clip==='serve')&&selected===segments.at(-1),ground:false,strength:ball.gravity===0?.24:.13,time:at};
 return {
  x:ball.x+ball.vx*t,y,z:ball.z+ball.vz*t,
  vx:ball.vx,vy:ball.vy-ball.gravity*t,vz:ball.vz,
  angle:Math.min(time,at+duration)*5,impact,
 };
}

function divePreview(origin,target,useFacing){
 const dx=target.x-origin.x,dz=target.z-origin.z;
 const distance=Math.hypot(dx,dz);
 const facing=origin.facing??0;
 const direction=useFacing?{x:Math.cos(facing),z:Math.sin(facing)}:
  distance>.05?{x:dx/distance,z:dz/distance}:{x:1,z:0};
 const along=dx*direction.x+dz*direction.z;
 const side=dx*direction.z-dz*direction.x;
 const saved=along>=-.20&&Math.hypot(Math.max(0,along-DIVE_DISTANCE-1.02),side)<=1.28;
 const extent=saved?clamp(along-.67,0,DIVE_DISTANCE):DIVE_DISTANCE;
 const landing=offset(origin,direction.x*DIVE_DISTANCE,0,direction.z*DIVE_DISTANCE);
 const assist=saved&&diveAssist(dx-direction.x*extent,dz-direction.z*extent,direction.x,direction.z);
 const source=offset(target,direction.x*.80,1.28,direction.z*.80);
 const contact=point(target.x,saved?.48:floor,target.z);
 const destination=saved?offset(target,-direction.x*1.90,1.24,-direction.z*1.90):
  offset(target,direction.x*.30,floor,direction.z*.30);
 const at=playerClips.dive.contact;
 const paths=[segment(source,contact,0,at),segment(contact,destination,at,saved?.87:.33)];
 return {landing,contact,paths,saved,assist,progress:extent/DIVE_DISTANCE,facing:Math.atan2(direction.z,direction.x)};
}

function actionPaths(clip,origin,contact,at){
 switch(clip){
  case 'pass': return [
   segment(offset(origin,3.2,2.05,-1.45),contact,0,at),
   segment(contact,offset(origin,2.6,1.45,1.8),at,1.42),
  ];
  case 'set': return [
   segment(offset(origin,2.35,2.56,.9),contact,0,at),
   segment(contact,offset(origin,3.45,2.58,-1.6),at,1.22),
  ];
  case 'block': return [
   segment(offset(origin,3.65,4.68,.8),contact,0,at,0),
   segment(contact,offset(origin,3.65,floor,.95),at,.61),
  ];
  case 'attack': return [
   segment(offset(origin,-1.8,2.25,1.2),contact,0,at),
   segment(contact,offset(origin,4.15,floor,1.15),at,.37,0),
  ];
  case 'serve': return [
   segment(offset(origin,0,1.36,.3),contact,0,at),
   segment(contact,offset(origin,4.55,1.0,-1.10),at,.57,12),
  ];
  default: return [];
 }
}

export function playerPreview(clip,origin,diveTarget=offset(origin,2.25,0,.85),useFacing=false){
 const {duration,contact:at,approach=0}=playerClips[clip];
 const dive=clip==='dive'||clip==='roll'?divePreview(origin,diveTarget,useFacing):null;
 const contact=offset(origin,approach+(clip==='block'?.64:.49),
  clip==='pass'?.81:clip==='set'?1.47:clip==='block'?4.18:4.40,.18);
 const paths=dive?.paths??actionPaths(clip,origin,contact,at);
 const jumpStart=clip==='jump'?.10:clip==='block'?.16:.25;
 const jumps=['jump','block','attack','serve'].includes(clip);
 const contactAction=clip==='attack'||clip==='serve'?clip:null;
 const flight=contactAction?{kind:clip,playerId:0,started:at,origin:contact,
  target:offset(origin,4.5,.3,clip==='serve'?-1.10:1.15)}:null;
 return {
  duration,
  sample(time){
   const p={id:0,team:0,x:origin.x,z:origin.z,y:0,vy:0,actionTime:0,actionPose:null,
    action:'idle',jumpProgress:null,anim:0,facing:dive?.facing??origin.facing??0};
   if(clip==='run'||time<jumpStart&&approach){
    p.action='run';
    p.anim=time*4.8;
   }
   if(clip==='run'){
    const travel=2.20*ease(unit(time/.98));
    p.x+=Math.cos(p.facing)*travel;
    p.z+=Math.sin(p.facing)*travel;
    if(time>.98)p.action='idle';
   }else p.x+=approach*ease(unit(time/jumpStart));
   if(jumps&&time>=jumpStart){
    const phase=time-jumpStart;
    if(phase<jumpDuration*1.15){
     p.jumpProgress=phase/jumpDuration;
     p.y=Math.max(0,PLAYER_JUMP_SPEED*phase-.5*PLAYER_JUMP_GRAVITY*phase*phase);
     p.vy=p.y>0?PLAYER_JUMP_SPEED-PLAYER_JUMP_GRAVITY*phase:0;
     if(clip==='block'){
      p.actionPose='block';
      p.actionTime=.55;
     }
    }
   }
   if(dive){
    const progress=unit((time-at)/.33);
    const slide=time<at?dive.progress*ease(time/at):dive.progress+(1-dive.progress)*(1-(1-progress)**2);
    p.x+=(dive.landing.x-origin.x)*slide;
    p.z+=(dive.landing.z-origin.z)*slide;
    if(dive.assist){
     const weight=time<at?ease(unit((time-at+.06)/.06)):1-ease(progress);
     p.x+=dive.assist.x*weight;
     p.z+=dive.assist.z*weight;
    }
    p.y=.13*Math.sin(Math.PI*unit(time/.85));
    p.vy=time<.29?1:-1;
    p.actionPose=clip;
    p.actionTime=.55*(1-(time<at ? .25*time/at:.25+.75*unit((time-at)/.59)));
   }else if(time>=at&&clip!=='block'){
    p.actionPose=clip;
    p.actionTime=Math.max(0,.55-(time-at));
   }
   return {
    player:p,ball:sampleBall(paths,time,clip),flight:time>=at?flight:null,
    marker:dive?.contact,
    reach:dive?{
     point:dive.contact,
     strength:ease(unit((time-.12)/.27))*(1-ease(unit((time-.42)/.29))),
    }:null,
    status:dive&&time>=at?(dive.saved?'Defesa alcançada':'Fora de alcance'):'',
   };
  },
 };
}

export function ballPreview(clip){
 const {duration}=ballClips[clip];
 if(clip==='spin')return {duration,sample:time=>({ball:{x:0,y:1.08,z:0,angle:time*2*Math.PI/duration}})};
 const origin=point(-2.75,clip==='attack'?3.9:clip==='serve'?2.45:1.30,-.45);
 const to=point(3.10,clip==='set'?2.55:clip==='pass'?1.5:floor,.83);
 const gravity=clip==='attack'?0:clip==='serve'?20:BALL_GRAVITY;
 const time=clip==='serve'?.93:clip==='pass'?1.55:shotDuration(origin,to,clip,.65);
 const paths=[segment(origin,to,0,time,gravity)];
 return {duration,sample:time=>({ball:sampleBall(paths,time,clip)})};
}
