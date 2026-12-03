import partyArt from '../assets/supercopa/festa.webp';
import {newDuel,updateDuel,turnCup,meter} from './party.js';
import {drawContestant,loadPartySprites} from './party-art.js';
import {runScene} from './scene.js';

const feedback={drink:'Bebendo',air:'No ar',fallen:'Errou',upright:'Acertou'};

const contestantMarkup=side=>`<div class="cup-contestant" data-side="${side}">
 <canvas class="cup-contestant-sprite" width="360" height="360" role="img"></canvas>
 <div class="cup-table-cup" aria-hidden="true"></div>
 <div class="cup-reaction-meter" aria-hidden="true"><div data-target></div><div data-white></div></div>
 <div class="cup-contestant-caption">
  <strong data-name></strong><b data-score>0 / 3</b>
  <span data-feedback role="status"></span>
 </div>
</div>`;

export const partyMarkup=`<div class="cup-layout cup-party">
 <div class="cup-screen cup-party-scene">
  <img src="${partyArt}" alt="Festa das atléticas com cordões de lâmpadas, torcida e a barca do parque">
  ${contestantMarkup('player')}${contestantMarkup('rival')}
  <img class="cup-table-front" src="${partyArt}" alt="" aria-hidden="true">
 </div>
 <aside class="cup-panel"><h2>Vira-copo</h2>
  <p>Vire quando o marcador branco entrar na faixa laranja. Vence quem acertar três copos primeiro.</p>
  <p data-duel-note role="status"></p>
  <button type="button" class="primary cup-action" disabled>VIRAR COPO</button>
  <button type="button" class="secondary cup-duel-replay hidden" data-replay>JOGAR DE NOVO</button>
  <button type="button" class="secondary cup-duel-replay" data-leave>VOLTAR AO MAPA</button>
 </aside>
</div>`;

export function playParty(root,{athlete,signal,paused,onExit,onWin,replay}){
 const duel=newDuel();
 const action=root.querySelector('.cup-action');
 const again=root.querySelector('[data-replay]');
 const leave=root.querySelector('[data-leave]');
 const note=root.querySelector('[data-duel-note]');
 let sprites,finished=false;
 const contestants=['player','rival'].map(side=>{
  const card=root.querySelector(`[data-side="${side}"]`);
  const canvas=card.querySelector('canvas');
  const name=side==='player'?athlete?.name??'Você':'Rival';
  canvas.setAttribute('aria-label',name+' na mesa de vira-copo');
  card.querySelector('[data-name]').textContent=name;
  return {
   side,card,canvas,
   target:card.querySelector('[data-target]'),white:card.querySelector('[data-white]'),
   score:card.querySelector('[data-score]'),feedback:card.querySelector('[data-feedback]'),
  };
 });

 function render(force=false){
  for(const actor of contestants){
   const player=duel[actor.side];
   const reading=meter(player);
   actor.white.style.top=reading.white*100+'%';
   actor.target.style.top=reading.green*100+'%';
   actor.target.style.height=reading.width*100+'%';
   if(force||actor.card.dataset.pose!==player.pose){
    if(sprites)drawContestant(actor.canvas,athlete,sprites,player.pose,actor.side==='rival');
    actor.card.dataset.pose=player.pose;
    actor.score.textContent=player.score+' / 3';
    actor.feedback.textContent=feedback[player.pose];
   }
  }
 }

 function tap(){
  if(!sprites||paused())return;
  if(duel.finished){onExit();return;}
  if(turnCup(duel)!==null)render();
 }

 action.onclick=tap;
 again.onclick=replay;
 leave.onclick=onExit;
 window.addEventListener('keydown',event=>{
  if(event.code!=='Space'||event.repeat||event.target instanceof HTMLButtonElement||paused())return;
  event.preventDefault();
  tap();
 },{signal});

 render(true);
 loadPartySprites().then(images=>{
  if(signal.aborted)return;
  sprites=images;
  action.disabled=false;
  if(root.contains(document.activeElement)||document.activeElement===document.body)action.focus({preventScroll:true});
  render(true);
 },()=>{
  if(signal.aborted)return;
  note.textContent='A arte da festa não carregou. Tente entrar de novo.';
 });
 runScene(signal,dt=>{
  if(!sprites||paused())return;
  updateDuel(duel,dt);
  render();
  if(!finished&&duel.finished){
   finished=true;
   if(duel.finished==='player')onWin();
   note.textContent=duel.finished==='player'?'Você venceu o vira-copo!':'O rival virou três copos primeiro.';
   action.textContent='VOLTAR A VASSOURAS';
   leave.classList.add('hidden');
   again.classList.remove('hidden');
  }
 });
}
