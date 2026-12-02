import art from './assets/celebration/torcida-rino.webp';
import chant from './assets/celebration/chant.json';

const scenes={
 call:'Um torcedor em pé puxa o canto com a torcida agachada.',
 response:'A torcida inteira se levanta e responde ao canto.',
 finale:'A torcida pula e grita, com um torcedor colado na câmera.',
 champions:'Torcida e mascote do Rino levantam o troféu.',
};
let nextStart=0;
const beats=chant.map(beat=>{
 const start=nextStart;
 nextStart+=beat.duration;
 return {...beat,start};
});
const duration=nextStart;

export const victoryMarkup=[
 '<section class="victory-show" aria-label="Festa da torcida do Rino">',
 '<div class="victory-screen"><div class="victory-picture" role="img"></div><div class="victory-confetti"></div></div>',
 '<div class="victory-lyric" aria-live="polite"><small></small><strong></strong></div>',
 '<div class="victory-tools"><button type="button" class="secondary" data-victory-replay>REVER ANIMAÇÃO</button></div>',
 '<details class="victory-words"><summary>Letra do canto</summary><p data-victory-words></p></details>',
 '</section>',
].join('');

export function playVictory(show){
 const picture=show.querySelector('.victory-picture');
 const label=show.querySelector('.victory-lyric small');
 const lyric=show.querySelector('.victory-lyric strong');
 const words=show.querySelector('[data-victory-words]');
 picture.style.backgroundImage='url('+art+')';
 words.textContent=chant.flatMap((beat,index)=>{
  if(beat.scene==='finale')return '\n'+beat.text;
  if(beat.scene==='call')return beat.text+' ('+chant[index+1].text+')';
  return [];
 }).join('\n');

 let frame=0,started=0,active=-1;

 function render(time){
  const index=Math.max(0,beats.findLastIndex(beat=>beat.start<=time));
  if(index===active)return;
  active=index;
  const {scene,text}=beats[index];
  picture.dataset.scene=scene;
  picture.setAttribute('aria-label',scenes[scene]);
  show.dataset.scene=scene;
  label.textContent={call:'PUXADOR',response:'TORCIDA'}[scene]??'';
  lyric.textContent=text;
 }

 function tick(now){
  const elapsed=now-started;
  render(elapsed);
  if(elapsed>=duration){
   show.dataset.finished='true';
   return;
  }
  frame=requestAnimationFrame(tick);
 }

 function replay(){
  stop();
  show.dataset.finished='false';
  active=-1;
  started=performance.now();
  render(0);
  frame=requestAnimationFrame(tick);
 }

 function stop(){
  cancelAnimationFrame(frame);
 }

 show.querySelector('[data-victory-replay]').onclick=replay;
 replay();
 return stop;
}
