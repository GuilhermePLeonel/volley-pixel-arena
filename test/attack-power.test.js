import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {PLAYER_NET_GAP,MAX_SPIKE_SPEED} from '../src/physics.js';

const frame=1/60;
const makeGame=(notify=()=>{})=>new Game({role:'Ponteiro',difficulty:'Normal',quick:true},notify);

test('ângulo forte do fundo usa a altura da bola e a distância da rede nos dois lados',()=>{
 for(const team of [0,1]){
  const g=makeGame(),p=g.players[team*6+2], sign=team?-1:1;
  p.y=2;
  g.aim={x:1.3*sign,z:1};
  let lastDepth=0;
  for(const distance of [3,4,5]){
   Object.assign(g.ball,{x:-distance*sign,y:4.6,z:0,live:true});
   p.x=g.ball.x;
   const shot=g.planShot(p,g.aim,1,3);
   assert.equal(shot.gravity,0);
   const depth=Math.abs(shot.destination.x);
   assert.ok(depth>lastDepth&&depth<=9);
   const netHeight=g.ball.y+(shot.destination.y-g.ball.y)*distance/(distance+depth);
   assert.ok(netHeight>2.55&&netHeight<2.6);
   assert.equal(shot.destination.z,g.aim.z);
   lastDepth=depth;
  }
  g.ball.y=3.3;
  const limited=g.planShot(p,g.aim,1,3);
  assert.equal(limited.destination.x,9*sign);
  assert.equal(limited.gravity,0);
  assert.deepEqual(g.planShot(p,g.aim,.65,3).destination,limited.destination);
  assert.equal(g.planShot(p,g.aim,.25,3,2).kind,'Largada');
 }
});

test('cortadas médias, máximas e azuis cruzam em linha reta e caem na mira corrigida',()=>{
 for(const team of [0,1])for(const distance of [1.4,4])for(const power of [.65,1]){
  const g=makeGame(),p=g.players[team*6+2],sign=team?-1:1;
  Object.assign(p,{x:-distance*sign,y:2,z:-2,takeoffX:-distance*sign,attackJump:true,runningTakeoff:true});
  Object.assign(g.ball,{x:p.x,y:3.95,z:p.z,live:true});
  Object.assign(g.rules,{side:team,touches:2,last:null});
  assert.ok(g.contact(p,{x:.15*sign,z:2},power));
  const {target,origin}=g.flight;
  assert.ok(Math.abs(target.x)>.15);
  assert.equal(g.flight.special,power===1);
  assert.equal(g.ball.gravity,0);
  const {vx,vy,vz}=g.ball;
  for(let i=0;i<150&&g.ball.live;i++){
   g.hitLock=10;
   g.update(frame);
   assert.deepEqual([g.ball.vx,g.ball.vy,g.ball.vz],[vx,vy,vz]);
   const fraction=(g.ball.x-origin.x)/(target.x-origin.x);
   assert.ok(Math.abs(g.ball.y-origin.y-(target.y-origin.y)*fraction)<1e-9);
   assert.ok(Math.abs(g.ball.z-origin.z-(target.z-origin.z)*fraction)<1e-9);
  }
  assert.equal(g.rules.points[team],1);
  assert.ok(Math.abs(g.ball.x-target.x)<1e-9);
  assert.ok(Math.abs(g.ball.z-target.z)<1e-9);
  if(power===1){
   assert.ok(Math.abs(g.flight.end.x-target.x)<1e-9);
   assert.equal(g.flight.end.y,target.y);
   assert.ok(Math.abs(g.flight.end.z-target.z)<1e-9);
  }
 }
});

function jumpAttack({run=false,moveAtBoundary=false,peak=true,x=-2,y=3.2,notify}={}){
 const g=makeGame(notify),p=g.controlled;
 Object.assign(p,{x:moveAtBoundary?-PLAYER_NET_GAP:x,z:0});
 Object.assign(g.ball,{x:5,y:5,live:true,targetTeam:1,gravity:0});
 g.hitLock=10;
 if(run){
  g.keys={w:true};
  for(let i=0;i<10;i++)g.update(frame);
  g.keys={};
 }
 g.special();
 if(peak)while(p.vy>0)g.update(frame);
 else for(let i=0;i<10;i++)g.update(frame);
 Object.assign(g.rules,{side:0,touches:2,last:5});
 Object.assign(g.ball,{x:p.x,y,z:p.z,targetTeam:0});
 g.aim={x:6,z:.65};
 g.hitLock=0;
 assert.ok(g.userTouch());
 return g;
}

test('só corrida de aproximação real seguida de acerto no ápice ativa a cortada especial',()=>{
 const strong=jumpAttack();
 assert.equal(strong.ball.comet,true);
 assert.equal(strong.flight.special,false);
 assert.equal(jumpAttack({run:true,peak:false}).controlled.hitHold,null);
 assert.equal(jumpAttack({run:true,moveAtBoundary:true}).flight.special,false);

 const impacts=[];
 const special=jumpAttack({run:true,notify:(type,data)=>{if(type==='impact')impacts.push(data);}});
 assert.equal(special.flight.special,true);
 assert.ok(Math.hypot(special.ball.vx,special.ball.vy,special.ball.vz)>Math.hypot(strong.ball.vx,strong.ball.vy,strong.ball.vz));
 for(const shot of [strong,special]){
  const {ball,clock}=shot;
  const initial=[ball.x,ball.y,ball.z,ball.angle,ball.spin];
  const p=shot.controlled,height=p.y;
  assert.equal(p.hitHold.remaining,.4);
  assert.equal(p.hitHold.flight,shot.flight);
  assert.equal(ball.impact.ground,false);
  assert.ok(ball.impact.strength>=.24&&ball.impact.time===clock);
  assert.equal(shot.userTouch(),false);
  for(let i=0;i<24;i++){
   assert.ok(p.hitHold);
   shot.update(frame);
   assert.equal(p.y,height);
   assert.equal(p.actionTime,.55);
   assert.ok(shot.clock>clock);
   assert.deepEqual([ball.x,ball.y,ball.z,ball.angle,ball.spin],initial);
  }
  assert.equal(p.hitHold,null);
  shot.update(frame);
  assert.ok(p.y<height);
  assert.notEqual(ball.x,initial[0]);
 }
 assert.equal(impacts.length,1);
 assert.equal(impacts[0].special,true);
});

test('rede segura jogadores e bots em seus lados, inclusive durante o bloqueio',()=>{
 const g=makeGame(),player=g.controlled;
 Object.assign(g.ball,{x:5,y:5,live:true,targetTeam:1,gravity:0});
 Object.assign(player,{x:-PLAYER_NET_GAP-.22,z:0});
 g.hitLock=10;
 for(const bot of [g.players[1],g.players[7]]){
  const sign=bot.team?1:-1;
  Object.assign(bot,{x:sign*(PLAYER_NET_GAP+.03),navX:0,navZ:bot.z,moveVX:-sign*22,moveVZ:0});
 }
 g.keys={w:true};
 g.special();
 for(let i=0;i<35;i++){
  g.update(frame);
  assert.ok(g.players.every(p=>p.x*(p.team?1:-1)>=PLAYER_NET_GAP));
 }
 assert.equal(player.x,-PLAYER_NET_GAP);
 assert.ok(player.y>1);
 g.hitLock=0;
 g.flight={kind:'attack',team:1,origin:{x:2,y:3,z:0}};
 assert.equal(g.tryBlock(1,2.8,player.z),true);
});

test('rival pode lançar cometa mais rápido na janela alta sem congelar a partida',()=>{
 const impacts=[],g=makeGame((type,data)=>{if(type==='impact')impacts.push(data);});
 const rival=g.players[8];
 Object.assign(rival,{x:2,y:1.76,vy:1.05,z:0,takeoffX:2});
 Object.assign(g.ball,{x:2,y:3.45,z:0,live:true});
 Object.assign(g.rules,{side:1,touches:2,last:null});
 g.aiAttackAim=()=>({x:-7,z:.2});
 const random=Math.random;
 try{Math.random=()=>.07;assert.ok(g.aiHit(rival));}
 finally{Math.random=random;}
 assert.equal(g.flight.special,true);
 assert.ok(rival.hitHold);
 assert.equal(g.controlled.hitHold,null);
 assert.equal(impacts[0].special,true);
 assert.ok(Math.hypot(g.ball.vx,g.ball.vy,g.ball.vz)>MAX_SPIKE_SPEED);
 const x=g.ball.x,z=g.controlled.z;
 g.keys={d:true};
 g.update(frame);
 assert.equal(g.ball.x,x);
 assert.notEqual(g.controlled.z,z);
 for(let i=0;i<24;i++)g.update(frame);
 assert.notEqual(g.ball.x,x);
});

test('bloqueio cai atrás do atacante, que não rebate antes da cobertura',()=>{
 for(const team of [0,1])for(const depth of [1.05,4.6]){
  const g=makeGame(),sign=team?1:-1;
  const hitter=team?g.players[8]:g.controlled;
  const blocker=g.players[(1-team)*6+2];
  Object.assign(hitter,{x:sign*depth,y:1.8,z:0});
  Object.assign(blocker,{x:-sign*1.04,y:1.25,z:0,actionPose:'block'});
  Object.assign(g.ball,{live:true,x:hitter.x,y:3,z:0,vx:-sign*20,vy:-1,vz:0});
  g.hitLock=0;
  g.trackFlight('attack',hitter,{x:-sign*7,y:.264,z:0});
  assert.ok(g.tryBlock(team,3,0));
  assert.ok(g.flight.target.x*sign>depth+1.15);
  g.hitLock=0;
  Object.assign(g.ball,{x:hitter.x,y:2.7,z:0,vy:-1});
  const target={x:-sign*6,z:0};
  g.aim=target;
  assert.equal(g.autoContact(),false);
  assert.equal(g.contact(hitter,target,1),false);
  const teammate=g.players[team*6+1];
  Object.assign(teammate,{x:hitter.x,z:0});
  assert.ok(g.contact(teammate,{x:sign*2,z:0},.45));
  assert.equal(g.rules.touches,1);
  assert.equal(g.isBlockedHitter(hitter),false);
 }
});

test('cortada marca a queda no contato e mantém o alvo durante a pausa',()=>{
 const g=jumpAttack({run:true,moveAtBoundary:true});
 assert.ok(g.ballHold);
 assert.equal(g.landingAim,g.flight.target);
 assert.ok(g.ball.impact.stretch);
 const target=g.landingAim;
 g.update(.05);
 assert.equal(g.landingAim,target);
});
