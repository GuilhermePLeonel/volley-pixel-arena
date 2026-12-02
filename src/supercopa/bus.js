import {clamp} from '../physics.js';
import {fill,polygon} from './scene.js';

export const roadSize={width:480,height:330};
const endDistance=1460;
const busY=272;
const cars=[132,238,354,472,582,691,794,884,1000,1113,1210,1320]
 .map((distance,i)=>({id:i,distance,lane:[-.63,.63,0,.63,-.63,0,.63,-.63,0,.63,0,.63][i]}));
const center=(distance,ahead)=>240+Math.sin((distance+ahead)/88)*47+Math.sin((distance+ahead)/45)*17;
const halfWidth=ahead=>clamp(70-ahead*.08,43,82);
const screenY=ahead=>busY-ahead;

export function newDrive(){
 return {distance:0,steer:0,hits:0,recentHit:0,bump:0,time:0,touched:new Set(),result:null};
}

export function drive(state,input,dt){
 if(state.result)return;
 state.time+=dt;
 const beat=state.time%6.4;
 state.bump=beat>5.82?.8*Math.sin((beat-5.82)*35)*(6.4-beat)/.58:0;
 const sign=Math.floor(state.time/6.4)%2===0?1:-1;
 state.steer=clamp(state.steer+(input*1.9+sign*state.bump*.55)*dt,-.83,.83);
 state.recentHit=Math.max(0,state.recentHit-dt);
 state.distance+=57*dt;
 for(const car of cars){
  const ahead=car.distance-state.distance;
  if(state.touched.has(car.id)||ahead>12||ahead<-11||Math.abs(state.steer-car.lane)>.41)continue;
  state.touched.add(car.id);
  state.hits++;
  state.recentHit=.72;
 }
 if(state.hits>=3)state.result='crash';
 else if(state.distance>=endDistance)state.result='arrival';
}

export const driveProgress=state=>Math.min(100,Math.floor(100*state.distance/endDistance));

function drawRoad(ctx,distance,lit){
 fill(ctx,lit?'#202923':'#101913',0,0,roadSize.width,roadSize.height);
 for(let y=12;y<roadSize.height;y+=5){
  const ahead=busY-y;
  const x=center(distance,ahead),w=halfWidth(ahead);
  fill(ctx,lit?'#6e674e':'#303427',x-w-4,y,w*2+8,6);
  fill(ctx,lit?'#635e59':'#1b2125',x-w,y,w*2,6);
  fill(ctx,lit?'#9d9782':'#40433c',x-w+2,y,2,6);
  fill(ctx,lit?'#9d9782':'#40433c',x+w-4,y,2,6);
  if(Math.floor((distance+ahead)/19)%2===0)fill(ctx,lit?'#baaa7f':'#424239',x-1,y,3,6);
 }
 for(let mark=Math.floor((distance-65)/26)*26;mark<distance+265;mark+=26){
  const ahead=mark-distance,y=screenY(ahead),x=center(distance,ahead),w=halfWidth(ahead);
  for(const side of [-1,1]){
   const px=x+side*(w+20+(Math.abs(mark)*19%23));
   const h=12+(Math.abs(mark)*7%24);
   fill(ctx,lit?'#3e3f31':'#1e2a24',px-1,y-5,3,12);
   polygon(ctx,lit?'#32483a':'#182820',[[px,y-h],[px-12,y+2],[px+12,y+2]]);
   polygon(ctx,lit?'#415444':'#21332a',[[px,y-h+1],[px,y+1],[px+10,y+1]]);
  }
 }
}

function lamps(ctx,distance){
 for(let mark=Math.floor(distance/92)*92;mark<distance+260;mark+=92){
  const ahead=mark-distance,y=screenY(ahead);
  const side=Math.floor(mark/92)%2===0?-1:1;
  const x=center(distance,ahead)+side*(halfWidth(ahead)+9);
  fill(ctx,'#393d35',x,y-19,2,20);
  fill(ctx,'#5a5137',x-4,y-19,9,4);
  fill(ctx,'#9d8352',x-1,y-18,3,2);
 }
}

function drawCar(ctx,distance,car){
 const ahead=car.distance-distance;
 const x=center(distance,ahead)+halfWidth(ahead)*car.lane,y=screenY(ahead);
 if(y<-20||y>345)return;
 const linked=ahead<110;
 fill(ctx,linked?'#675160':'#211e28',x-10,y-21,20,36);
 fill(ctx,linked?'#48424f':'#262331',x-8,y-15,16,14);
 fill(ctx,'#c2553b',x-9,y+10,4,3);
 fill(ctx,'#c2553b',x+5,y+10,4,3);
}

export function drawDrive(ctx,state){
 const {distance,steer,bump,recentHit}=state;
 const x=center(distance,0)+halfWidth(0)*steer;
 const kick=state.result?0:bump*3;
 fill(ctx,'#101913',0,0,roadSize.width,roadSize.height);
 ctx.save();
 ctx.translate(0,Math.round(kick));
 drawRoad(ctx,distance,false);
 ctx.save();
 ctx.beginPath();
 ctx.moveTo(x-14,busY-27);ctx.lineTo(x-55,busY-126);
 ctx.lineTo(x+55,busY-126);ctx.lineTo(x+14,busY-27);ctx.closePath();ctx.clip();
 drawRoad(ctx,distance,true);
 fill(ctx,'#fff2b328',x-57,busY-92,114,66);
 ctx.restore();
 lamps(ctx,distance);
 cars.forEach(car=>drawCar(ctx,distance,car));
 fill(ctx,'#0b1315',x-19,busY-28,38,62);
 fill(ctx,recentHit>0&&Math.floor(recentHit*10)%2?'#ef8551':'#b54723',x-16,busY-29,32,60);
 fill(ctx,'#e37b36',x-13,busY-24,26,48);
 fill(ctx,'#272b32',x-12,busY-22,24,9);
 fill(ctx,'#687072',x-10,busY-20,20,5);
 fill(ctx,'#542b23',x-9,busY-8,18,20);
 for(let i=0;i<3;i++)fill(ctx,'#b46945',x-6,busY-6+i*6,12,3);
 fill(ctx,'#ffe4a0',x-13,busY-29,6,3);fill(ctx,'#ffe4a0',x+7,busY-29,6,3);
 fill(ctx,'#f39552',x-13,busY+26,5,3);fill(ctx,'#f39552',x+8,busY+26,5,3);
 ctx.restore();
}
