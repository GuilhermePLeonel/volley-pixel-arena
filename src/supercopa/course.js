import {cupOpponents} from '../teams.js';
export const tournament = [
 {id:'ciep',name:'Quadra do CIEP',door:{x:124,y:131},building:[61,60,125,60]},
 {id:'thiago-costa',name:'Thiago Costa',door:{x:310,y:131},building:[252,60,114,60]},
 {id:'sombrinha',name:'Sombrinha',door:{x:366,y:313},building:[326,265,79,37]},
 {id:'arena-sombrao',name:'Arena Sombrão',door:{x:470,y:313},building:[415,241,111,61]},
];

export const partyStop={id:'festa',name:'Festa das atléticas',door:{x:122,y:313},building:[58,249,126,53]};
export const churchStop={id:'igreja',name:'Igreja',door:{x:458,y:131},building:[429,64,58,55]};
const townEntrances=[...tournament,partyStop,churchStop];
export const startPosition={...tournament[0].door};
export const townSize={width:570,height:389};
const saveKey='volley-rino-supercopa-v1';
const phases=['bus','map','champion'];

export function readTournament(storage){
 try{
  const saved=JSON.parse(storage.getItem(saveKey));
  if(!saved||!phases.includes(saved.phase))return newTournament();
  const round=Number.isInteger(saved.round)?Math.max(0,Math.min(tournament.length,saved.round)):0;
  const x=saved.position?.x,y=saved.position?.y;
  const position=Number.isFinite(x)&&Number.isFinite(y)&&x>0&&x<townSize.width&&y>0&&y<townSize.height?
   {x,y}:{...startPosition};
  return {phase:round===tournament.length?'champion':saved.phase==='bus'?'bus':'map',
   rivals:validDraw(saved.rivals)?saved.rivals:drawRivals(),
   round,position,partyWon:saved.partyWon===true,...(saved.sofiaBeaten===true?{sofiaBeaten:true}:{})};
 }catch{return newTournament();}
}

function validDraw(ids){
 return Array.isArray(ids)&&ids.length===cupOpponents.length&&cupOpponents.every(team=>ids.includes(team.id));
}

function drawRivals(random=Math.random){
 const ids=cupOpponents.map(team=>team.id);
 for(let i=ids.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));
  [ids[i],ids[j]]=[ids[j],ids[i]];
 }
 return ids;
}

export const newTournament=(random)=>({rivals:drawRivals(random),phase:'bus',round:0,position:{...startPosition},partyWon:false});

export function writeTournament(storage,state){
 try{storage.setItem(saveKey,JSON.stringify(state));}catch{}
}

export function nextStop(state){
 return state.round===tournament.length-1&&!state.partyWon?partyStop:tournament[state.round];
}

export function currentFixture(state){
 const stop=nextStop(state);
 if(state.phase!=='map'||!stop||stop===partyStop)return null;
 return {...stop,rivalTeam:state.rivals[state.round],difficulty:state.round===tournament.length-1?'Difícil':'Normal'};
}

export function nearbyEntrance(position){
 let closest=null,range=20;
 for(const place of townEntrances){
  const distance=Math.hypot(position.x-place.door.x,position.y-place.door.y);
  if(distance>range)continue;
  closest=place;
  range=distance;
 }
 return closest;
}

export function partyOutcome(state,winner){
 return winner==='player'&&!state.partyWon?{...state,partyWon:true}:state;
}

export function matchOutcome(state,won){
 if(!won||!currentFixture(state))return state;
 const round=state.round+1;
 return {...state,round,phase:round===tournament.length?'champion':'map'};
}
