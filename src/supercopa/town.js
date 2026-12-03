import {tournament,partyStop,churchStop,townSize} from './course.js';
import {fill,polygon} from './scene.js';

const palettes={
 ciep:['#4d87a7','#88b5cb','#dbe4de','#37617a'],
 'thiago-costa':['#788375','#a5aa91','#dfd1a7','#3d6485'],
 sombrinha:['#777477','#a6a19e','#c1b9ae','#702f35'],
 'arena-sombrao':['#7d8587','#bdc0b7','#f0e4d4','#683039'],
 festa:['#6f2946','#c05658','#763446','#38283e'],
};

const scenery=[
 [27,47,16,13],[209,44,22,13],[394,41,19,12],[522,51,18,12],
 [28,169,17,12],[181,167,19,11],[495,168,24,13],[541,162,16,11],
 [31,236,18,13],[221,256,14,12],[285,275,17,12],[534,233,22,13],
 [42,354,20,12],[158,354,18,12],[324,358,17,11],[515,355,22,13],
];
const houses=[[90,192,31,27],[132,187,29,32],[226,172,38,43],[369,173,36,43],[425,173,34,43]];
const solids=[...tournament.map(place=>place.building),partyStop.building,churchStop.building,...houses];

function sidewalk(ctx,x,y,w,h){
 fill(ctx,'#a3a18a',x,y,w,h);
 fill(ctx,'#545b5e',x+4,y+4,w-8,h-8);
}

function palm(ctx,x,y,w,h){
 fill(ctx,'#334a40',x-8,y+18,26,5);
 fill(ctx,'#886744',x-2,y-2,4,23);
 fill(ctx,'#b89563',x-2,y,2,18);
 polygon(ctx,'#285c49',[[x-w,y+3],[x-w+4,y-3],[x-3,y-7],[x+4,y-9],[x+w,y-3],[x+w+2,y+4],
  [x+7,y],[x+2,y+1],[x+12,y+h],[x+5,y+h-4],[x,y+3],[x-10,y+h],[x-8,y+3]]);
 polygon(ctx,'#4f8655',[[x-w,y-2],[x-9,y-6],[x-1,y-11],[x+9,y-8],[x+w,y-3],[x+3,y-3],[x-1,y+2],[x-5,y-3]]);
}

function building(ctx,[x,y,w,h],[roof,high,wall,trim],arches=false,stripes=false){
 fill(ctx,'#393d35',x+5,y+8,w+2,h+3);
 fill(ctx,trim,x,y,w,h);
 fill(ctx,wall,x+2,y+h*.58,w-4,h*.4);
 fill(ctx,roof,x+2,y+2,w-4,h*.58);
 fill(ctx,high,x+5,y+4,w-10,h*.27);
 for(let dx=12;dx<w-8;dx+=8)fill(ctx,high,x+dx,y+7,1,h*.42);
 fill(ctx,trim,x,y+h*.57,w,4);
 for(let dx=6;dx<w-7;dx+=stripes?7:15){
  const base=y+h*.67;
  if(arches){
   fill(ctx,trim,x+dx+2,base,7,2);
   fill(ctx,trim,x+dx,base+2,11,9);
  }else fill(ctx,stripes?trim:'#456779',x+dx,base,stripes?3:9,h*.2);
 }
 fill(ctx,'#343743',x+w/2-5,y+h-12,10,12);
 fill(ctx,'#c0ab7b',x+w/2-7,y+h,14,3);
}

export function buildTown(){
 const art=document.createElement('canvas');
 art.width=townSize.width;art.height=townSize.height;
 const ctx=art.getContext('2d');
 fill(ctx,'#536d4a',0,0,art.width,art.height);
 for(let i=0;i<1350;i++){
  const x=i*157%567,y=i*89%385;
  fill(ctx,i%4?'#59784e':'#466749',x,y,i%5+1,2);
 }
 sidewalk(ctx,10,133,550,35);sidewalk(ctx,10,315,550,32);
 sidewalk(ctx,14,133,27,214);sidewalk(ctx,199,22,29,325);
 sidewalk(ctx,292,135,26,245);sidewalk(ctx,538,133,26,214);
 for(let x=50;x<540;x+=24){
  fill(ctx,'#777970',x,149,9,2);
  fill(ctx,'#777970',x,329,9,2);
 }
 fill(ctx,'#788357',65,41,118,19);
 fill(ctx,'#a5a489',112,115,24,18);
 fill(ctx,'#9a9d7d',116,300,13,15);
 fill(ctx,'#81916a',323,248,86,15);
 fill(ctx,'#8c8f75',328,297,191,16);
 fill(ctx,'#a29b82',406,268,9,19);
 scenery.forEach(p=>palm(ctx,...p));
 houses.forEach((shape,i)=>building(ctx,shape,
  [['#a16455','#c47a63','#dac48c','#594342'],['#8c624d','#b47d5b','#d3c09c','#74544e']][i%2]));
 fill(ctx,'#a5a489',churchStop.door.x-8,119,16,15);
 building(ctx,churchStop.building,['#9f5b4f','#b77865','#eee1b7','#704739'],true);
 fill(ctx,'#efdbb4',453,54,13,42);
 polygon(ctx,'#aa6c54',[[449,55],[459,42],[470,55]]);
 fill(ctx,'#e6d6aa',458,36,2,8);fill(ctx,'#e6d6aa',455,38,8,2);
 fill(ctx,'#745947',457,63,5,10);
 for(const place of [...tournament,partyStop])building(ctx,place.building,palettes[place.id],place.id==='ciep',place.id==='arena-sombrao');
 ctx.textAlign='center';ctx.font='bold 10px monospace';
 for(const place of [...tournament,partyStop]){
  ctx.fillStyle='#222a2c';
  const label=place.id==='ciep'?'CIEP 297':place.id==='festa'?'FESTA':place.name.toUpperCase();
  ctx.fillRect(place.door.x-label.length*3-5,place.building[1]-14,label.length*6+10,12);
  ctx.fillStyle='#f9e0aa';ctx.fillText(label,place.door.x,place.building[1]-5);
 }
 return art;
}

export function walkTown(position,direction,dt){
 const step=102*dt;
 const legal=(x,y)=>x>9&&x<townSize.width-9&&y>14&&y<townSize.height-9&&
  !solids.some(([a,b,w,h])=>x>a-4&&x<a+w+4&&y>b-3&&y<b+h+3);
 const nextX=position.x+direction.x*step,nextY=position.y+direction.y*step;
 const x=legal(nextX,position.y)?nextX:position.x;
 return {x,y:legal(x,nextY)?nextY:position.y};
}

export function drawTown(ctx,art,position,time,direction,venue){
 ctx.drawImage(art,0,0);
 if(venue){
  const x=venue.door.x;
  const y=venue.building[1]-41+Math.sin(time*5)*5;
  polygon(ctx,'#35241c',[[x-6,y-2],[x+6,y-2],[x+6,y+6],[x+13,y+6],[x,y+20],[x-13,y+6],[x-6,y+6]]);
  polygon(ctx,'#ff9d36',[[x-4,y],[x+4,y],[x+4,y+8],[x+9,y+8],[x,y+17],[x-9,y+8],[x-4,y+8]]);
  fill(ctx,'#ffe1a1',x-3,y+1,2,7);
 }
 const {x,y}=position;
 const stride=(direction.x||direction.y)?Math.sin(time*16)*2:0;
 fill(ctx,'#27383b',x-7,y,14,4);
 fill(ctx,'#202633',x-5,y-6,4,8+stride);
 fill(ctx,'#202633',x+1,y-6,4,8-stride);
 fill(ctx,'#1f2631',x-7,y-15,14,11);
 fill(ctx,'#f28832',x-7,y-14,3,8);fill(ctx,'#f28832',x+4,y-14,3,8);
 fill(ctx,'#ac7152',x-5,y-24,10,10);
 fill(ctx,'#2a211f',x-6,y-25,12,4);
 if(direction.y>=0)fill(ctx,'#292637',x-3,y-20,6,1);
}
