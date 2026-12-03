import './battle.css';
import arenaUrl from '../assets/supercopa/batalha-vassouras.webp';
import sofiaUrl from '../assets/supercopa/sofia-batalha.webp';
import rosterUrl from '../assets/supercopa/batalha-elenco.webp';
import {athletes} from '../roster.js';
import {advanceBattle,battleVictory,chants,chooseChant,newBattle,sofiaServe} from './battle.js';
import {runScene} from './scene.js';

const portraitSize=176;

export const battleMarkup=`<section class="cup-battle" aria-label="Batalha de torcida">
 <div class="cup-screen cup-battle-stage">
  <img class="cup-battle-background" src="${arenaUrl}" alt="">
  <div class="cup-battle-floor cup-battle-floor-far" aria-hidden="true"></div>
  <img class="cup-battle-sofia" src="${sofiaUrl}" alt="Sofia, com uniforme rosa e preto">
  <canvas class="cup-battle-player" width="${portraitSize}" height="${portraitSize}" role="img"></canvas>
  <span class="cup-battle-ball" aria-hidden="true"></span>
  <span class="cup-battle-wave" aria-hidden="true"></span>
  <div class="cup-battle-stat cup-battle-stat-rival">
   <strong>Sofia</strong>
   <small>CONCENTRAÇÃO <span data-focus-count>3/3</span></small>
   <progress max="3" value="3" aria-label="Concentração da Sofia" data-battle-focus></progress>
  </div>
  <div class="cup-battle-stat cup-battle-stat-player">
   <strong data-battle-name></strong>
   <small>HP <span data-energy-count>100/100</span></small>
   <progress max="100" value="100" aria-label="Energia do atleta" data-battle-energy></progress>
  </div>
 </div>
 <div class="cup-battle-controls">
  <p data-battle-log role="status"></p>
  <div class="cup-battle-menu" role="group" aria-label="Ações da batalha">
   ${chants.map((chant,i)=>`<button class="secondary" type="button" data-chant="${i}"><kbd aria-hidden="true">${i+1}</kbd>${chant}</button>`).join('')}
   <button type="button" class="secondary cup-battle-exit" data-battle-exit>SAIR DA BATALHA</button>
  </div>
 </div>
</section>`;

export function playBattle(root,{athlete,signal,paused,onWin,onExit}){
 const view=root.querySelector('.cup-battle');
 const ctx=view.querySelector('canvas').getContext('2d');
 const name=athlete?.name??'Rino Finanças';
 const index=Math.max(0,athletes.findIndex(player=>player.id===athlete?.id));
 const focus=view.querySelector('[data-battle-focus]');
 const energy=view.querySelector('[data-battle-energy]');
 const focusCount=view.querySelector('[data-focus-count]');
 const energyCount=view.querySelector('[data-energy-count]');
 const log=view.querySelector('[data-battle-log]');
 const moves=[...view.querySelectorAll('[data-chant]')];
 const exit=view.querySelector('[data-battle-exit]');
 const battle=newBattle(),roster=new Image();

 ctx.imageSmoothingEnabled=false;
 ctx.canvas.setAttribute('aria-label',name+' de costas na batalha');
 view.querySelector('[data-battle-name]').textContent=name;
 roster.src=rosterUrl;

 function drawPlayer(){
  if(!roster.complete||!roster.naturalWidth)return;
  const column=index%5;
  const row=Math.floor(index/5);
  ctx.clearRect(0,0,portraitSize,portraitSize);
  ctx.drawImage(roster,column*portraitSize,row*portraitSize,portraitSize,portraitSize,0,0,portraitSize,portraitSize);
 }

 function render(){
  view.dataset.phase=battle.phase;
  focus.value=battle.sofiaFocus;
  energy.value=battle.playerEnergy;
  focusCount.textContent=battle.sofiaFocus+'/3';
  energyCount.textContent=battle.playerEnergy+'/100';
  log.textContent={
   ready:battle.sofiaFocus===3?'Sofia te desafiou. Escolha um grito da torcida.':'Escolha o próximo grito.',
   chant:`${name} puxou “${battle.chant}”!`,
   impact:'O grito abalou a concentração da Sofia!',
   serve:`Sofia usou “${sofiaServe}”!`,
   recovery:'O saque tirou 22 de HP.',
   victory:battleVictory,
  }[battle.phase];
  for(const move of moves)move.disabled=battle.phase!=='ready';
  if(battle.phase==='impact'&&battle.sofiaFocus===0)onWin();
  if(battle.phase==='victory'){
   for(const move of moves)move.classList.add('hidden');
   exit.textContent='VOLTAR À CIDADE';
   exit.focus({preventScroll:true});
  }
 }

 function chant(index){
  if(!paused()&&chooseChant(battle,index))render();
 }
 moves.forEach((button,index)=>{button.onclick=()=>chant(index);});
 exit.onclick=()=>{if(!paused())onExit();};
 window.addEventListener('keydown',event=>{
  if(event.repeat||!['1','2','3','4'].includes(event.key)||paused())return;
  event.preventDefault();
  chant(Number(event.key)-1);
 },{signal});
 roster.addEventListener('load',drawPlayer,{once:true,signal});
 drawPlayer();
 render();
 moves[0].focus({preventScroll:true});
 runScene(signal,dt=>{
  if(paused())return;
  const phase=battle.phase;
  advanceBattle(battle,dt);
  if(phase!==battle.phase)render();
 });
}
