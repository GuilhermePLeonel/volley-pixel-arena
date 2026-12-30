import sheet from './assets/equipe-referencia-menu.webp';
import {athletesForRole} from './roster.js';
import './picker.css';

const icons=import.meta.glob('./assets/retratos/*.png',{eager:true,query:'?url',import:'default'});
export function portrait(node,athlete){
 const url=icons['./assets/retratos/'+athlete.id+'.png'];
 node.style.backgroundImage='url('+(url||sheet)+')';
 const [x,y,w,h]=athlete.portrait??[0,0,1,1];
 node.style.aspectRatio=w+'/'+h;
 node.style.backgroundSize=url?'cover':1774/w*100+'% '+887/h*100+'%';
 node.style.backgroundPosition=url?'center':x/(1774-w)*100+'% '+y/(887-h)*100+'%';
}
export function installPicker($,current,update){
 const dialog=document.createElement('dialog');
 dialog.id='picker';
 dialog.setAttribute('aria-labelledby','pickerTitle');
 dialog.innerHTML=`<section class="draft">
 <header><h2 id="pickerTitle">ESCOLHA <em>SEU ATLETA</em></h2><button id="closePicker" aria-label="Fechar">×</button></header>
 <div class="lineup"><div id="positions"></div>
 <div class="deck"><button id="prevPlayer" aria-label="Anterior">‹</button><div id="cards"></div><button id="nextPlayer" aria-label="Próximo">›</button></div>
 <button id="confirmPlayer">CONFIRMAR ATLETA <span>↗</span></button></div>
 <div class="playerStage"><div id="figure"></div><strong id="draftName" aria-live="polite"></strong><small id="draftRole"></small></div></section>`;
 document.body.append(dialog);
 let selected,preview,loading,excluded,confirm;
 const available=role=>athletesForRole(role).filter(a=>a.id!==excluded);
 function pick(athlete){
  selected=athlete;
  $('draftName').textContent=athlete.name;
  $('draftRole').textContent='RINO FINANÇAS  /  '+athlete.role.toUpperCase();
  for(const button of $('cards').children)button.setAttribute('aria-pressed',button.value===athlete.id);
  preview?.show(athlete);
 }
 function filter(athlete){
  for(const button of $('positions').children)button.setAttribute('aria-pressed',button.value===athlete.role);
  $('cards').replaceChildren(...athletesForRole(athlete.role).map(a=>{
   const button=document.createElement('button');
   button.value=a.id;
   button.innerHTML='<div><i></i></div><span>'+a.name+'</span>';
   const image=button.querySelector('i');
   portrait(image,a);
   const [,,w,h]=a.portrait??[0,0,1,1];
   image.style.width=Math.min(100,120*w/h)+'%';
   button.disabled=a.id===excluded;
   if(button.disabled)button.lastChild.textContent='VOCÊ';
   button.onclick=()=>pick(a);
   return button;
  }));
  pick(athlete);
 }
 for(const role of ['Ponteiro','Levantador','Oposto','Central','Líbero']){
  const button=document.createElement('button');
  button.textContent=button.value=role;
  button.onclick=()=>filter(available(button.value)[0]);
  $('positions').append(button);
 }
 function step(n){
  const list=available(selected.role);
  pick(list[(list.indexOf(selected)+n+list.length)%list.length]);
 }
 $('prevPlayer').onclick=()=>step(-1);
 $('nextPlayer').onclick=()=>step(1);
 dialog.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
 };
 let start;
 dialog.ontouchstart=e=>{start=e.touches[0].clientX};
 dialog.ontouchend=e=>{
  const dx=e.changedTouches[0].clientX-start;
  if(Math.abs(dx)>45)step(dx<0?1:-1);
 };
 $('closePicker').onclick=()=>dialog.close();
 dialog.onclose=()=>preview?.stop();
 $('confirmPlayer').onclick=()=>{
  if(selected.id===excluded)return;
  confirm(selected);
  dialog.close();
 };
 async function open(initial=current(),onConfirm=update,exclude=null){
  excluded=exclude;
  confirm=onConfirm;
  $('pickerTitle').querySelector('em').textContent=exclude?'SUA DUPLA':'SEU ATLETA';
  $('confirmPlayer').firstChild.textContent=exclude?'CONFIRMAR DUPLA ':'CONFIRMAR ATLETA ';
  dialog.showModal();
  filter(initial);
  if(preview)return;
  $('figure').textContent='CARREGANDO 3D…';
  try{
   loading??=import('./picker-stage.js').then(m=>m.createPreview($('figure')));
   preview=await loading;
   if(dialog.open)preview.show(selected);
  }catch(error){
   loading=null;
   $('figure').textContent='Prévia 3D indisponível';
   console.error(error);
  }
 }
 const card=document.querySelector('.athlete-card');
 card.onclick=()=>open();
 card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}};
 return open;
}
