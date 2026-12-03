export const chants=['Saca na sofiaaaa','Aumenta a quadra pra elaaa','AHA UHUL A Sofia é nossaa','RECUA SOFIA RECUAAA'];
export const sofiaServe='Saque forte pra krlh';
export const battleVictory='Parabéns, você barulhou tanto a Sofia que ela desistiu do vôlei';

export const encounterStep=220;

export function rollEncounter(random=Math.random){
 return random()<.3;
}

export function newBattle(){
 return {phase:'ready',sofiaFocus:3,playerEnergy:100,chant:null,remaining:0};
}

export function chooseChant(battle,index){
 if(battle.phase!=='ready'||!chants[index])return false;
 battle.chant=chants[index];
 battle.phase='chant';
 battle.remaining=.36;
 return true;
}

export function advanceBattle(battle,dt){
 if(battle.phase==='ready'||battle.phase==='victory')return;
 battle.remaining-=dt;
 if(battle.remaining>0)return;

 switch(battle.phase){
  case 'chant':
   battle.sofiaFocus--;
   battle.phase='impact';
   battle.remaining=.62;
   break;
  case 'impact':
   battle.phase=battle.sofiaFocus?'serve':'victory';
   battle.remaining=.54;
   break;
  case 'serve':
   battle.playerEnergy-=22;
   battle.phase='recovery';
   battle.remaining=.60;
   break;
  case 'recovery':
   battle.phase='ready';
   break;
 }
}
