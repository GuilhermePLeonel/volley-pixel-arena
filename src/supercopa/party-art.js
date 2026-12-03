import rivalUrl from '../assets/supercopa/duel-rival-poses.webp';

const sheets=import.meta.glob('../assets/supercopa/duel/*.webp',{
 eager:true,import:'default',query:'?url',
});
const spriteSize=360;
const poses={drink:[0,0],air:[1,0],fallen:[0,1],upright:[1,1]};
const images=new Map();

function loadImage(url){
 if(!images.has(url)){
  const image=new Image();
  image.src=url;
  images.set(url,image.decode().then(()=>image).catch(error=>{
   images.delete(url);
   throw error;
  }));
 }
 return images.get(url);
}

export async function loadPartySprites(athlete){
 const id=athlete?.id??'thiago';
 const playerUrl=sheets[`../assets/supercopa/duel/${id}.webp`];
 if(!playerUrl)throw new Error(`Sprite do vira-copo indisponível para ${id}.`);
 const [player,rival]=await Promise.all([loadImage(playerUrl),loadImage(rivalUrl)]);
 return {player,rival};
}

export function drawContestant(canvas,sheet,pose){
 const ctx=canvas.getContext('2d');
 const [column,row]=poses[pose];
 ctx.clearRect(0,0,spriteSize,spriteSize);
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(sheet,column*spriteSize,row*spriteSize,spriteSize,spriteSize,
  0,0,spriteSize,spriteSize);
}
