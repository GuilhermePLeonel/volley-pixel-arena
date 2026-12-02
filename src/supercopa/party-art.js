import headsUrl from '../assets/supercopa/duel-heads.png';
import {fill,polygon} from './scene.js';

const headOrder=['thiago','gaga','betinho','joao','ryan','leonel','gn','fabio','bahia',
 'felipe-potter','pele','ronan','lucas','gabe','lionel'];
let heads;

export function loadHeads(){
 if(!heads){
  const sheet=new Image();
  sheet.src=headsUrl;
  heads=sheet.decode().then(()=>sheet,()=>null);
 }
 return heads;
}

const actions={
 drink:{arm:[[65,43],[73,47],[69,53],[59,52],[54,30],[61,26],[64,39]],cup:[53,24,-.9]},
 air:{arm:[[63,43],[72,47],[74,56],[83,48],[87,53],[74,66],[68,65]],cup:[81,35,2.2]},
 fallen:{arm:[[63,43],[73,45],[72,65],[84,70],[82,76],[67,73],[63,65]],cup:[80,79,1.5]},
 upright:{arm:[[63,43],[73,46],[71,62],[80,66],[79,74],[65,69],[62,64]],cup:[80,76,Math.PI]},
};

function cup(ctx,x,y,angle){
 ctx.save();
 ctx.translate(x,y);
 ctx.rotate(angle);
 polygon(ctx,'#39221c',[[-7,-8],[7,-8],[7,-5],[4,9],[-4,9],[-7,-5]]);
 polygon(ctx,'#c76a3f',[[-5,-5],[5,-5],[3,7],[-3,7]]);
 fill(ctx,'#f7deab',-7,-8,14,3);
 fill(ctx,'#f39a52',-4,-4,2,10);
 ctx.restore();
}

function genericHead(ctx){
 polygon(ctx,'#322228',[[31,13],[33,9],[39,7],[52,7],[58,11],[61,20],[60,29],[55,35],[37,33],[31,25]]);
 polygon(ctx,'#a36352',[[34,17],[39,13],[54,13],[58,18],[57,26],[53,33],[40,32],[35,27]]);
 fill(ctx,'#e29664',43,17,11,10);
 fill(ctx,'#e29664',55,24,4,5);
 fill(ctx,'#422930',43,19,5,2);
 fill(ctx,'#422930',53,20,4,2);
 fill(ctx,'#764635',49,27,7,2);
 fill(ctx,'#33222a',36,10,20,5);
 fill(ctx,'#674138',35,10,8,3);
}

export function drawContestant(canvas,athlete,sheet,pose,rival=false){
 const ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,canvas.width,canvas.height);
 ctx.imageSmoothingEnabled=false;
 ctx.save();
 if(rival){ctx.translate(canvas.width,0);ctx.scale(-1,1);}
 const libero=athlete?.role==='Líbero';
 const jersey=rival?'#27676a':libero?'#e2dfd1':'#29252c';
 const highlight=rival?'#4e9791':libero?'#faf1d6':'#484048';
 const trim=rival?'#81e1c0':'#fa852e';
 const skin=athlete?.skin??'#ae6c55';
 const frame=actions[pose];
 polygon(ctx,'#241b1d',[[34,36],[42,31],[56,31],[71,38],[76,50],[70,66],[68,80],[27,80],[24,62],[20,51],[23,42]]);
 polygon(ctx,jersey,[[29,42],[41,34],[55,34],[69,41],[71,50],[65,64],[65,78],[29,78],[28,61],[24,49]]);
 polygon(ctx,highlight,[[29,42],[39,35],[43,36],[34,46],[32,60],[27,57]]);
 polygon(ctx,trim,[[34,36],[39,34],[33,44],[29,45],[29,42]]);
 polygon(ctx,trim,[[61,36],[67,39],[71,45],[68,48],[62,42]]);
 fill(ctx,trim,48,60,6,12);
 fill(ctx,skin,42,28,13,12);
 fill(ctx,'#3e302d',48,29,7,6);
 const head=headOrder.indexOf(athlete?.id);
 if(head<0||!sheet)genericHead(ctx);
 else ctx.drawImage(sheet,head*48,0,48,32,20,1,57,38);
 polygon(ctx,'#3a2526',[[21,51],[26,52],[29,62],[41,69],[42,76],[33,78],[23,71],[19,63]]);
 polygon(ctx,skin,[[22,53],[27,56],[29,63],[40,71],[40,74],[33,75],[24,69],[20,62]]);
 fill(ctx,'#ffc386',36,70,4,2);
 polygon(ctx,'#372529',frame.arm.map(([x,y])=>[x,y+2]));
 polygon(ctx,skin,frame.arm);
 const [x,y,angle]=frame.cup;
 cup(ctx,x,y,angle);
 ctx.restore();
}
