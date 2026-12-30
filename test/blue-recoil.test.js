import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';

const frame=1/60;
const makeGame=()=>new Game({role:'Ponteiro',difficulty:'Normal',quick:true},()=>{});
const advance=(game,frames)=>{for(let i=0;i<frames;i++)game.update(frame)};

function incoming(game,receiver,kind,special,vx,vz){
 const sender=game.players[receiver.team?0:6];
 Object.assign(game.ball,{x:receiver.x,y:1.7,z:receiver.z,live:true,vx,vy:-2,vz,targetTeam:receiver.team});
 Object.assign(game.rules,{side:sender.team,touches:kind==='serve'?1:3,last:sender.id,lastTouchTeam:sender.team});
 game.trackFlight(kind,sender,{x:receiver.x+vx*.2,z:receiver.z+vz*.2,y:.24});
 game.flight.special=special;
 game.ball.comet=true;
 game.hitLock=0;
}

test('receptor da cortada azul voa e se recupera um segundo após cair',()=>{
 const game=makeGame(),receiver=game.players[8];
 Object.assign(receiver,{x:4,z:-1});
 incoming(game,receiver,'attack',true,24,18);
 assert.ok(game.contact(receiver,{x:2,z:0},.45,true));
 assert.equal(game.rules.last,receiver.id);
 assert.equal(game.flight.kind,'pass');
 assert.equal(game.ball.comet,false);

 advance(game,15);
 assert.ok(receiver.x>4&&receiver.z>-1);
 assert.ok(Math.abs((receiver.x-4)*18-(receiver.z+1)*24)<1e-9);
 assert.ok(receiver.y>1);
 advance(game,21);
 assert.ok(receiver.y<1e-8);
 const position=[receiver.x,receiver.z];
 assert.ok(Math.abs(Math.hypot(receiver.x-4,receiver.z+1)-4.4)<1e-9);
 advance(game,59);
 assert.deepEqual([receiver.x,receiver.z],position);
 assert.ok(receiver.recoil);
 game.jump(receiver);
 assert.equal(receiver.vy,0);
 game.hitLock=0;
 Object.assign(game.ball,{x:receiver.x,z:receiver.z,y:1.7,live:true});
 assert.equal(game.contact(receiver,{x:2,z:0},.45,true),false);
 advance(game,1);
 assert.equal(receiver.recoil,null);
});

test('saque azul impede movimento do usuário e para na borda sem desviar do rumo',()=>{
 const game=makeGame(),receiver=game.controlled;
 Object.assign(receiver,{x:-8.8,z:5.15});
 incoming(game,receiver,'serve',true,-27,9);
 game.aim={x:-2,z:0};
 assert.ok(game.userTouch());
 game.keys.w=true;
 advance(game,36);
 assert.ok(Math.abs(receiver.z-5.6)<1e-9);
 assert.ok(Math.abs(receiver.x+10.15)<1e-9);
 advance(game,59);
 assert.ok(Math.abs(receiver.x+10.15)<1e-9);
 advance(game,2);
 assert.equal(receiver.recoil,null);
 assert.ok(receiver.x>-10.15);
});

test('saque e cortada dourados não causam recuo',()=>{
 for(const kind of ['serve','attack']){
  const game=makeGame(),receiver=game.players[8];
  incoming(game,receiver,kind,false,24,0);
  assert.ok(game.contact(receiver,{x:3,z:0},.45,true));
  assert.equal(receiver.recoil,null);
 }
});

test('bloqueio de bola azul empurra o bloqueador na direção da cortada',()=>{
 const game=makeGame(),blocker=game.players[8];
 Object.assign(blocker,{x:1.04,y:1.3,z:0,actionPose:'block'});
 incoming(game,blocker,'attack',true,24,12);
 assert.ok(game.tryBlock(0,3,0));
 assert.equal(game.flight.kind,'block');
 assert.ok(blocker.recoil.dx>0&&blocker.recoil.dz>0);
 assert.ok(Math.abs(blocker.recoil.dx-2*blocker.recoil.dz)<1e-9);
});

test('bot derrubado resolve uma única tentativa de passe e a dupla pode devolver sem saltar',t=>{
 const random=t.mock.method(Math,'random',()=>.2);
 for(const kind of ['serve','attack'])for(const safe of [true,false]){
  const game=makeGame(),receiver=game.players[8],mate=game.players[6];
  Object.assign(receiver,{x:4,z:-1});
  incoming(game,receiver,kind,true,24,0);
  random.mock.mockImplementation(()=>safe ? .49 : .50);
  assert.ok(game.contact(receiver,{x:2,z:0},.45,true));
  assert.ok(receiver.recoil&&game.flight.emergency);
  assert.equal(game.aimValid(game.flight.target),safe);
  if(safe){
   game.hitLock=0;
   Object.assign(game.ball,{x:mate.x,y:1.6,z:mate.z,vy:-1});
   assert.ok(game.aiHit(mate));
   assert.equal(game.flight.kind,'free');
   assert.equal(game.ball.targetTeam,0);
   assert.equal(mate.y,0);
  }
 }
});
