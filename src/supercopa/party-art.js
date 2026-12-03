import headsUrl from '../assets/supercopa/duel-portrait-heads.webp';
import rinoUrl from '../assets/supercopa/duel-rino-poses.webp';
import rivalUrl from '../assets/supercopa/duel-rival-poses.webp';

const headOrder=['thiago','gaga','betinho','joao','ryan','leonel','gn','fabio','bahia',
 'felipe-potter','pele','ronan','lucas','gabe','lionel'];
const spriteSize=360;
const portraits={width:144,height:156,columns:5};
const poses={
 drink:{column:0,row:0,head:[161,210,.12]},
 air:{column:1,row:0,head:[149,210,.03]},
 fallen:{column:0,row:1,head:[160,211,.12]},
 upright:{column:1,row:1,head:[157,206,-.09]},
};
let loading;
let dressedAthlete;
const dressedFrames=new Map();

async function loadImage(url){
 const image=new Image();
 image.src=url;
 await image.decode();
 return image;
}

export function loadPartySprites(){
 loading??=Promise.all([headsUrl,rinoUrl,rivalUrl].map(loadImage))
  .then(([heads,rino,rival])=>({heads,rino,rival}))
  .catch(error=>{
   loading=undefined;
   throw error;
  });
 return loading;
}

function drawFrame(ctx,image,{column,row}){
 ctx.drawImage(image,column*spriteSize,row*spriteSize,spriteSize,spriteSize,
  0,0,spriteSize,spriteSize);
}

// The transparent body and the portrait are separate so the active athlete
// can have their own complexion and uniform in every frame.
function athleteBody(image,pose,athlete){
 if(dressedAthlete!==athlete?.id){
  dressedFrames.clear();
  dressedAthlete=athlete?.id;
 }
 const cached=dressedFrames.get(pose);
 if(cached)return cached;

 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=spriteSize;
 const ctx=canvas.getContext('2d');
 drawFrame(ctx,image,pose);
 const pixels=ctx.getImageData(0,0,spriteSize,spriteSize);
 const skin=parseInt((athlete?.skin??'#c68655').slice(1),16);
 const red=(skin>>16)&255,green=(skin>>8)&255,blue=skin&255;
 const isLibero=athlete?.role==='Líbero';
 const {data}=pixels;

 for(let i=0;i<data.length;i+=4){
  if(data[i+3]===0)continue;
  const r=data[i],g=data[i+1],b=data[i+2];

  // The fabric, ochre trim, and ivory cup occupy different ranges in the brush palette.
  if(r>74&&g/r>.48&&g/r<.82&&b/r>.24&&b/g<.82){
   data[i]=r+(red-198)*.74;
   data[i+1]=g+(green-134)*.82;
   data[i+2]=b+(blue-85)*.86;
  }else if(isLibero&&r>20&&r<80&&Math.abs(g-b)<17&&r-g<23){
   data[i]=Math.min(251,84+r*2.55);
   data[i+1]=Math.min(244,79+g*2.45);
   data[i+2]=Math.min(235,78+b*2.28);
  }
 }
 ctx.putImageData(pixels,0,0);
 dressedFrames.set(pose,canvas);
 return canvas;
}

export function drawContestant(canvas,athlete,sprites,action,rival=false){
 const ctx=canvas.getContext('2d');
 const pose=poses[action];
 ctx.clearRect(0,0,spriteSize,spriteSize);
 ctx.imageSmoothingEnabled=false;
 if(rival){
  drawFrame(ctx,sprites.rival,pose);
  return;
 }

 const body=athleteBody(sprites.rino,pose,athlete);
 ctx.drawImage(body,0,0);
 const head=Math.max(0,headOrder.indexOf(athlete?.id));
 const [x,y,tilt]=pose.head;
 const {width,height,columns}=portraits;
 ctx.save();
 ctx.translate(x,y);
 ctx.rotate(tilt);
 ctx.drawImage(sprites.heads,(head%columns)*width,Math.floor(head/columns)*height,width,height,
  -61,-133,122,133);
 ctx.restore();

 // The rim and fingers overlap the face while drinking.
 if(action==='drink')ctx.drawImage(body,166,138,104,82,166,138,104,82);
}
