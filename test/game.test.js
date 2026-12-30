import test from 'node:test';
import assert from 'node:assert/strict';
import {Rules} from '../src/rules.js';
import {launch,stepBall} from '../src/physics.js';
import {Game} from '../src/game.js';
import {readAttackAim} from '../src/ai.js';
test('trajetória alcança o alvo sob gravidade',()=>{let b={x:0,y:2,z:0};launch(b,{x:5,y:.3,z:2},1);for(let i=0;i<1000;i++)stepBall(b,.001);assert.ok(Math.abs(b.x-5)<.01);assert.ok(Math.abs(b.y-.3)<.01);assert.ok(Math.abs(b.z-2)<.01)});
test('toques consecutivos e quarto toque são infrações',()=>{let r=new Rules();assert.equal(r.contact(0,1),null);assert.equal(r.contact(0,1),'Dois toques consecutivos');assert.equal(r.contact(0,2),null);assert.equal(r.contact(0,3),null);assert.equal(r.contact(0,4),'Quatro toques');assert.equal(r.contact(1,7),null);assert.equal(r.touches,1)});
test('rally point, rotação e diferença de dois no set rápido',()=>{let r=new Rules();r.point(1);assert.equal(r.rotation[1],1);r.points=[6,6];r.point(0);assert.equal(r.over,false);r.point(0);assert.equal(r.over,true);assert.equal(r.sets[0],1)});
test('simulação produz pontos e continua entre rallies',()=>{let random=Math.random,seed=21;Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);try{let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:false,training:false},()=>{});let changes=0,last=0;for(let i=0;i<60*150;i++){g.update(1/60);let n=g.rules.points[0]+g.rules.points[1];if(n!==last){changes++;last=n}}assert.ok(changes>=2,`pontos observados: ${changes}`)}finally{Math.random=random}});
test('todas as posições podem ser selecionadas e saltar ou mergulhar',()=>{for(const role of ['Ponteiro','Levantador','Oposto','Central','Líbero']){let g=new Game({role,difficulty:'Normal',quick:true,training:false},()=>{});assert.equal(g.controlled.role,role);g.jump(g.controlled);g.update(1/60);assert.ok(g.controlled.y>0,role)}});
test('passes e levantamentos fazem arcos e ataques viajam em linha reta',async()=>{
 const {shotDuration,shotGravity}=await import('../src/physics.js');
 const ball={x:-3,y:2.8,z:0},target={x:5,y:.3,z:0},passTarget={x:-1,y:1.35,z:1};
 assert.ok(shotDuration(ball,target,'attack',.8)<shotDuration(ball,target,'free',.8));
 assert.ok(shotDuration(ball,passTarget,'set',.5)>shotDuration(ball,passTarget,'pass',.5));
 assert.equal(shotGravity('attack'),0);
 assert.ok(shotGravity('pass')>0&&shotGravity('set')>0);
});
test('contato contextual aplica passe alto e ataque mais veloz',()=>{function setup(touches){let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},()=>{});let p=g.controlled;p.x=-3;p.z=0;p.y=0;Object.assign(g.ball,{x:-3,y:2.8,z:0,live:true});g.hitLock=0;g.rules.side=0;g.rules.touches=touches;g.rules.last=99;return g}let pass=setup(0);assert.equal(pass.contact(pass.controlled,{x:-1,z:0},.7),true);let attack=setup(2);assert.equal(attack.contact(attack.controlled,{x:5,z:0},.7),true);assert.equal(pass.lastHit,'Recepção');assert.equal(attack.lastHit,'Ataque');assert.ok(attack.ball.vx>pass.ball.vx);assert.ok(pass.ball.vy>0&&pass.ball.gravity>0);assert.ok(attack.ball.vy<0&&attack.ball.gravity===0)});

test('seis rotações respeitam ordem de saque e mantêm opostos separados',async()=>{let {makePlayers,rotationSlot,serverIndex,isFront}=await import('../src/ai.js');let players=makePlayers().slice(0,6);for(let r=0;r<6;r++){let slots=players.map(p=>rotationSlot(p,r));assert.equal(new Set(slots).size,6);assert.equal(rotationSlot(players[serverIndex(r)],r),0);assert.equal(players.filter(p=>isFront(p,r)).length,3);assert.notEqual(isFront(players[0],r),isFront(players[3],r));assert.notEqual(isFront(players[1],r),isFront(players[4],r));assert.notEqual(isFront(players[2],r),isFront(players[5],r));}});
test('recepção preserva ordem relativa e troca leva jogadores às zonas táticas',async()=>{let {makePlayers,receptionFormation,tacticalFormation,rotationSlot,isFront}=await import('../src/ai.js');for(let team of [0,1])for(let r=0;r<6;r++){let players=makePlayers().filter(p=>p.team===team);let bySlot=Array(6);for(let p of players){let q=receptionFormation(p,r);bySlot[rotationSlot(p,r)]={x:team?-q.x:q.x,z:team?-q.z:q.z}}assert.ok(bySlot[3].z<bySlot[2].z&&bySlot[2].z<bySlot[1].z);assert.ok(bySlot[4].z<bySlot[5].z&&bySlot[5].z<bySlot[0].z);for(let [front,back] of [[1,0],[2,5],[3,4]])assert.ok(bySlot[front].x>bySlot[back].x);for(let p of players.filter(p=>isFront(p,r))){let z=tacticalFormation(p,r).z*(team?-1:1);if(p.role==='Central')assert.equal(z,0);if(p.role==='Ponteiro')assert.ok(z<0);if(p.role==='Oposto')assert.ok(z>0)}let setter=players.find(p=>p.role==='Levantador');assert.ok(Math.abs(tacticalFormation(setter,r).x)<2);}});
test('saque usa jogador da posição 1 após cada rotação',async()=>{let {serverIndex}=await import('../src/ai.js');let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},()=>{});for(let team of [0,1])for(let r=0;r<6;r++){g.rules.server=team;g.rules.rotation[team]=r;g.serve();let server=g.players[team*6+serverIndex(r)];assert.equal(g.ball.x,server.x);assert.ok(Math.abs(server.x)>9);g.doServe();assert.equal(g.rules.last,server.id);assert.equal(g.ball.targetTeam,1-team)}});

test('ataque do fundo acima da rede na zona de frente é marcado ao cruzar',()=>{let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},()=>{});let p=g.controlled;g.rules.rotation[0]=2;p.x=-1.5;p.z=0;Object.assign(g.ball,{x:-1.5,y:3.1,z:0,live:true});g.hitLock=0;g.rules.side=0;g.rules.touches=2;g.rules.last=99;assert.equal(g.contact(p,{x:5,z:0},.8),true);assert.equal(g.ball.pendingFault.reason,'Ataque irregular do fundo');Object.assign(g.ball,{x:-.01,y:3.1,vx:4,vy:0,vz:0,targetTeam:1});g.update(1/60);assert.equal(g.rules.points[1],1);assert.match(g.message,/Ataque irregular do fundo/)});

test('ataque a 70% é veloz, a 100% é ainda mais forte e conserva previsão balística',async()=>{let {shotDuration,shotGravity,trajectory}=await import('../src/physics.js');let source={x:-2,y:3,z:0},target={x:5,y:.3,z:0};let shots=[.5,.7,1].map(power=>{let ball={...source};let t=shotDuration(ball,target,'attack',power);launch(ball,target,t,shotGravity('attack',power));return {ball,t}});assert.ok(shots[1].ball.vx>shots[0].ball.vx*1.2);assert.ok(shots[2].ball.vx>shots[1].ball.vx*1.2);for(let shot of shots){let [pred]=trajectory(shot.ball,.101,.1).slice(1);let copy={...shot.ball};for(let i=0;i<100;i++)stepBall(copy,.001);assert.ok(Math.abs(copy.y-pred.y)<.03);}});
test('saque mantém sacador fora da quadra mesmo com comando de movimento',()=>{let g=new Game({role:'Levantador',difficulty:'Normal',quick:true,training:false},()=>{});assert.equal(g.controlled.index,0);g.keys.w=true;for(let i=0;i<60;i++)g.update(1/60);assert.ok(g.controlled.x<-9);g.doServe();assert.ok(g.ball.x<-9);assert.equal(g.serveFlight,true)});
test('recepção recua ponteiro, protege levantador e abre espaço para o central no meio',async()=>{
 const {makePlayers,serveReceiveFormation,tacticalFormation,rotationSlot,isFront,chooseInterceptor}=await import('../src/ai.js');
 const players=makePlayers().slice(0,6),rotation=0;
 const [setter,middle,outside]=players;
 assert.equal(rotationSlot(outside,rotation),1);
 assert.ok(isFront(outside,rotation));
 assert.ok(!isFront(setter,rotation));
 const pass=serveReceiveFormation(outside,rotation);
 const wait=serveReceiveFormation(setter,rotation);
 const middleSpot=serveReceiveFormation(middle,rotation);
 assert.ok(pass.x<-5&&pass.z>0);
 assert.ok(wait.x<pass.x);
 assert.ok(middleSpot.x>-3&&middleSpot.z<-.7);
 assert.equal(tacticalFormation(middle,rotation).z,0);
 assert.ok(tacticalFormation(setter,rotation).x>-3);
 const path=[{...wait,y:1,t:.2},{...pass,y:1,t:.5}];
 const selection=chooseInterceptor(players,path,0,{last:6,side:1,touches:1,rotation:[0,0]},3.7,true);
 assert.notEqual(selection.player.id,setter.id);
});
test('jogador de fundo não salta na rede, mas pode saltar atrás dos 3 metros',()=>{let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},()=>{}),p=g.controlled;g.rules.rotation[0]=2;p.x=-2;g.special();assert.equal(p.vy,0);p.x=-4;g.special();assert.ok(p.vy>0)});
test('ataque carregado ao máximo dispara efeito visual somente no contato',()=>{let events=[];let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},(type,data)=>events.push({type,data}));let p=g.controlled;p.x=-2;p.z=0;p.y=.5;Object.assign(g.ball,{x:-2,y:3,z:0,live:true});g.hitLock=0;g.rules.side=0;g.rules.touches=2;g.rules.last=99;assert.equal(g.contact(p,{x:5,z:0},1),true);assert.equal(g.ball.comet,true);let effect=events.find(e=>e.type==='impact');assert.deepEqual(effect.data,{x:-2,y:3,z:0});});

test('líbero substitui central de fundo e sai quando esse central vai sacar',async()=>{let {isFront,serverIndex}=await import('../src/ai.js');let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},()=>{});for(let server of [0,1])for(let r=0;r<6;r++){g.rules.server=server;g.rules.rotation=[r,r];g.serve();for(let team of [0,1]){let own=g.players.filter(p=>p.team===team);let middle=own.find(p=>p.baseRole==='Central'&&!isFront(p,r));let liberos=own.filter(p=>p.role==='Líbero');let expected=!(server===team&&middle.index===serverIndex(r));assert.equal(liberos.length,expected?1:0);if(expected){assert.equal(liberos[0].id,middle.id);assert.equal(isFront(liberos[0],r),false)}}}});
test('cobertura ocupa fundo quando levantador infiltra',async()=>{let {tacticalFormation,isFront}=await import('../src/ai.js');let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},()=>{});for(let r of [0,1,2]){g.rules.rotation[0]=r;g.rules.server=1;g.serve();let own=g.players.filter(p=>p.team===0),setter=own.find(p=>p.role==='Levantador'),libero=own.find(p=>p.role==='Líbero'),outside=own.find(p=>p.role==='Ponteiro'&&!isFront(p,r));assert.ok(!isFront(setter,r));assert.ok(libero&&outside);let a=tacticalFormation(setter,r),b=tacticalFormation(libero,r),c=tacticalFormation(outside,r);assert.ok(a.x>-3);assert.ok(b.x<-6&&c.x<-6);assert.ok(b.z>0&&c.z<0);}});
test('líbero controlado aguarda substituído quando central precisa sacar',()=>{let g=new Game({role:'Líbero',difficulty:'Normal',quick:true,training:false},()=>{});g.rules.server=0;g.rules.rotation[0]=2;g.serve();assert.equal(g.liberoOff,true);assert.equal(g.controlled.role,'Central');g.special();assert.equal(g.controlled.vy,0);g.rules.server=1;g.rules.rotation[0]=2;g.serve();assert.equal(g.liberoOff,false);assert.equal(g.controlled.role,'Líbero')});

test('ataque máximo segue linha reta muito rápida para o alvo em ambos os lados',async()=>{let {shotDuration,shotGravity,trajectory}=await import('../src/physics.js');for(let side of [-1,1]){let from={x:side*1.5,y:3.4,z:-2},to={x:-side*6,y:.3,z:2};let t=shotDuration(from,to,'attack',1),ball={...from};launch(ball,to,t,shotGravity('attack',1));assert.equal(ball.gravity,0);assert.ok(Math.hypot(ball.vx,ball.vy,ball.vz)>=19.9);for(let i=1;i<=4;i++){let copy={...ball},d=t*i/4;stepBall(copy,d);assert.ok(Math.abs(copy.x-(from.x+(to.x-from.x)*i/4))<1e-9);assert.ok(Math.abs(copy.y-(from.y+(to.y-from.y)*i/4))<1e-9);assert.ok(Math.abs(copy.z-(from.z+(to.z-from.z)*i/4))<1e-9)}let predicted=trajectory(ball,.1,.05);assert.equal(predicted.length,2)}});
test('levantamento endereçado ao protagonista reserva a bola contra os bots',async()=>{let {updateAI}=await import('../src/ai.js');let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},()=>{}),setter=g.players[0],user=g.controlled,bot=g.players[1];setter.x=-2;setter.z=0;Object.assign(g.ball,{x:-2,y:2,z:0,live:true});g.hitLock=0;g.rules.side=0;g.rules.touches=1;g.rules.last=5;assert.equal(g.contact(setter,{x:-2.1,z:-3},.5,true,user.id),true);assert.equal(g.setTarget.playerId,user.id);assert.equal(g.message,'Levantamento para você');g.hitLock=0;bot.x=g.ball.x;bot.z=g.ball.z;g.ball.y=1.4;updateAI(g,1/60);assert.equal(g.rules.touches,2);assert.equal(g.rules.last,setter.id);});
test('usuário pode interferir em levantamento de outro atleta',()=>{let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},()=>{}),setter=g.players[0],user=g.controlled,other=g.players[1];setter.x=-2;setter.z=0;Object.assign(g.ball,{x:-2,y:2,z:0,live:true});g.hitLock=0;g.rules.side=0;g.rules.touches=1;g.rules.last=5;assert.equal(g.contact(setter,{x:-2.1,z:0},.5,true,other.id),true);assert.equal(g.setTarget.playerId,other.id);g.hitLock=0;user.x=-2;user.z=0;g.ball.y=1.5;assert.equal(g.contact(user,{x:5,z:0},.5),true);assert.equal(g.rules.touches,3);assert.equal(g.setTarget,null)});
test('levantamento do bot identifica o atacante escolhido, inclusive o usuário',()=>{let old=Math.random;Math.random=()=>.26;try{let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},()=>{}),setter=g.players[0];setter.x=-2;setter.z=0;Object.assign(g.ball,{x:-2,y:2,z:0,live:true});g.hitLock=0;g.rules.side=0;g.rules.touches=1;g.rules.last=5;g.aiHit(setter);assert.equal(g.setTarget.playerId,g.controlled.id);assert.match(g.message,/você/)}finally{Math.random=old}});
test('adversário também pode executar cortada máxima reta',()=>{let old=Math.random;Math.random=()=>0;try{let g=new Game({role:'Ponteiro',difficulty:'Difícil',quick:true,training:false},()=>{}),attacker=g.players[8];attacker.x=2;attacker.z=0;attacker.y=.6;Object.assign(g.ball,{x:2,y:3.2,z:0,live:true});g.hitLock=0;g.rules.side=1;g.rules.touches=2;g.rules.last=11;g.aiHit(attacker);assert.equal(g.lastHit,'Ataque');assert.equal(g.ball.gravity,0);assert.ok(Math.hypot(g.ball.vx,g.ball.vy,g.ball.vz)>=19.9)}finally{Math.random=old}});
test('cortada baixa demais bate na rede sem ganhar altura artificial',()=>{
 for(const team of [0,1]){
  const events=[],g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true},type=>events.push(type));
  const p=g.players[team*6+2],sign=team?-1:1;
  Object.assign(p,{x:-sign*1.4,z:0,y:.45});
  Object.assign(g.ball,{x:p.x,y:2.55,z:0,live:true});
  Object.assign(g.rules,{side:team,touches:2,last:team*6+5});
  if(team===0){
   g.aim={x:5,z:1};
   g.touchAiming=true;
   assert.equal(g.previewShot().previewEnd.x,0);
   assert.ok(g.previewShot().previewEnd.y<2.55);
  }
  assert.ok(g.contact(p,{x:sign*5,z:1},1));
  assert.equal(g.flight.target.x,sign*9);
  assert.equal(g.ball.gravity,0);
  assert.ok(g.ball.vy<0);
  g.hitLock=10;
  for(let i=0;i<90&&g.ball.live;i++)g.update(1/60);
  assert.ok(events.includes('net'));
  assert.equal(g.rules.points[1-team],1);
 }
});
test('colisão com rede usa altura no instante exato de cruzamento',()=>{let events=[],g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},type=>events.push(type));Object.assign(g.ball,{x:-.05,y:2.65,z:0,vx:12,vy:-20,vz:0,gravity:0,live:true,targetTeam:1,pendingFault:null});g.hitLock=10;g.update(1/60);assert.ok(g.ball.x>0);assert.ok(!events.includes('net'))});
test('salto mais rápido e mais alto atinge altura planejada',()=>{let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},()=>{}),p=g.controlled;p.x=-2;g.special();assert.ok(p.vy>8);let max=0;for(let i=0;i<120;i++){g.update(1/60);max=Math.max(max,p.y)}assert.ok(max>2,`altura: ${max}`)});
test('rastro de cometa pertence apenas à cortada máxima e termina no ponto',()=>{let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},()=>{}),p=g.controlled;p.x=-1.4;p.z=0;p.y=.4;Object.assign(g.ball,{x:p.x,y:2.7,z:0,live:true});g.rules.side=0;g.rules.touches=2;g.rules.last=5;g.hitLock=0;assert.ok(g.contact(p,{x:5,z:1},1));assert.equal(g.ball.comet,true);g.point(0,'teste');assert.equal(g.ball.comet,false)});
test('saque do usuário aguarda clique e mantém o sacador fora',()=>{let g=new Game({role:'Levantador',difficulty:'Normal',quick:true,training:false},()=>{});assert.equal(g.awaitUserServe,true);for(let i=0;i<180;i++)g.update(1/60);assert.equal(g.ball.live,false);assert.ok(g.controlled.x < -9);assert.equal(g.userServe({x:6,z:1},.2),true);assert.equal(g.ball.live,true);assert.equal(g.awaitUserServe,false);assert.equal(g.message,'Saque parado');assert.equal(g.rules.last,g.controlled.id);assert.ok(g.ball.vx>0)});
test('saque viagem usa salto e força, e sai mais rápido que o saque parado',()=>{function make(){return new Game({role:'Levantador',difficulty:'Normal',quick:true,training:false},()=>{})}let stand=make(),jump=make();stand.userServe({x:7,z:0},1);jump.jump(jump.controlled);for(let i=0;i<12;i++)jump.update(1/60);assert.ok(jump.controlled.y>.5);jump.userServe({x:7,z:0},1);assert.equal(jump.message,'Saque viagem');assert.ok(jump.ball.y>stand.ball.y+.5);assert.ok(jump.ball.vx>stand.ball.vx)});
test('saque dos bots permanece automático',()=>{let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},()=>{});assert.equal(g.awaitUserServe,false);for(let i=0;i<100;i++)g.update(1/60);assert.equal(g.ball.live,true)});
test('ataque curto sem salto bate na rede, recuperável nos dois primeiros toques',()=>{for(let prior of [0,1]){let events=[],g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},t=>events.push(t)),p=g.controlled;p.x=-1.5;p.z=0;p.y=0;Object.assign(g.ball,{x:p.x,y:2.7,z:0,live:true});g.serveFlight=false;g.rules.side=0;g.rules.touches=prior;g.rules.last=5;g.hitLock=0;assert.ok(g.contact(p,{x:1.5,z:0},.8));assert.equal(g.lastHit,'Ataque sem ângulo');g.hitLock=10;for(let i=0;i<60&&!events.includes('net');i++)g.update(1/60);assert.ok(events.includes('net'));assert.equal(g.ball.live,true);assert.equal(g.rules.touches,prior+1);assert.ok(g.ball.vx<0);assert.equal(g.ball.targetTeam,0);g.hitLock=0;let mate=g.players[1];mate.x=g.ball.x;mate.z=g.ball.z;assert.ok(g.contact(mate,{x:-4,z:0},.3,true));assert.equal(g.rules.touches,prior+2)}});
test('ataque curto sem salto no terceiro toque é ponto adversário',()=>{let events=[],g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},t=>events.push(t)),p=g.controlled;p.x=-1.5;p.z=0;p.y=0;Object.assign(g.ball,{x:p.x,y:2.7,z:0,live:true});g.serveFlight=false;g.rules.side=0;g.rules.touches=2;g.rules.last=5;g.hitLock=0;assert.ok(g.contact(p,{x:1.5,z:0},1));g.hitLock=10;for(let i=0;i<60&&g.ball.live;i++)g.update(1/60);assert.ok(events.includes('net'));assert.equal(g.ball.live,false);assert.equal(g.rules.points[1],1);assert.match(g.message,/Terceiro toque na rede/)});
test('largada baixa ou cortada alta pode cair perto da rede',()=>{
 for(const jumping of [false,true]){
  const g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true},()=>{}),p=g.controlled;
  Object.assign(p,{x:-1.5,z:0,y:jumping?2:0});
  Object.assign(g.ball,{x:p.x,y:jumping?5:2.7,z:0,live:true});
  Object.assign(g.rules,{side:0,touches:1,last:5});
  assert.ok(g.contact(p,{x:1.5,z:0},1,false,null,jumping?0:2));
  assert.equal(g.lastHit,jumping?'Ataque':'Largada');
  assert.equal(g.flight.target.x,1.5);
  g.hitLock=10;
  for(let i=0;i<120&&g.ball.live;i++)g.update(1/60);
  assert.equal(g.rules.points[0],1);
 }
});
test('ataque sem salto ao fundo e ataque saltando curto funcionam em ambos os lados',()=>{for(let team of [0,1])for(let mode of ['long','jump']){let events=[],g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},t=>events.push(t)),p=g.players[team*6+2],sign=team?-1:1;p.x=-sign*1.5;p.z=0;p.y=mode==='jump'?2:0;Object.assign(g.ball,{x:p.x,y:mode==='jump'?5:3.35,z:0,live:true});g.serveFlight=false;g.rules.side=team;g.rules.touches=1;g.rules.last=team*6+5;g.hitLock=0;assert.ok(g.contact(p,{x:sign*(mode==='long'?5:1.5),z:0},1));g.hitLock=10;let crossed=false;for(let i=0;i<120&&g.ball.live;i++){g.update(1/60);if(g.ball.x*sign>0)crossed=true}assert.ok(crossed,`${team} ${mode}`);assert.ok(!events.includes('net'),`${team} ${mode}`)}});
test('mira curta é válida no chão para o toque contextual',()=>{let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true},()=>{});g.aim={x:1,z:0};assert.equal(g.aimValid(),true);g.aim.z=5;assert.equal(g.aimValid(),false)});
test('a potência do saque viagem aumenta a velocidade',()=>{function serve(power){let g=new Game({role:'Levantador',difficulty:'Normal',quick:true,training:false},()=>{});g.jump(g.controlled);for(let i=0;i<12;i++)g.update(1/60);g.userServe({x:7,z:0},power);return g.ball.vx}assert.ok(serve(1)>serve(.12)*1.2)});
test('largada explícita não recebe potência de cortada máxima',()=>{let events=[],g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},type=>events.push(type)),p=g.controlled;p.x=-1.5;p.z=0;p.y=.5;Object.assign(g.ball,{x:p.x,y:2.7,z:0,live:true});g.serveFlight=false;g.rules.side=0;g.rules.touches=1;g.rules.last=5;g.hitLock=0;assert.ok(g.contact(p,{x:1.5,z:0},1,false,null,2));assert.equal(g.lastHit,'Largada');assert.equal(g.ball.comet,false);assert.ok(!events.includes('impact'));assert.ok(g.ball.gravity>0)});
test('bola caindo sobre o usuário gera recepção automática para o local do mouse',()=>{let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},()=>{}),p=g.controlled;p.x=-4;p.z=1;p.y=0;g.aim={x:-2,z:-2};Object.assign(g.ball,{x:p.x,y:2,z:p.z,vx:0,vy:-2,vz:0,live:true,targetTeam:0});g.hitLock=0;g.rules.side=1;g.rules.touches=1;g.rules.last=8;g.update(1/60);assert.equal(g.rules.side,0);assert.equal(g.rules.touches,1);assert.equal(g.rules.last,p.id);assert.equal(g.lastHit,'Recepção');assert.ok(g.ball.vx>0);assert.ok(g.ball.vz<0);assert.ok(g.ball.vy>0)});
test('segundo toque automático levanta na direção do mouse',()=>{let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},()=>{}),p=g.controlled;p.x=-4;p.z=1;p.y=0;g.aim={x:-2,z:2};Object.assign(g.ball,{x:p.x,y:2,z:p.z,vx:0,vy:-2,vz:0,live:true,targetTeam:0});g.hitLock=0;g.rules.side=0;g.rules.touches=1;g.rules.last=1;g.update(1/60);assert.equal(g.rules.touches,2);assert.equal(g.lastHit,'Levantamento');assert.ok(g.ball.vx>0&&g.ball.vz>0);assert.ok(g.ball.vy>0)});
test('terceiro toque permanece manual mesmo com bola caindo sobre o usuário',()=>{let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},()=>{}),p=g.controlled;p.x=-4;p.z=1;Object.assign(g.ball,{x:p.x,y:2,z:p.z,vx:0,vy:-2,vz:0,live:true,targetTeam:0});g.hitLock=0;g.rules.side=0;g.rules.touches=2;g.rules.last=1;g.setTarget={team:0,playerId:p.id,x:p.x,z:p.z};g.update(1/60);assert.equal(g.rules.touches,2);assert.equal(g.rules.last,1);assert.ok(g.ball.vy<0)});
test('contato automático não interfere ao ajustar a mira nem em bola subindo',()=>{for(let scenario of ['aiming','ascending','outside']){let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},()=>{}),p=g.controlled;p.x=-4;p.z=1;g.aim={x:-2,z:0};Object.assign(g.ball,{x:p.x+(scenario==='outside'?1.1:0),y:2,z:p.z,vx:0,vy:scenario==='ascending'?2:-2,vz:0,live:true,targetTeam:0});g.hitLock=0;g.rules.side=0;g.rules.touches=0;g.rules.last=8;g.touchAiming=scenario==='aiming';assert.equal(g.autoContact(),false);assert.equal(g.rules.touches,0)}});
test('recepção automática com mira adversária faz devolução suave',()=>{let g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,training:false},()=>{}),p=g.controlled;p.x=-4;p.z=0;g.aim={x:4,z:1};Object.assign(g.ball,{x:p.x,y:2,z:0,vy:-2,live:true,targetTeam:0});g.hitLock=0;g.rules.side=1;g.rules.touches=1;g.rules.last=8;assert.equal(g.autoContact(),true);assert.equal(g.lastHit,'Largada');assert.equal(g.ball.comet,false);assert.ok(g.ball.vx>0)});
test('coordenação mantém interceptador estável diante de pequenas oscilações',async()=>{let {makePlayers,coordinateInterceptor}=await import('../src/ai.js');let all=makePlayers(),a=all[2],b=all[5],state={},rules={side:1,touches:1,last:10,rotation:[0,0]};a.x=b.x=-4;a.z=-.3;b.z=.3;let changes=0,last=null;for(let i=0;i<120;i++){let path=[{x:-4,y:1.5,z:i%2?.08:-.08,t:.8}],selected=coordinateInterceptor(state,[a,b],path,0,rules,3.7,false,null,true,1/60);if(last!==null&&last!==selected.player.id)changes++;last=selected.player.id}assert.ok(changes<=1,`trocas: ${changes}`);let previous=state.selection.player,other=previous===a?b:a;previous.x=-8;other.x=-2;let path=[{x:-2,y:1.5,z:other.z,t:.5}];for(let i=0;i<20;i++)coordinateInterceptor(state,[a,b],path,0,rules,3.7,false,null,true,1/60);assert.equal(state.selection.player.id,other.id)});
test('troca de jogada ou destinatário atualiza a escolha sem espera',async()=>{let {makePlayers,coordinateInterceptor}=await import('../src/ai.js');let [a,b]=makePlayers().filter(p=>p.team===0&&p.role==='Ponteiro'),state={},rules={side:0,touches:2,last:0,rotation:[0,0]},path=[{x:-3,y:1.5,z:0,t:.8}];let first=coordinateInterceptor(state,[a],path,0,rules,3.7,false,a.id,true,1/60);assert.equal(first.player.id,a.id);let next=coordinateInterceptor(state,[b],path,0,rules,3.7,false,b.id,true,1/60);assert.equal(next.player.id,b.id)});

test('6x6 desktop permite armar o ataque junto com o salto e soltar separadamente',()=>{
 for(const [delay,comet,special] of [[.2,false,false],[.24,true,false],[.48,true,true]]){
  const g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,desktopCharge:true},()=>{});
  const p=g.controlled;
  Object.assign(p,{x:-4,z:0});
  Object.assign(g.ball,{x:-4,z:0,y:4.8,live:true,targetTeam:0});
  Object.assign(g.rules,{side:0,touches:2,last:99});
  g.hitLock=0;
  g.beginCharge('jump');
  g.clock=.6-delay;
  g.beginCharge('attack');
  g.clock=.6;
  assert.equal(p.y,0);
  g.releaseCharge('jump');
  assert.equal(g.charging.jump,null);
  assert.notEqual(g.charging.attack,null);
  for(let i=0;i<35;i++)g.updateJump(p,1/60);
  assert.ok(Math.abs(p.y-3.75)<.02);
  assert.ok(g.releaseCharge('attack'));
  assert.equal(g.flight.comet,comet);
  assert.equal(g.flight.special,special);
  assert.equal(g.charging.attack,null);
 }
});

test('6x6 desktop cancela as duas cargas no ponto e respeita o salto de fundo',()=>{
 const g=new Game({role:'Ponteiro',difficulty:'Normal',quick:true,desktopCharge:true},()=>{});
 g.rules.rotation[0]=2;
 g.controlled.x=-2;
 g.ball.live=true;
 g.beginCharge('jump');
 g.clock+=1;
 g.releaseCharge('jump');
 assert.equal(g.controlled.vy,0);
 g.beginCharge('jump');
 g.beginCharge('attack');
 g.point(1,'Teste');
 assert.deepEqual(g.charging,{jump:null,attack:null});
});

test('6x6 sorteia apenas uma vez por levantamento e acompanha a mira com um defensor',()=>{
 const own=[1,4,7].map(x=>({x,y:0,z:0})),state={};
 const game={controlled:{id:2},rules:{side:0,last:1,touches:2},flight:{},clock:0,
  ball:{live:true,targetTeam:0},setTarget:{playerId:2},displayAim:()=>({x:6,z:1})};
 const read=()=>readAttackAim(game,state,own,[own[0]],false,()=>.49);
 assert.equal(read().player,own[2]);
 game.clock=.2;
 game.displayAim=()=>({x:3,z:1});
 assert.equal(read().player,own[2]);
 assert.equal(read().target.x,3);
 game.flight={};
 assert.equal(readAttackAim(game,state,own,[],false,()=>.5).player,null);
 game.clock=1;
 assert.equal(read().player,null);
});
