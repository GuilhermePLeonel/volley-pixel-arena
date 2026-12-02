const targets=[.34,.66,.44];
const speeds=[.85,1.35,2.05];
const windows=[.18,.15,.13];
const airTime=.27;
const landingTime=.62;

function contestant(){
 return {score:0,phase:0,pose:'drink',remaining:0,wait:0,hit:false};
}

export function newDuel(){
 return {player:contestant(),rival:contestant(),rivalTurns:0,finished:null};
}

export function meter(player){
 const cup=Math.min(player.score,2);
 return {white:1-Math.abs(1-player.phase),green:targets[cup],width:windows[cup]};
}

function inTarget(player){
 const {white,green,width}=meter(player);
 return Math.abs(white-green)<=width/2+.015;
}

function advance(duel,side,dt){
 const player=duel[side];
 if(duel.finished&&player.pose!=='air')return;
 if(player.pose==='drink'){
  player.phase=(player.phase+dt*speeds[player.score])%2;
  player.wait+=dt;
  return;
 }
 player.remaining-=dt;
 if(player.remaining>0)return;
 if(player.pose==='air'){
  player.pose=player.hit?'upright':'fallen';
  player.remaining=landingTime;
  if(player.hit&&!duel.finished&&++player.score===3)duel.finished=side;
 }else{
  player.pose='drink';
  player.phase=.04;
  player.wait=0;
 }
}

export function updateDuel(duel,dt){
 advance(duel,'player',dt);
 advance(duel,'rival',dt);
 const rival=duel.rival;
 const success=duel.rivalTurns%2===0;
 if(!duel.finished&&rival.pose==='drink'&&rival.wait>=2.65+rival.score*.3&&inTarget(rival)===success){
  turnCup(duel,'rival');
  duel.rivalTurns++;
 }
}

export function turnCup(duel,side='player'){
 const player=duel[side];
 if(duel.finished||player.pose!=='drink')return null;
 player.hit=inTarget(player);
 player.pose='air';
 player.remaining=airTime;
 return player.hit;
}
