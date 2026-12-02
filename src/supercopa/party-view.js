import partyArt from '../assets/supercopa/festa.webp';
import {newDuel,updateDuel,turnCup,meter} from './party.js';
import {drawContestant,loadHeads} from './party-art.js';
import {runScene} from './scene.js';

const feedback={drink:'Bebendo',air:'No ar',fallen:'Errou',upright:'Acertou'};

const contestantMarkup=side=>`<div class="cup-contestant" data-side="${side}">
 <div class="cup-contestant-stage">
  <canvas width="96" height="90" role="img"></canvas>
  <div class="cup-reaction-meter" aria-hidden="true"><div data-green></div><div data-white></div></div>
 </div>
 <div class="cup-contestant-caption">
  <strong data-name></strong><b data-score>0 / 3</b>
  <span data-feedback role="status"></span>
 </div>
</div>`;

export const partyMarkup=`<div class="cup-layout cup-party">
 <div class="cup-screen cup-party-scene">
  <img src="${partyArt}" alt="Festa das atléticas com cordões de lâmpadas, torcida e a barca do parque">
  <div class="cup-contestants">${contestantMarkup('player')}${contestantMarkup('rival')}</div>
 </div>
 <aside class="cup-panel"><h2>Vira-copo</h2>
  <p>Vire quando sua barra branca entrar na faixa verde. Vence quem acertar três copos primeiro.</p>
  <p data-duel-note role="status"></p>
  <button type="button" class="primary cup-action">VIRAR COPO</button>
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
 let ready=false,sheet,finished=false;
 const contestants=['player','rival'].map(side=>{
  const card=root.querySelector(`[data-side="${side}"]`);
  const canvas=card.querySelector('canvas');
  const name=side==='player'?athlete?.name??'Você':'Rival';
  canvas.setAttribute('aria-label',name+' na mesa de vira-copo');
  card.querySelector('[data-name]').textContent=name;
  return {
   side,card,canvas,name,
   green:card.querySelector('[data-green]'),white:card.querySelector('[data-white]'),
   score:card.querySelector('[data-score]'),feedback:card.querySelector('[data-feedback]'),
  };
 });

 function render(force=false){
  for(const actor of contestants){
   const player=duel[actor.side];
   const reading=meter(player);
   actor.white.style.top=reading.white*100+'%';
   actor.green.style.top=reading.green*100+'%';
   actor.green.style.height=reading.width*100+'%';
   if(force||actor.card.dataset.pose!==player.pose){
    const rival=actor.side==='rival';
    drawContestant(actor.canvas,rival?null:athlete,sheet,player.pose,rival);
    actor.card.dataset.pose=player.pose;
    actor.score.textContent=player.score+' / 3';
    actor.feedback.textContent=feedback[player.pose];
   }
  }
 }

 function tap(){
  if(!ready||paused())return;
  if(duel.finished){onExit();return;}
  if(turnCup(duel)!==null)render();
 }

 action.onclick=tap;
 again.onclick=replay;
 leave.onclick=onExit;
 action.focus({preventScroll:true});
 window.addEventListener('keydown',event=>{
  if(event.code!=='Space'||event.repeat||event.target instanceof HTMLButtonElement||paused())return;
  event.preventDefault();
  tap();
 },{signal});

 render(true);
 loadHeads().then(image=>{
  if(signal.aborted)return;
  sheet=image;
  ready=true;
  render(true);
 });
 runScene(signal,dt=>{
  if(!ready||paused())return;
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
