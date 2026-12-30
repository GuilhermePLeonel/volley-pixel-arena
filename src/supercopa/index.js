import './style.css';
import {tournament,townSize,startPosition,newTournament,readTournament,writeTournament,currentFixture,matchOutcome,partyStop,partyOutcome,churchStop,nearbyEntrance} from './course.js';
import {runScene,movement,stickMarkup} from './scene.js';
import {newDrive,drive,drawDrive,driveProgress,roadSize} from './bus.js';
import {buildTown,drawTown,walkTown} from './town.js';
import {partyMarkup,playParty} from './party-view.js';
import {churchMarkup} from './church.js';
import {encounterStep,rollEncounter} from './battle.js';
import {battleMarkup,playBattle} from './battle-view.js';
import championArt from '../assets/supercopa/campeoes-supercopa.webp';

export function createSupercopa(host,{playMatch,returnToMenu,getAthlete}){
 let storage;
 try{storage=window.localStorage;}catch{}
 let state=readTournament(storage);
 let screen,walkedForEncounter=0;
 const root=document.createElement('section');
 root.className='cup-mode hidden';
 root.setAttribute('aria-labelledby','cupTitle');
 root.innerHTML=`<div class="cup-content">
  <header class="cup-header">
   <h1 id="cupTitle" tabindex="-1">SUPERCOPA</h1>
   <div class="cup-header-actions">
    <button class="secondary cup-back" type="button">VOLTAR AO MENU</button>
    <button class="secondary cup-cancel" type="button">CANCELAR SUPERCOPA</button>
   </div>
  </header>
  <div class="cup-scene"></div>
 </div>`;
 const cancellation=document.createElement('dialog');
 cancellation.className='cup-cancel-dialog';
 cancellation.setAttribute('aria-labelledby','cupCancelTitle');
 cancellation.innerHTML=`<form method="dialog">
  <h2 id="cupCancelTitle">Cancelar Supercopa?</h2>
  <p>O progresso deste campeonato será apagado. Na próxima vez, você começa pela viagem de ônibus.</p>
  <div class="cup-cancel-actions">
   <button class="secondary" value="continue" autofocus>CONTINUAR</button>
   <button class="primary" value="reset">CANCELAR E SAIR</button>
  </div>
 </form>`;
 host.append(root,cancellation);
 const by=selector=>root.querySelector(selector);
 by('.cup-back').onclick=()=>{
  hide();
  returnToMenu();
 };
 by('.cup-cancel').onclick=askCancel;

 cancellation.addEventListener('close',()=>{
  if(cancellation.returnValue!=='reset')return;
  state=newTournament();
  walkedForEncounter=0;
  save();
  returnToMenu();
 });

 function askCancel(){
  if(cancellation.open)return;
  cancellation.returnValue='';
  cancellation.showModal();
 }

 function save(){writeTournament(storage,state);}

 function changeScene(markup,heading){
  screen?.abort();
  screen=new AbortController();
  const title=by('#cupTitle');
  title.textContent=heading??'SUPERCOPA';
  title.classList.toggle('cup-custom-title',Boolean(heading));
  by('.cup-scene').innerHTML=markup;
  return screen.signal;
 }

 function open(){
  root.classList.remove('hidden');
  if(state.phase==='bus')mountDrive();
  else if(state.phase==='champion')mountChampion();
  else mountTown();
 }

 function hide(){
  if(root.classList.contains('hidden'))return;
  screen?.abort();
  by('.cup-scene').replaceChildren();
  root.classList.add('hidden');
  save();
 }

 function mountDrive(){
  const signal=changeScene(`<div class="cup-layout">
   <div class="cup-screen"><canvas width="${roadSize.width}" height="${roadSize.height}" tabindex="0" role="img" aria-label="Ônibus do Rino na estrada à noite"></canvas></div>
   <aside class="cup-panel"><h2>Subida da serra</h2>
    <p>Desvie dos carros até passar pelo arco de entrada de Vassouras.</p>
    <p class="cup-keyboard">Use A e D ou as setas para dirigir.</p>
    <progress class="cup-progress" max="100" value="0" aria-label="Percurso até Vassouras"></progress>
    <div class="cup-readout"><span data-distance>0% do percurso</span><span data-hits>0 / 3 batidas</span></div>
    ${stickMarkup}
    <p data-drive-result role="status">Faróis ligados</p>
    <button type="button" class="primary cup-action hidden">ENTRAR EM VASSOURAS</button>
   </aside>
  </div>`);
  const road=newDrive(), direction=movement(by('.cup-stick'),signal);
  const ctx=by('canvas').getContext('2d');
  ctx.canvas.focus({preventScroll:true});
  const distance=by('[data-distance]'),hits=by('[data-hits]'),result=by('[data-drive-result]'),progress=by('progress');
  const action=by('.cup-action');
  runScene(signal,dt=>{
   if(cancellation.open)return;
   drive(road,direction().x,dt);
   drawDrive(ctx,road);
   if(road.result&&!action.classList.contains('hidden'))return;
   const complete=driveProgress(road);
   if(progress.value!==complete){
    progress.value=complete;
    distance.textContent=complete+'% do percurso';
   }
   const hitLabel=road.hits+' / 3 batidas';
   if(hits.textContent!==hitLabel)hits.textContent=hitLabel;
   const message=road.result==='arrival'?'Chegada a Vassouras':road.result==='crash'?'Viagem interrompida após a batida':
    road.recentHit>0?'Batida! Ônibus danificado.':'Faróis ligados';
   if(result.textContent!==message)result.textContent=message;
   if(road.result&&road.recentHit===0){
    action.textContent=road.result==='arrival'?'ENTRAR EM VASSOURAS':'TENTAR DE NOVO';
    action.classList.remove('hidden');
   }
  });
  action.onclick=()=>{
   if(road.result==='crash'){mountDrive();return;}
   state={...state,phase:'map',position:{...startPosition}};
   save();
   mountTown();
  };
 }

 function mountTown(){
  const venue=tournament[state.round];
  const fixture=currentFixture(state);
  const signal=changeScene(`<div class="cup-layout">
   <div class="cup-screen"><canvas width="${townSize.width}" height="${townSize.height}" tabindex="0" role="img" aria-label="Mapa caminhável de Vassouras"></canvas></div>
   <aside class="cup-panel"><h2>Vassouras</h2>
    <p>${venue?`<strong>${venue.name}</strong> recebe o próximo jogo. Siga a seta laranja.`:'A Supercopa terminou. A cidade está aberta para explorar.'}</p>
    <p class="cup-keyboard">Ande com WASD ou as setas. Pressione Enter na entrada.</p>
    <ol class="cup-itinerary">${tournament.map((venue,i)=>`<li${i===state.round?' aria-current="step"':''}>
     ${venue.name}${i<state.round?' <span aria-label="Vitória">✓</span>':''}</li>`).join('')}</ol>
    ${venue&&!state.partyWon?'<p class="cup-party-goal">Vença o vira-copo na festa para liberar a final.</p>':''}
    ${stickMarkup}
    <p id="cupTownEntrance" role="status">Aproxime-se de uma entrada.</p>
    <button type="button" class="primary cup-action" data-enter aria-describedby="cupTownEntrance" disabled>ENTRAR</button>
    ${venue?'':'<button type="button" class="secondary cup-duel-replay" data-result>VER RESULTADO</button>'}
   </aside>
  </div>`);
  const entry=by('[data-enter]'),entryLabel=by('#cupTownEntrance');
  const ctx=by('canvas').getContext('2d'),art=buildTown();
  ctx.canvas.focus({preventScroll:true});
  window.addEventListener('pagehide',save,{signal});
  const direction=movement(by('.cup-stick'),signal);
  let time=0,previous=null,encountering=false;

  function updateEntrance(){
   const place=nearbyEntrance(state.position);
   if(place===previous)return;
   previous=place;
   entry.disabled=!place;
   entryLabel.textContent=place?.name??'Aproxime-se de uma entrada.';
  }

  entry.onclick=()=>{
   const place=nearbyEntrance(state.position);
   if(!place||encountering||document.querySelector('dialog[open]'))return;
   state.position={...place.door};
   save();
   if(fixture&&place.id===fixture.id)playMatch();
   else if(place===partyStop)mountParty();
   else if(place===churchStop)mountChurch();
   else mountVenue(place);
  };
  if(!venue)by('[data-result]').onclick=mountChampion;
  window.addEventListener('keydown',event=>{
   if(event.key!=='Enter'||event.repeat||event.target instanceof HTMLButtonElement||entry.disabled)return;
   event.preventDefault();
   entry.click();
  },{signal});
  runScene(signal,dt=>{
   if(encountering||cancellation.open)return;
   const v=direction();
   const before=state.position;
   state.position=walkTown(before,v,dt);
   time+=dt;
   drawTown(ctx,art,state.position,time,v,venue);
   updateEntrance();
   if(state.sofiaBeaten)return;
   const distance=Math.hypot(state.position.x-before.x,state.position.y-before.y);
   if(!distance)return;
   walkedForEncounter=Math.min(encounterStep,walkedForEncounter+distance);
   if(walkedForEncounter<encounterStep||previous)return;
   walkedForEncounter=0;
   if(rollEncounter()){
    encountering=true;
    save();
    openBattle(signal,()=>{encountering=false;});
   }
  });
  drawTown(ctx,art,state.position,0,{x:0,y:0},venue);
  updateEntrance();
 }

 function mountVenue(place){
  const round=tournament.indexOf(place);
  const message=round===state.round?'Vença o vira-copo na festa para liberar a partida da final.':
   round<state.round?'O Rino Finanças já venceu nesta quadra.':'A partida desta quadra acontece em outra rodada.';
  changeScene(`<article class="cup-champion">
   <h2>${place.name}</h2>
   <p>${message}</p>
   <button class="primary cup-action" type="button">VOLTAR À CIDADE</button>
  </article>`);
  const exit=by('.cup-action');
  exit.onclick=mountTown;
  exit.focus({preventScroll:true});
 }

 function mountChurch(){
  changeScene(churchMarkup,'Oração com pastor GN');
  root.scrollTop=0;
  const exit=by('[data-church-exit]');
  exit.onclick=mountTown;
  exit.focus({preventScroll:true});
 }

 function openBattle(mapSignal,resumeMap){
  const curtain=document.createElement('div');
  curtain.className='cup-battle-wipe';
  curtain.setAttribute('aria-hidden','true');
  root.append(curtain);
  const remove=()=>curtain.remove();
  mapSignal.addEventListener('abort',remove,{once:true});
  curtain.addEventListener('animationend',()=>{
   mapSignal.removeEventListener('abort',remove);
   if(cancellation.open){
    resumeMap();
    remove();
    return;
   }
   const signal=changeScene(battleMarkup,'Batalha de torcida');
   root.scrollTop=0;
   curtain.classList.add('is-opening');
   curtain.addEventListener('animationend',remove,{once:true,signal});
   signal.addEventListener('abort',remove,{once:true});
   playBattle(by('.cup-scene'),{athlete:getAthlete(),signal,paused:()=>cancellation.open,
    onExit:mountTown,onWin:()=>{
     state={...state,sofiaBeaten:true};
     save();
    },
   });
  },{once:true,signal:mapSignal});
 }

 function mountParty(){
  const signal=changeScene(partyMarkup);
  playParty(by('.cup-scene'),{athlete:getAthlete(),signal,paused:()=>cancellation.open,
   onExit:mountTown,replay:mountParty,onWin:()=>{
    state=partyOutcome(state,'player');
    save();
   },
  });
 }

 function mountChampion(){
  changeScene(`<div class="cup-layout cup-win">
   <div class="cup-screen cup-win-art">
    <img src="${championArt}" width="1200" height="800"
     alt="A delegação do Rino canta e brinda ao troféu dentro do ônibus durante a descida noturna da serra.">
   </div>
   <aside class="cup-panel">
    <h2>Rino Finanças</h2>
    <p>Vitória nas quatro quadras de Vassouras.</p>
    <button type="button" class="primary cup-action">NOVA SUPERCOPA</button>
    <button type="button" class="secondary cup-duel-replay" data-explore>EXPLORAR VASSOURAS</button>
   </aside>
  </div>`,'Campeões da Supercopa');
  root.scrollTop=0;
  by('.cup-action').onclick=()=>{
   const beaten=state.sofiaBeaten===true;
   state={...newTournament(),...(beaten?{sofiaBeaten:true}:{})};
   walkedForEncounter=0;
   save();
   open();
  };
  by('[data-explore]').onclick=mountTown;
  by('#cupTitle').focus({preventScroll:true});
 }

 return {
  open,hide,askCancel,
  fixture:()=>currentFixture(state),
  record(won){
   state=matchOutcome(state,won);
   save();
   return state.phase==='champion';
  },
 };
}
