export const BEACH_LENGTH=20, BEACH_WIDTH=10;
export const BALL_RADIUS=.264;
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const DIVE_DISTANCE=3.45;
// Only bridge the distance beyond the athlete's torso and extended hands.
export function diveAssist(x,z,dx,dz){
 const along=clamp(x*dx+z*dz,0,.67);
 const gapX=x-along*dx,gapZ=z-along*dz;
 const gap=Math.hypot(gapX,gapZ);
 const radius=BALL_RADIUS+.14;
 if(gap<=radius)return null;
 const fraction=1-radius/gap;
 return {x:gapX*fraction,z:gapZ*fraction};
}
export const MAX_SPIKE_SPEED=20;
export const JUMP_HEIGHT_SCALE=1.38;
// Scaling both launch speed and gravity changes height without changing jump timing.
export const PLAYER_JUMP_SPEED=8.6*JUMP_HEIGHT_SCALE;
export const PLAYER_JUMP_GRAVITY=16*JUMP_HEIGHT_SCALE;
export const PLAYER_NET_GAP=1.02;
export const BALL_GRAVITY=9.81;
export const clampPlayerX=(x,team,halfLength=9,margin=1.4)=>team?clamp(x,PLAYER_NET_GAP,halfLength+margin):clamp(x,-halfLength-margin,-PLAYER_NET_GAP);
export function minimumLandingDepth({distance,height,landingHeight,netHeight,arc=0}){
 if(distance<=0)return 0;
 // With q as the fraction of flight remaining after crossing the net,
 // the crossing height is landingHeight + (height - landingHeight) * q + arc * q * (1 - q).
 const rise=netHeight-landingHeight;
 const slope=height-landingHeight+arc;
 const discriminant=slope*slope-4*arc*rise;
 if(slope<=0||discriminant<0)return Infinity;
 const remaining=2*rise/(slope+Math.sqrt(discriminant));
 return remaining<1?distance*remaining/(1-remaining):Infinity;
}
const gravityOf=ball=>ball.gravity??BALL_GRAVITY;
export function trajectory(ball, seconds=2.6, step=.05){const out=[];let g=gravityOf(ball);for(let t=0;t<seconds;t+=step){let y=ball.y+ball.vy*t-.5*g*t*t;if(y<0)break;out.push({x:ball.x+ball.vx*t,y,z:ball.z+ball.vz*t,t});}return out;}
export function launch(ball,target,duration,gravity=BALL_GRAVITY){duration=clamp(duration,.02,2.6);ball.gravity=gravity;ball.vx=(target.x-ball.x)/duration;ball.vz=(target.z-ball.z)/duration;ball.vy=(target.y-ball.y+.5*gravity*duration*duration)/duration;}
export function shotGravity(kind){return kind==='attack'?0:BALL_GRAVITY;}
export function shotDuration(ball,target,kind,power){
 power=clamp(power,0,1);
 if(kind==='attack'){
  const speed=MAX_SPIKE_SPEED*(.45+.22*clamp((power-.5)/.2,0,1)+.33*clamp((power-.7)/.3,0,1));
  return clamp(Math.hypot(target.x-ball.x,target.y-ball.y,target.z-ball.z)/speed,.02,2.6);
 }
 const distance=dist(ball,target);
 let duration=kind==='free'?1.35-.2*power:kind==='set'?clamp(1.02+distance*.058+power*.07,1.16,1.52):
  clamp(.87+distance*.064+power*.08,.99,1.49);
 if(ball.x*target.x<0){let fraction=-ball.x/(target.x-ball.x);let baseline=ball.y+(target.y-ball.y)*fraction;let needed=(2.83-baseline)/(.5*shotGravity(kind)*fraction*(1-fraction));if(needed>0)duration=Math.max(duration,Math.sqrt(needed));}
 return clamp(duration,.3,2.6);
}
export function stepBall(b,dt){let gravity=gravityOf(b);b.x+=b.vx*dt;b.y+=b.vy*dt-.5*gravity*dt*dt;b.z+=b.vz*dt;b.vy-=gravity*dt;}
export function floorContactTime(height,velocity,gravity){
 height=Math.max(0,height);
 return gravity>0?(velocity+Math.sqrt(velocity*velocity+2*gravity*height))/gravity:
  velocity<0?-height/velocity:0;
}




