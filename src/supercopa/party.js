const targets=[.34,.66,.44];
const speeds=[.85,1.35,2.05];
const windows=[.18,.15,.13];

export function newDuel(){
 return {player:0,rival:0,phase:0,timer:0,rivalTurns:0,finished:null,cooldown:0};
}

export function meter(duel){
 const cup=Math.min(duel.player,2);
 return {white:1-Math.abs(1-duel.phase),green:targets[cup],width:windows[cup]};
}

export function updateDuel(duel,dt){
 if(duel.finished)return;
 duel.cooldown=Math.max(0,duel.cooldown-dt);
 duel.phase=(duel.phase+dt*speeds[duel.player])%2;
 duel.timer+=dt;
 if(duel.timer>=2.9+duel.rival*.32){
  duel.timer=0;
  if(duel.rivalTurns++%2===0)duel.rival++;
  if(duel.rival===3)duel.finished='rival';
 }
}

export function turnCup(duel){
 if(duel.cooldown>0||duel.finished)return null;
 duel.cooldown=.36;
 const {white,green,width}=meter(duel);
 if(Math.abs(white-green)>width/2+.015)return false;
 duel.player++;
 if(duel.player===3)duel.finished='player';
 else duel.phase=.04;
 return true;
}
