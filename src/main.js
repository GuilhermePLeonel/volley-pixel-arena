import {career,isQuickMatch,matchProgress} from './progression.js';
import xandaoPortrait from './assets/xandao-retrato.png';
import xandaoDeparture from './assets/xandao-despedida.png';
import petition from './assets/xandao-abaixo-assinado.png';
import './style.css';
import {rotations} from './tactics.js';
import {clamp,BEACH_LENGTH,BEACH_WIDTH} from './physics.js';
import {courtAim,installTouchControls,mobileAction} from './touch-controls.js';
import {playExplosion} from './audio.js';
import {playVictory,victoryMarkup} from './celebration.js';
import {athleteById,beachPartner} from './roster.js';
import {homeTeam,opponents} from './teams.js';
import {drills,serveGuide} from './training-options.js';
import rinoIcon from './assets/volley-rino.png';
import {installPicker,portrait} from './picker.js';
const app=document.querySelector('#app');
app.innerHTML=`<div id="stage"></div><div class="grain"></div><header class="topbar"><div class="brand"><img class="brand-mark" src="${rinoIcon}" alt=""><div><b>VOLLEY <em>RINO</em></b><small>ARENA · 3D</small></div></div><div class="top-right"><span class="live-dot"></span><span class="venue">QUADRA CENTRAL</span><span class="divider"></span> <button id="helpBtn">CONTROLES</button></div></header><main id="menu" class="menu"><div class="menu-intro"><div class="eyebrow"><span></span> O JOGO É SEU</div><h1>ENTRE<br><span class="title-line">EM <i>QUADRA.</i></span></h1><p>Monte sua jogada, encontre o espaço e faça a bola cair. Uma experiência de vôlei em 3D para jogar no navegador.</p></div><div class="menu-setup"><div class="team-selectors">
 <div class="fixed-team"><small>SEU TIME</small><strong>${homeTeam.name}</strong></div>
 <label>ADVERSÁRIO<select id="rivalTeam"></select></label>
<label>DIFICULDADE<select id="difficulty"><option>Normal</option><option>Fácil</option><option>Difícil</option></select></label></div><div class="athlete-card" role="button" tabindex="0" aria-haspopup="dialog"><div id="athletePortrait" class="athlete-portrait"></div><div><small>ATLETA SELECIONADO</small><strong id="athleteName"></strong><span id="athletePosition"></span><span id="coachName" class="coach-name">TÉCNICO · JEFFERSON</span></div><b class="swap-player">TROCAR ↗</b></div><div class="menu-actions"><button id="play" class="primary">JOGAR PARTIDA <span>↗</span></button><button id="train" class="secondary">TREINAR</button><button id="career" class="secondary">CARREIRA</button><button id="beach" class="secondary" type="button">PRAIA 2×2</button><button id="supercopa" class="secondary" type="button">SUPERCOPA</button></div><label class="check"><input id="quick" type="checkbox" checked> PARTIDA RÁPIDA <span>· SET ATÉ 7 PONTOS</span></label><div class="menu-note"><b>01 / RINO FINANÇAS</b><span>TECLADO + MOUSE</span></div></div></main><div id="hud" class="hud hidden">
 <div class="hud-top">
  <div class="scoreboard">
   <div class="score" aria-label="Placar">
    <div class="team"><span id="homeChip" class="team-chip"></span><div><small>SEU TIME</small><b id="homeName"></b></div></div>
    <strong id="scoreA">0</strong>
    <div class="score-mid"><small>SETS</small><b id="sets">0 : 0</b></div>
    <strong id="scoreB">0</strong>
    <div class="team rival"><div><small>ADVERSÁRIO</small><b id="rivalName"></b></div><span id="rivalChip" class="team-chip"></span></div>
   </div>
   <div class="match-meta"><span id="serve">● SAQUE RINO FINANÇAS</span><span id="touches">0 / 3 TOQUES</span><span id="rotation">ROTAÇÃO P1</span></div>
   <div class="cup-match-venue hidden" id="matchVenue"></div>
  </div>
  <section id="trainingPanel" class="training-panel hidden" aria-label="Configuração de treino">
   <div class="training-selects">
    <label>Exercício<select id="trainingDrill"></select></label>
    <label id="trainingPositionLabel"><span id="trainingPositionTitle"></span><select id="trainingPosition"></select></label>
    <label id="trainingVariationLabel"><span id="trainingVariationTitle"></span><select id="trainingVariation"></select></label>
   </div>
   <div class="training-actions">
    <details id="trainingHelp" class="training-help"><summary>Como treinar</summary><dl id="trainingGuide"></dl></details>
    <button id="trainingStop" type="button" class="secondary">Parar treino</button>
   </div>
  </section>
  <button id="pauseTouch" class="pause-touch" type="button" aria-label="Opções da partida">Ⅱ</button>
  <div class="game-status">
   <div class="game-message" id="message" role="status"></div>
   <button type="button" id="beachTip" class="hidden" aria-haspopup="dialog" title="Pausar e ver as dicas da dupla">? DICAS</button>
   <button id="playAgain" class="primary match-restart hidden" type="button">JOGAR DE NOVO</button>
  </div>
 </div>
 <div class="player-info"><span class="mini-label">VOCÊ EM QUADRA</span><strong id="playerRole">PONTEIRO</strong><span id="hint">Aproxime-se da bola para jogar</span></div>

 <div class="bottom-right"><span><kbd>W A S D</kbd> MOVER</span><span><kbd>ESPAÇO</kbd> SALTAR</span><span><kbd>ESC</kbd> PAUSAR</span></div>
 <div class="mobile-controls" id="mobileControls">
  <div class="move-controls">
   <span class="move-help">MOVER · CORRER</span>
   <div id="joystick" class="joystick" role="application" aria-label="Analógico para andar e correr"><span class="joystick-cross"></span><span class="joystick-knob" id="joystickKnob"></span></div>
  </div>
  <div class="action-controls">
   <span class="touch-aim-help" id="touchHelp">ARRASTE PARA MIRAR</span>
   <div class="action-buttons">
    <button id="jumpTouch" class="touch-button jump-touch" type="button" aria-label="Pular ou mergulhar">PULAR</button>
    <button id="attackTouch" class="touch-button attack-touch" aria-label="Tocar na bola. Arraste para ajustar a mira"><span id="aimKnob" class="aim-knob"><span>TOCAR</span></span></button>
   </div>
  </div>
 </div>
</div><div class="corner-label">VOLLEY RINO <span>✳</span> TEMPORADA 01</div><div id="pause" class="modal hidden"><div><small>TEMPO TÉCNICO</small><h2>JOGO PAUSADO</h2><button id="resume" class="primary">CONTINUAR</button><button id="restart" class="secondary">NOVA PARTIDA</button><button id="back" class="textbtn">VOLTAR AO MENU</button><button id="cancelCupPause" class="textbtn hidden" type="button">CANCELAR SUPERCOPA</button></div></div><div id="help" class="modal hidden"><div><small>GUIA RÁPIDO</small><h2>COMO JOGAR</h2><p class="touch-guide">No celular, arraste o analógico à esquerda para andar ou correr. Toque em PULAR para saltar ou mergulhar como líbero. Nas partidas, use ROLAR no chão para defender na direção do analógico. A partir do segundo toque da equipe, pule e use ATACAR. Arraste para mirar e solte para bater. Você também pode tocar na quadra para mirar.</p><p class="desktop-guide"><b>W A S D</b> move em velocidade máxima em relação à câmera. <b>Espaço</b> salta ou mergulha.</p><p class="desktop-guide">Segure Espaço e solte para saltar. Segure o botão esquerdo e solte para bater. Metade da carga dá um ataque amarelo e a carga completa dá um azul. No saque, carregue uma vez para lançar e outra para bater. Use o botão direito para mergulhar na direção do movimento.</p><p>No chão, o toque para o outro lado sai como largada.</p><p class="touch-guide">No ar, a batida é média. Acerte a bola no topo do salto para a cortada máxima e o rastro de cometa. O contorno dourado indica o ápice. Para a cortada especial, corra antes de pular e acerte no ápice. No saque, o brilho indica a janela de força máxima.</p><p>Nos dois primeiros contatos, a bola em queda sobe automaticamente quando entra no seu alcance. O terceiro toque é manual. O círculo verde marca o destino do levantamento e o rótulo identifica quem deve atacar.</p><button id="closeHelp" class="primary">ENTENDI</button></div></div>
<div id="result" class="modal hidden" role="dialog" aria-modal="true" aria-labelledby="resultTitle"><div>
 <h2 id="resultTitle"></h2><div id="resultContent"></div>
 <div class="result-actions"><button id="resultNext" class="primary"></button><button id="resultBack" class="textbtn">VOLTAR AO MENU</button><button id="cancelCupResult" class="textbtn hidden" type="button">CANCELAR SUPERCOPA</button></div>
</div></div>
<div class="menu-backdrop" style="--rino-mark:url('${rinoIcon}')" aria-hidden="true"></div>
<dialog id="beachHelp" aria-labelledby="beachHelpTitle">
 <h2 id="beachHelpTitle">JOGADAS DA DUPLA</h2>
 <dl>
 <dt class="desktop-guide">CARGA NO DESKTOP</dt><dd class="desktop-guide">Segure Espaço e solte para pular. Segure o botão esquerdo e solte no contato. De 50% até 99% o ataque é amarelo. Com 100%, é azul.</dd>
 <dt>SAQUE</dt><dd>Você tem 10 s para sacar e pode recuar 5 m. Os bots têm até 8 s. <span class="desktop-guide">Mire e segure o botão esquerdo. Solte para lançar e carregue novamente para bater. Pode carregar o salto junto.</span><span class="touch-guide">Toque para sacar parado ou pule para lançar, pule de novo e bata no alto.</span></dd>
 <dt>DEFESA</dt><dd>Após o golpe, a mira vermelha indica onde a bola vai cair. Um fecha a rede, o outro cobre o fundo. A defesa automática só funciona no chão.</dd>
 <dt>BLOQUEIO</dt><dd>No computador, pule junto à rede e segure o botão direito no ar. Use A ou D para direcionar as mãos.</dd>
 <dt>CELULAR</dt><dd>No chão, use ROLAR na direção do analógico. A partir do segundo toque da dupla, pule e use ATACAR.</dd>
 <dt>1 · RECEPÇÃO</dt><dd>Entre sob a bola para passar. Quem recebe vai atacar. Avance para a rede enquanto a dupla se prepara.</dd>
 <dt>2 · LEVANTAMENTO</dt><dd>Se a dupla recebeu, vá ao círculo branco. Basta ficar sob a bola. O alvo fica a meio caminho entre o parceiro e a rede, na mesma direção lateral. Ele não se move depois do toque.</dd>
 <dt>ATAQUE DE SEGUNDA</dt><dd>Passe perto da rede? Salte e bata antes do toque automático. Se errar, fique sob a bola para ainda levantar.</dd>
 <dt>3 · FINALIZAÇÃO</dt><dd>Vá ao alvo verde, pule e bata no alto com o clique esquerdo ou o botão ATACAR. O terceiro toque é manual.</dd>
 </dl><form method="dialog"><button class="primary">VOLTAR AO JOGO</button></form>
</dialog>
<dialog id="beachMenu" aria-labelledby="beachTitle">
 <form method="dialog"><button aria-label="Voltar ao menu">×</button></form>
 <small>AREIA · DUPLAS · ${BEACH_LENGTH} × ${BEACH_WIDTH} M</small>
 <h2 id="beachTitle">VÔLEI DE PRAIA</h2>
 <p id="beachTeams"></p>
 <button id="choosePartner" type="button" aria-haspopup="dialog"><i id="partnerIcon"></i><span>SUA DUPLA<strong id="partnerName"></strong></span><b>TROCAR ↗</b></button>
 <button class="primary" data-mode="beach">JOGAR 2×2 ↗</button>
 <h3>TREINO DE DUPLAS</h3>
 <p>Sem placar. Escolha um exercício para repetir.</p>
 <div class="beach-lessons">
 <button data-mode="beach-receive"><b>01</b> Receber e atacar</button>
 <button data-mode="beach-set"><b>02</b> Levantar</button>
 <button data-mode="beach-second"><b>03</b> Atacar de segunda</button>
 </div>
 <details open><summary>Como jogar em dupla</summary>
 <p class="desktop-guide">No saque, segure o botão esquerdo e solte para lançar. Carregue de novo para bater. Segure e solte Espaço para saltar. Amarelo a partir de 50% e azul com 100%.</p>
 <p>Quem recebe vira atacante. A dupla levanta. Entre no círculo branco sob o passe e aguarde, sem apertar nada.</p>
 <p>O alvo verde fica a meio caminho entre o parceiro e a rede. Ele fica fixo no instante do toque.</p>
 <p>Para atacar de segunda, pule e bata antes do levantamento. Se errar, aterrisse sob a bola para levantar.</p></details>
</dialog>
<dialog id="matchLoader" aria-labelledby="loadTitle">
 <div class="loading-panel">
  <img src="${rinoIcon}" alt="" width="96" height="96">
  <h2 id="loadTitle" tabindex="-1">Preparando a quadra</h2>
  <div id="loadStatus" class="load-status">
   <div class="load-progress-label">
    <span id="loadDetail">Carregando o jogo</span><span id="loadPercent" aria-hidden="true">0%</span>
   </div>
   <progress id="loadProgress" max="100" value="0" aria-label="Preparação da partida" aria-describedby="loadDetail"></progress>
  </div>
  <p id="loadError" class="hidden" role="alert"></p>
  <div id="loadActions" class="hidden">
   <button id="loadStart" class="primary hidden" type="button">COMEÇAR JOGO</button>
   <button id="loadRetry" class="primary" type="button">TENTAR DE NOVO</button>
   <button id="loadBack" class="textbtn" type="button">VOLTAR AO MENU</button>
  </div>
 </div>
</dialog>`;
let game,view,tactics,cup;
let active=false,loading=false,audio=null;
function unlockAudio(){
 try{
  if(!audio&&typeof AudioContext==='function')audio=new AudioContext();
  audio?.resume().catch(()=>{});
 }catch{}
}
function sound(type,position){
 if($('matchLoader').open)return;
 if(type==='point')view.showCoachReaction(position?.team,game.xandao);
 if(type==='impact'){
  if(audio)playExplosion(audio);
  return;
 }
 if(!audio)return;
 const tone=audio.createOscillator(),gain=audio.createGain();
 const frequency={hit:190,pass:300,serve:240,point:520,net:120,jump:200,block:145}[type]??200;
 const start=audio.currentTime;
 tone.type='triangle';
 tone.frequency.setValueAtTime(frequency,start);
 tone.frequency.exponentialRampToValueAtTime(frequency*.65,start+.12);
 gain.gain.setValueAtTime(.025,start);
 gain.gain.exponentialRampToValueAtTime(.001,start+.13);
 tone.connect(gain).connect(audio.destination);
 tone.start(start);
 tone.stop(start+.14);
}
const $=id=>document.getElementById(id);
const drillSelect=$('trainingDrill'),positionSelect=$('trainingPosition'),variationSelect=$('trainingVariation');
drillSelect.replaceChildren(...Object.entries(drills).map(([id,drill])=>new Option(drill.label,id)));

function fillGuide(list,guide){
 list.replaceChildren(...guide.flatMap(([name,description])=>{
  const term=document.createElement('dt'),definition=document.createElement('dd');
  term.textContent=name;definition.textContent=description;
  return [term,definition];
 }));
}
const serveHelp=document.createElement('details');
serveHelp.className='serve-help';
serveHelp.innerHTML='<summary>Tipos de saque</summary><dl></dl>';
fillGuide(serveHelp.querySelector('dl'),serveGuide);
$('closeHelp').before(serveHelp);

function showDrillOptions(){
 const drill=drills[drillSelect.value];
 function fillOptions(select,label,title,caption,choices){
  $(label).classList.toggle('hidden',!choices);
  $(title).textContent=caption??'';
  select.replaceChildren(...(choices??[]).map(option=>new Option(option.label,option.id)));
 }
 fillOptions(positionSelect,'trainingPositionLabel','trainingPositionTitle',drill.position,drill.options);
 fillOptions(variationSelect,'trainingVariationLabel','trainingVariationTitle',drill.variation,drill.variations);
 fillGuide($('trainingGuide'),drill.guide);
}

function changeDrill(){
 if(!active||!game.training)return;
 resetInput();
 game.configure(drillSelect.value,positionSelect.value,variationSelect.value);
 $('hud').classList.toggle('is-block-drill',game.drill==='block');
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
 updateHUD();
}
drillSelect.onchange=()=>{showDrillOptions();changeDrill()};
positionSelect.onchange=variationSelect.onchange=changeDrill;
$('trainingStop').onclick=showMenu;
const progressKey='volley-rino-progress-v1';
let saved;
try{saved=JSON.parse(localStorage.getItem(progressKey));}catch{}
let progress={
 stage:Number.isInteger(saved?.stage)?Math.max(0,Math.min(career.length,saved.stage)):0,
 losses:Number.isInteger(saved?.losses)?Math.max(0,Math.min(3,saved.losses)):0,
 xandao:saved?.xandao===true,
};
let mode='match',warmup=0,resultHandled=false;
let stopVictory;
function saveProgress(){
 try{localStorage.setItem(progressKey,JSON.stringify(progress));}catch{}
 updateProgressMenu();
}
function updateProgressMenu(){
 updateCoachName();
 $('career').textContent=progress.stage===career.length?'PÓDIO':progress.stage?'CONTINUAR CARREIRA':'CARREIRA';
}
function updateCoachName(){
 $('coachName').textContent=progress.xandao&&$('quick').checked?'TÉCNICO · XANDÃO':'TÉCNICO · JEFFERSON';
}
updateProgressMenu();
$('quick').addEventListener('change',updateCoachName);
function closeVictory(){
 stopVictory?.();
 stopVictory=undefined;
 $('result').classList.remove('has-victory');
}
function showResult(title,content,label,next){
 closeVictory();
 $('resultTitle').textContent=title;
 $('resultContent').innerHTML=content;
 const nextButton=$('resultNext');
 nextButton.textContent=label;
 nextButton.onclick=next;
 nextButton.classList.toggle('hidden',!next);
 $('cancelCupResult').classList.toggle('hidden',!active||mode!=='supercopa');
 $('result').classList.remove('hidden');
 (next?nextButton:$('resultBack')).focus({preventScroll:true});
}
function showPodium({preview=false}={}){
 const silver=opponents.find(team=>team.id===career[3].rivalTeam);
 const bronze=opponents.find(team=>team.id===career[2].rivalTeam);
 showResult('CAMPEÕES DA CARREIRA',`<div class="victory-layout">${victoryMarkup}
  <div class="victory-ranking">
   <div class="podium" aria-label="Pódio da carreira">
    <div class="podium-silver"><span aria-label="Prata">🥈</span><strong>${silver.name}</strong><b>2º</b></div>
    <div class="podium-gold"><span aria-label="Ouro">🥇</span><strong>${homeTeam.name}</strong><b>1º</b></div>
    <div class="podium-bronze"><span aria-label="Bronze">🥉</span><strong>${bronze.name}</strong><b>3º</b></div>
   </div>
   <p>4º Phanters · 5º Humanas</p>
  </div>
 </div>`,'NOVA CARREIRA',preview?null:()=>{
  progress.stage=0;
  saveProgress();
  start('career');
 });
 $('result').classList.add('has-victory');
 stopVictory=playVictory($('resultContent').querySelector('.victory-show'));
}
function finishMatch(){
 if(resultHandled||!game.rules.over)return;
 resultHandled=true;
 const won=game.rules.sets[0]>game.rules.sets[1];
 if(mode==='supercopa'){
  if(cup.record(won)){
   showMenu();
   openSupercopa();
   return;
  }
  showResult(won?'VITÓRIA NA SUPERCOPA':'DERROTA NA SUPERCOPA',
   won?'<p>Partida concluída. Volte ao mapa para continuar.</p>':'<p>A partida continua disponível na entrada do ginásio.</p>',
   'VOLTAR À SUPERCOPA',()=>{
    showMenu();
    openSupercopa();
   });
  return;
 }
 const previous=progress;
 progress=matchProgress(progress,{won,mode,quick:game.rules.quick});
 saveProgress();
 if(!previous.xandao&&progress.xandao){
  showResult('VOCÊ DESBLOQUEOU UM NOVO TÉCNICO',`<img class="unlock-portrait" src="${xandaoPortrait}" alt="Retrato pixelado do Xandão">
   <strong class="unlock-name">Lendário treinador XANDÃAAAO</strong>
   <p>Após uma sequência de derrotas, volte às suas origens e treine fundamento incessantemente para que possa reaprender a jogar vôlei.</p>`,'JOGAR DE NOVO',()=>start('match'));
 }else if(previous.xandao&&!progress.xandao){
  game.xandao=false;
  showResult('JEFFERSON ESTÁ DE VOLTA',`<p>Agora o time já é digno de buscar outros horizontes.</p>
   <div class="farewell-art">
    <img src="${petition}" alt="Abaixo-assinado fictício pela saída do Xandão">
    <img src="${xandaoDeparture}" alt="Xandão indo embora da quadra, triste e com a cabeça baixa">
   </div>`,'JOGAR DE NOVO',()=>start('match'));
 }else if(mode==='career'){
  if(progress.stage===career.length){showPodium();return;}
  const next=opponents.find(team=>team.id===career[progress.stage].rivalTeam);
  showResult(won?'VITÓRIA':'DERROTA',`<p>${won?'Próximo adversário':'Revanche'} · ${next.name}</p>`,won?'PRÓXIMA PARTIDA':'TENTAR DE NOVO',()=>start('career'));
 }
}
let selectedAthlete=athleteById('leonel');
function updateAthleteCard(athlete){
 selectedAthlete=athlete;
 portrait($('athletePortrait'),athlete);
 $('athleteName').textContent=athlete.name;
 $('athletePosition').textContent=athlete.role;
}
updateAthleteCard(selectedAthlete);
const openPicker=installPicker($,()=>selectedAthlete,updateAthleteCard);
let partner=beachPartner(selectedAthlete.id);
function showPartner(athlete){
 partner=beachPartner(selectedAthlete.id,athlete.id);
 portrait($('partnerIcon'),partner);
 $('partnerName').textContent=partner.name;
 $('beachTeams').textContent=selectedAthlete.name+' e '+partner.name+' × '+$('rivalTeam').selectedOptions[0].text;
}
$('choosePartner').onclick=()=>openPicker(partner,showPartner,selectedAthlete.id);
$('rivalTeam').replaceChildren(...opponents.map(team=>new Option(team.name,team.id)));

function showMatchTeams([home,rival]){
 for(const [prefix,team] of [['home',home],['rival',rival]]){
  const name=$(prefix+'Name');
  name.textContent=team.shortName;
  name.title=team.name;
  $(prefix+'Chip').style.background=team.primary;
 }
}

const touchLayout=window.matchMedia('(pointer: coarse), (max-width: 700px), (max-height: 500px) and (max-width: 900px)');

function setLoadProgress(value,detail){
 $('loadProgress').value=value;
 $('loadPercent').textContent=value+'%';
 $('loadDetail').textContent=detail;
}

function reportMatchAssets(ready,total){
 const value=total?Math.round(20+65*ready/total):85;
 const detail=total?`Arquivos prontos: ${ready} de ${total}`:'Recursos da partida prontos';
 setLoadProgress(value,detail);
}

function beginPlay(){
 $('matchLoader').close();
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
 last=performance.now();
 acc=0;
 requestAnimationFrame(frame);
}

// A tab open across a deployment can still point at deleted, hashed bundles.
function refreshMatch(nextMode){
 const url=new URL(location.href);
 url.searchParams.set('reloadMatch',Date.now());
 try{
  sessionStorage.setItem('matchRetry',JSON.stringify({mode:nextMode,athlete:selectedAthlete.id,
   partner:partner.id,rival:$('rivalTeam').value,level:$('difficulty').value,quick:$('quick').checked}));
 }catch{}
 location.replace(url);
}

async function start(nextMode,recovered=false){
 if(loading)return;
 if(nextMode==='career'&&progress.stage===career.length){showPodium();return;}
 const fixture=nextMode==='supercopa'?cup?.fixture():null;
 if(nextMode==='supercopa'&&!fixture)return;
 loading=true;
 const loader=$('matchLoader');
 loader.classList.remove('is-ready');
 $('loadError').classList.add('hidden');
 let stageName='arquivos do jogo';
 $('loadTitle').textContent='Preparando a quadra';
 $('loadStatus').classList.remove('hidden');
 $('loadActions').classList.add('hidden');
 $('loadStart').classList.add('hidden');
 setLoadProgress(0,'Carregando o jogo');
 if(!loader.open)loader.showModal();
 $('loadTitle').focus();
 closeVictory();
 touch.reset();
 unlockAudio();

 try{
  const training=nextMode==='training',beach=nextMode.startsWith('beach');
  const [,engine,{View},{installTacticalPanel}]=await Promise.all([
   new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))),
   beach?import('./beach.js'):training?import('./training.js'):import('./game.js'),import('./view.js'),import('./tactical-debug.js'),
  ]);
  stageName='times';
  setLoadProgress(15,'Preparando os times');
  const stage=fixture??(nextMode==='career'?career[progress.stage]:null);
  const GameType=beach?engine.BeachGame:training?engine.TrainingGame:engine.Game;
  const nextGame=new GameType({desktopCharge:matchMedia('(pointer: fine)').matches,partner:beach?partner.id:null,beachDrill:beach?nextMode.split('-')[1]:null,role:selectedAthlete.role,athlete:selectedAthlete.id,difficulty:stage?.difficulty??$('difficulty').value,
   quick:stage?true:$('quick').checked,rivalTeam:stage?.rivalTeam??$('rivalTeam').value},sound);
  nextGame.xandao=progress.xandao&&isQuickMatch(nextMode,nextGame.rules.quick);
  if(training){
   drillSelect.value=nextGame.drill;
   showDrillOptions();
   $('trainingHelp').open=false;
  }

  stageName='gráficos 3D';
  if(!view){
   view=new View($('stage'),nextGame.players);
   bindCourtInput(view.renderer.domElement);
   tactics=installTacticalPanel({getGame:()=>game,isActive:()=>active&&!game?.training&&!game?.beach,resetInput:()=>{
    touch.reset();game.keys={};game.paused=false;$('pause').classList.add('hidden');
   }});
  }
  stageName='imagens da partida';
  await view.prepareMatch(nextGame,reportMatchAssets);
  stageName='quadra';
  setLoadProgress(90,'Montando a quadra');
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  view.resetMatchArt(nextGame);
  view.setVenue(beach?'beach':fixture?.id);
  view.render(nextGame,nextGame.xandao?0:null);
  if(view.renderer.getContext().isContextLost())throw new Error('WebGL interrompido');
  game=nextGame;
  mode=nextMode;
  resultHandled=false;
  warmup=game.xandao?10:0;
  active=true;
  if(fixture)cup.hide();
  $('matchVenue').textContent=beach?(game.drill?'TREINO DE PRAIA':'PRAIA 2×2'):fixture?'SUPERCOPA · '+fixture.name:'';
  $('matchVenue').classList.toggle('hidden',!fixture&&!beach);
  $('cancelCupPause').classList.toggle('hidden',!fixture);
  showMatchTeams(game.teams);
  tactics.sync();
  app.classList.add('is-playing');
  $('menu').classList.add('hidden');
  $('hud').classList.remove('hidden');
  $('hud').classList.toggle('is-training',training);
  $('hud').classList.toggle('on-sand',beach);
  $('hud').classList.toggle('sand-practice',!!game.options.beachDrill);
  $('beachTip').classList.toggle('hidden',!beach);
  $('hud').classList.remove('is-block-drill');
  $('trainingPanel').classList.toggle('hidden',!training);
  $('restart').textContent=training||game.options.beachDrill?'REINICIAR TREINO':'NOVA PARTIDA';
  $('pauseTouch').setAttribute('aria-label',training?'Pausar treino':'Opções da partida');
  $('pause').classList.add('hidden');
  $('result').classList.add('hidden');
  updateHUD();
  setLoadProgress(100,'Quadra pronta');
  if(training)beginPlay();
  else{
   loader.classList.add('is-ready');
   $('loadTitle').textContent=beach?(game.drill?game.message:'Praia 2×2'):fixture?'Rino × '+nextGame.teams[1].name:'Quadra pronta';
   $('loadStatus').classList.add('hidden');
   $('loadRetry').classList.add('hidden');
   $('loadStart').classList.remove('hidden');
   $('loadActions').classList.remove('hidden');
   $('loadStart').focus();
  }
 }catch(error){
  console.error('Erro ao preparar a partida',error);
  const modules=stageName==='arquivos do jogo';
  const graphics=/webgl/i.test(error?.message);
  if(modules&&!recovered&&navigator.onLine&&nextMode.startsWith('beach')){
   refreshMatch(nextMode);
   return;
  }
  $('loadError').textContent=!navigator.onLine?'Sem conexão. Reconecte-se e tente de novo.':
   graphics?'O navegador não conseguiu iniciar o WebGL 2. Feche outras abas e tente novamente.':
   modules?'Falha ao baixar os arquivos do jogo. Tente de novo para atualizar a página.':
   'Etapa: '+stageName+' · '+(error?.message||'Falha ao carregar um recurso.').slice(0,120);
  $('loadError').classList.remove('hidden');
  $('loadTitle').textContent='Não foi possível carregar a partida';
  $('loadStatus').classList.add('hidden');
  $('loadRetry').classList.remove('hidden');
  $('loadActions').classList.remove('hidden');
  $('loadRetry').onclick=()=>(modules||graphics)&&nextMode!=='supercopa'?refreshMatch(nextMode):start(nextMode);
  $('loadRetry').focus();
 }finally{
  loading=false;
 }
}
$('play').onclick=()=>start('match');
$('beachTip').onclick=()=>{
 if(!game?.beach||game.paused||game.rules.over)return;
 game.paused=true;
 resetInput();
 $('beachHelp').showModal();
};
$('beachHelp').onclose=()=>{game.paused=false;resetInput()};
$('beach').onclick=()=>{
 showPartner(partner);
 $('beachMenu').showModal();
};
for(const button of $('beachMenu').querySelectorAll('[data-mode]'))button.onclick=()=>{
 $('beachMenu').close();
 start(button.dataset.mode);
};
$('train').onclick=()=>start('training');
$('career').onclick=()=>start('career');
$('supercopa').onclick=openSupercopa;
$('cancelCupPause').onclick=$('cancelCupResult').onclick=()=>cup?.askCancel();
$('resume').onclick=()=>{game.paused=false;$('pause').classList.add('hidden')};
$('restart').onclick=()=>{
 if(!game.training){start(mode);return;}
 game.paused=false;
 $('pause').classList.add('hidden');
 changeDrill();
};
$('playAgain').onclick=()=>start(mode);
$('matchLoader').addEventListener('cancel',event=>event.preventDefault());
$('loadStart').onclick=()=>{
 if(loading||!active||!$('matchLoader').open)return;
 unlockAudio();
 beginPlay();
};
$('back').onclick=$('resultBack').onclick=$('loadBack').onclick=showMenu;
function showMenu(){
 game?.cancelCharges?.();
 $('matchLoader').close();
 cup?.hide();
 closeVictory();
 touch.reset();
 active=false;
 if(game){game.xandao=false;game.paused=false;}
 warmup=0;
 $('result').classList.add('hidden');
 if(game)tactics.sync();
 app.classList.remove('is-playing');
 $('pause').classList.add('hidden');
 $('hud').classList.add('hidden');
 $('menu').classList.remove('hidden');
}

async function openSupercopa(){
 if(active||loading)return;
 const button=$('supercopa');
 button.disabled=true;
 try{
  if(!cup){
   const {createSupercopa}=await import('./supercopa/index.js');
   cup=createSupercopa(app,{playMatch:()=>start('supercopa'),returnToMenu:showMenu,
    getAthlete:()=>selectedAthlete});
  }
  if(active||loading)return;
  $('menu').classList.add('hidden');
  cup.open();
 }catch(error){
  console.error('Erro ao abrir a Supercopa',error);
  showMenu();
  showResult('SUPERCOPA INDISPONÍVEL','<p>Não foi possível abrir o campeonato.</p>','TENTAR DE NOVO',()=>{
   showMenu();
   openSupercopa();
  });
 }finally{
  button.disabled=false;
 }
}
$('helpBtn').onclick=()=>{touch.reset();$('help').classList.remove('hidden');if(active){game.cancelCharges?.();game.paused=true}};
$('closeHelp').onclick=()=>{$('help').classList.add('hidden');if(active)game.paused=false};

function canPlay(){return active&&!$('matchLoader').open&&!game.paused&&!game.rules.over&&warmup<=0&&!game.liberoOff&&!game.controlled.hitHold&&!game.controlled.recoil}
function setAim(x,y,mobile=false){
 const point=view.pointer(x,y);
 if(!point)return;
 const aim=game.beach?point:mobile?courtAim(point):{x:clamp(point.x,-12,12),z:clamp(point.z,-7,7)};
 game.aim=game.beach?game.boundAim(aim):game.training?game.aimForDrill(aim):aim;
 }
function beginAim(){
 if(!canPlay())return false;
 const action=mobileAction(game);
 if(action==='ROLAR'){
  game.diveForward(true);
  return false;
 }
 if(action==='PASSE')return false;
 if(action==='BLOQ.')return game.beginBlock();
 game.aim=game.boundAim(game.aim);
 game.touchAiming=true;
 return true;
}
function cancelAim(){
 if(game){game.touchAiming=false;game.releaseBlock?.()}
}
function endAim(){
 const aiming=game.touchAiming;
 cancelAim();
 if(aiming&&canPlay()&&['SACAR','TOCAR','ATACAR'].includes(mobileAction(game)))game.userTouch();
}
function togglePause(){if(!active||!$('result').classList.contains('hidden'))return;game.paused=!game.paused;$('pause').classList.toggle('hidden',!game.paused)}
function moveAim(x,y,dt){
 if(!game.touchAiming)return;
 const angle=game.cameraYaw||0;
 const aim=game.boundAim({
  x:game.aim.x+(-y*Math.cos(angle)+x*Math.sin(angle))*18*dt,
  z:game.aim.z+(y*Math.sin(angle)+x*Math.cos(angle))*18*dt,
 });
 game.aim=game.beach?game.boundAim(aim):game.training?game.aimForDrill(aim):aim;
 }
const touch=installTouchControls({stick:$('joystick'),knob:$('joystickKnob'),attack:$('attackTouch'),
 aimKnob:$('aimKnob'),jump:$('jumpTouch'),pause:$('pauseTouch'),canPlay,
 move:(x,y)=>{if(game)game.touchMove={x,y}},aim:moveAim,beginAim,endAim,cancelAim,onJump:()=>game.special(),onPause:togglePause});
window.addEventListener('keydown',event=>{
 if(!active||document.querySelector('dialog[open]'))return;
 const key=event.key.toLowerCase();
 const interactive=event.target instanceof Element&&event.target.closest('button,select,input,summary');
 if(!interactive)game.keys[key]=true;
 if(key==='escape'||(key===' '&&!interactive))event.preventDefault();
 if(event.repeat)return;
 if(key===' '&&canPlay()&&!interactive){
  if(game.chargeEnabled)game.beginCharge('jump');
  else game.special();
 }
 if(key==='escape'){resetInput();togglePause();}
});
window.addEventListener('keyup',e=>{
 if(!game)return;
 game.keys[e.key.toLowerCase()]=false;
 if(e.key===' '&&game.chargeEnabled)game.releaseCharge('jump');
});
function resetInput(){if(game){game.keys={};game.cancelCharges?.();game.releaseBlock?.()}touch.reset()}
window.addEventListener('mouseup',e=>{if(e.button===2)game?.releaseBlock?.()});
window.addEventListener('pointercancel',()=>{game?.releaseBlock?.();game?.cancelCharges?.()});
window.addEventListener('blur',resetInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetInput()});
function bindCourtInput(canvas){
 canvas.addEventListener('pointerup',e=>{
  if(e.pointerType==='touch'||e.button!==0||!game?.chargeEnabled||game.charging.attack===null)return;
  if(!canPlay()){game.cancelCharges();return}
  setAim(e.clientX,e.clientY);
  game.releaseCharge('attack');
 });
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('pointermove',e=>{
  if(!active)return;
  if(e.pointerType==='touch'){
   if(e.buttons)setAim(e.clientX,e.clientY,true);
  }else if(!game.touchAiming)setAim(e.clientX,e.clientY);
 });
 canvas.addEventListener('pointerdown',e=>{
  if(!canPlay())return;
  if(e.pointerType==='touch'){
   e.preventDefault();
   setAim(e.clientX,e.clientY,true);
   canvas.setPointerCapture(e.pointerId);
  }else if(e.button===0){
   setAim(e.clientX,e.clientY);
   if(game.chargeEnabled){
    canvas.setPointerCapture(e.pointerId);
    game.beginCharge('attack');
   }else game.userTouch();
  }else if(e.button===2){
   e.preventDefault();
   if(!game.beginBlock?.())game.diveForward();
  }
 });
}
function updateHUD(){
 const rules=game.rules;
 const player=[game.playerName(game.controlled),game.controlled.role].filter(Boolean).join(' · ');
 $('playerRole').textContent=(game.liberoOff?'LÍBERO · FORA':player.toUpperCase())+(game.training?' · TREINO':mode==='career'?' · CARREIRA '+Math.min(career.length,progress.stage+(rules.over?0:1))+'/'+career.length:'');
 $('scoreA').textContent=rules.points[0];
 $('scoreB').textContent=rules.points[1];
 $('sets').textContent=rules.sets.join(' : ');
 $('serve').textContent='● SAQUE '+game.teams[rules.server].shortName.toUpperCase();
 $('touches').textContent=rules.touches+' / 3 TOQUES';
 $('rotation').textContent=game.beach?(game.serveSeconds!=null?Math.ceil(game.serveSeconds)+' s':'2×2'):'ROTAÇÃO '+rotations[rules.rotation[0]].name;
 if(game.beach&&game.drill){
  $('scoreA').textContent=$('scoreB').textContent='–';
  $('serve').textContent=({'receive':'RECEBER E ATACAR','set':'LEVANTAR','second':'ATAQUE DE SEGUNDA'})[game.drill];
  $('sets').textContent='2×2';
 }
 const message=warmup>0?`Aquecimento · ${Math.ceil(warmup)} s`:rules.over?'Fim de jogo':game.message;
 if($('message').textContent!==message)$('message').textContent=message;
 const hud=$('hud');
 if(rules.over&&!hud.classList.contains('is-ended'))touch.reset();
 hud.classList.toggle('is-ended',rules.over);
 $('playAgain').classList.toggle('hidden',!rules.over);
 const hint=matchHint();
 if($('hint').textContent!==hint)$('hint').textContent=hint;
 const action=mobileAction(game);
 const label=$('aimKnob').firstElementChild;
 if(label.textContent!==action){
  label.textContent=action;
  const help=action==='ROLAR'?'DIRECIONE E ROLE':action==='PASSE'?'PASSE AUTOMÁTICO':
   action==='BLOQ.'?'SEGURE PARA BLOQUEAR':'ARRASTE PARA MIRAR';
  $('touchHelp').textContent=help;
  $('attackTouch').setAttribute('aria-label',action+' · '+help);
 }
 const jump=$('jumpTouch');
 const jumpLabel=game.awaitUserServe&&!game.serveToss?'LANÇAR':'PULAR';
 if(jump.textContent!==jumpLabel){
  jump.textContent=jumpLabel;
  jump.setAttribute('aria-label',jumpLabel==='LANÇAR'?'Lançar a bola para o saque':'Pular ou mergulhar');
 }
}

function matchHint(){
 if(game.rules.over||warmup>0)return '';
 if(game.liberoOff)return 'AGUARDE O RETORNO DO LÍBERO';
 if(game.controlled.recoil)return 'RECUPERANDO DO IMPACTO';
 if(game.chargeEnabled&&game.awaitUserServe&&!game.serveToss)return 'MIRE E SEGURE O CLIQUE · SOLTE PARA LANÇAR';
 if(game.beach&&game.awaitUserServe&&!game.serveToss)return touchLayout.matches?'ANDE · LANCE OU SAQUE':'WASD PARA ANDAR · ESPAÇO LANÇA · CLIQUE SACA';
 if(game.chargeEnabled&&game.serveToss)return 'ESPAÇO CARREGA O SALTO · SOLTE O CLIQUE PARA SACAR';
 if(game.chargeEnabled&&game.ball.live&&!game.awaitUserServe&&game.ball.targetTeam===0&&game.nextTouchNumber()>1)
  return 'SEGURE E SOLTE · ESPAÇO PULA · CLIQUE ATACA';
 if(game.beach&&!game.awaitUserServe){
  if(!touchLayout.matches&&game.canDirectBlock())return 'SEGURE O BOTÃO DIREITO · A / D MOVEM AS MÃOS';
  if(game.rivalAim&&game.serveFlight)return 'MIRA VERMELHA · POSICIONE-SE PARA RECEBER';
  if(game.ball.live&&game.ball.targetTeam===0){
   if(game.rules.last===game.controlled.id)return game.nextTouchNumber()===2?'AVANCE · SUA DUPLA VAI LEVANTAR':'CUBRA O ATAQUE DA DUPLA';
   if(game.nextTouchNumber()===2)return 'CÍRCULO BRANCO · AGUARDE OU PULE E BATA';
   if(game.nextTouchNumber()===3)return 'ALVO VERDE · PULE E BATA';
   return 'FIQUE SOB A BOLA PARA PASSAR';
  }
  return 'VOCÊ E SUA DUPLA ALTERNAM OS TOQUES';
 }
 if(game.stage==='attack-pass')return 'ACOMPANHE O PASSE E ABRA A PASSADA';
 if(game.drill==='block')return touchLayout.matches?'ALINHE NA REDE · TOQUE EM PULAR':'ALINHE NA REDE · ESPAÇO PARA BLOQUEAR';
 if(touchLayout.matches){
  if(game.awaitUserServe)return game.serveToss?'PULAR PARA ALCANÇAR · TOCAR PARA BATER':'TOQUE PARA SACAR · LANCE PARA O SAQUE VIAGEM';
  if(!game.training)return 'ROLE PARA DEFENDER · PULE PARA ATACAR';
  return 'TOQUE PARA BATER · ARRASTE PARA MIRAR';
 }
 if(game.awaitUserServe)return game.serveToss?'ESPAÇO PARA SALTAR · CLIQUE AO ALCANÇAR A BOLA':'CLIQUE PARA SACAR · ESPAÇO PARA LANÇAR';
 if(!game.ball.live)return 'AGUARDE O SAQUE';
 const distance=Math.hypot(game.controlled.x-game.ball.x,game.controlled.z-game.ball.z);
 if(game.controlled.dive)return 'MERGULHO';
 return distance<1.15?'ESQUERDO TOCA · DIREITO MERGULHA':'APROXIME-SE OU USE O CLIQUE DIREITO';
}

let last=0,acc=0;
function frame(now){
 if(!active||$('matchLoader').open)return;
 const dt=Math.min((now-last)/1000,.1);
 last=now;
 acc+=dt;
 while(acc>=1/60){
  if(warmup>0){
   if(!game.paused)warmup=Math.max(0,warmup-1/60);
  }else{
   touch.update(1/60);
   game.update(1/60);
  }
  acc-=1/60;
 }
 view.render(game,warmup>0?10-warmup:null,canPlay());
 tactics.render(now);
 updateHUD();
 finishMatch();
 requestAnimationFrame(frame);
}
if(import.meta.env.DEV&&new URLSearchParams(location.search).get('preview')==='career-win'){
 showPodium({preview:true});
}

const retryUrl=new URL(location.href);
if(retryUrl.searchParams.has('reloadMatch')){
 retryUrl.searchParams.delete('reloadMatch');
 history.replaceState(history.state,'',retryUrl);
 try{
  const retry=JSON.parse(sessionStorage.getItem('matchRetry'));
  sessionStorage.removeItem('matchRetry');
  if(retry&&['match','training','career','beach','beach-receive','beach-set','beach-second'].includes(retry.mode)){
   updateAthleteCard(athleteById(retry.athlete)??selectedAthlete);
   $('rivalTeam').value=retry.rival;
   $('difficulty').value=retry.level;
   $('quick').checked=retry.quick;
   showPartner(athleteById(retry.partner)??partner);
   start(retry.mode,true);
  }
 }catch(error){console.warn('Não foi possível retomar a seleção',error)}
}
if(import.meta.env.DEV&&new URLSearchParams(location.search).get('preview')==='praia')$('beach').click();
