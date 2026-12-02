import './style.css';
import {tournament,townSize,startPosition,newTournament,readTournament,writeTournament,nextStop,currentFixture,matchOutcome,partyStop,partyOutcome} from './course.js';
import {runScene,movement,stickMarkup} from './scene.js';
import {newDrive,drive,drawDrive,driveProgress,roadSize} from './bus.js';
import {buildTown,drawTown,walkTown} from './town.js';
import {partyMarkup,playParty} from './party-view.js';

export function createSupercopa(host,{playMatch,returnToMenu,getAthlete}){
 let storage;
 try{storage=window.localStorage;}catch{}
 let state=readTournament(storage);
 let screen;
 const root=document.createElement('section');
 root.className='cup-mode hidden';
 root.setAttribute('aria-labelledby','cupTitle');
 root.innerHTML=`<div class="cup-content">
  <header class="cup-header">
   <h1 id="cupTitle">SUPERCOPA</h1>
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
  save();
  returnToMenu();
 });

 function askCancel(){
  if(cancellation.open)return;
  cancellation.returnValue='';
  cancellation.showModal();
 }

 function save(){writeTournament(storage,state);}

 function changeScene(markup){
  screen?.abort();
  screen=new AbortController();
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
  const stop=nextStop(state);
  const fixture=currentFixture(state);
  const checkpoint=state.position;
  const signal=changeScene(`<div class="cup-layout">
   <div class="cup-screen"><canvas width="${townSize.width}" height="${townSize.height}" tabindex="0" role="img" aria-label="Mapa caminhável de Vassouras"></canvas></div>
   <aside class="cup-panel"><h2>Vassouras</h2>
    <p><strong>${stop.name}</strong> é o seu próximo destino. Siga o marcador laranja.</p>
    <p class="cup-keyboard">Ande com WASD ou as setas. Pressione Enter na entrada.</p>
    <ol class="cup-itinerary">${tournament.map((venue,i)=>`<li${i===state.round?' aria-current="step"':''}>
     ${venue.name}${i<state.round?' <span aria-label="Vitória">✓</span>':''}</li>`).join('')}</ol>
    <p class="cup-party-goal">${state.partyWon?'✓ Vira-copo vencido.':'Vença o vira-copo para liberar a final.'}</p>
    ${stickMarkup}
    <button type="button" class="primary cup-action" data-match disabled>${fixture?'JOGAR PARTIDA':'FINAL BLOQUEADA'}</button>
    <button type="button" class="secondary cup-duel-replay" data-party disabled>ENTRAR NA FESTA</button>
   </aside>
  </div>`);
  const match=by('[data-match]'), party=by('[data-party]'), ctx=by('canvas').getContext('2d'), art=buildTown();
  ctx.canvas.focus({preventScroll:true});
  window.addEventListener('pagehide',save,{signal});
  const direction=movement(by('.cup-stick'),signal);
  let time=0;
  function enter(destination,action){
   if(action.disabled||document.querySelector('dialog[open]'))return;
   state.position={...destination.door};
   save();
   if(destination===partyStop)mountParty();
   else playMatch();
  }
  match.onclick=()=>enter(fixture,match);
  party.onclick=()=>enter(partyStop,party);
  window.addEventListener('keydown',event=>{
   if(event.key!=='Enter'||event.repeat||event.target instanceof HTMLButtonElement)return;
   const nearby=party.disabled?match:party;
   if(nearby.disabled)return;
   event.preventDefault();
   nearby.click();
  },{signal});
  runScene(signal,dt=>{
   const v=direction();
   if(!document.querySelector('dialog[open]'))state.position=walkTown(state.position,v,dt);
   time+=dt;
   drawTown(ctx,art,state.position,time,v,stop);
   const closeTo=destination=>Math.hypot(state.position.x-destination.door.x,state.position.y-destination.door.y)<=20;
   match.disabled=!fixture||!closeTo(fixture);
   party.disabled=!closeTo(partyStop);
  });
  drawTown(ctx,art,checkpoint,0,{x:0,y:0},stop);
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
  changeScene(`<div class="cup-champion"><h2>Campeões da Supercopa</h2>
   <p>O Rino Finanças venceu nas quatro quadras de Vassouras.</p>
   <button type="button" class="primary cup-action">NOVA SUPERCOPA</button></div>`);
  by('.cup-action').onclick=()=>{
   state=newTournament();
   save();
   open();
  };
  by('.cup-action').focus({preventScroll:true});
 }

 return {
  open,hide,askCancel,
  fixture:()=>currentFixture(state),
  record(won){state=matchOutcome(state,won);save();},
 };
}
