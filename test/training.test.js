import test from 'node:test';
import assert from 'node:assert/strict';
import {TrainingGame} from '../src/training.js';
import {attackLanes} from '../src/training-options.js';

const step=1/60;
function drill(kind,position,variation){
 const game=new TrainingGame({role:'Ponteiro',difficulty:'Normal',quick:true},()=>{});
 game.configure(kind,position,variation);
 return game;
}
function advanceUntil(game,condition){
 for(let i=0;i<360;i++){
  if(condition(game))return;
  game.update(step);
 }
 assert.fail(`O treino ficou em ${game.stage}: ${game.message}`);
}
const activePlayers=game=>game.players.filter(player=>!player.inactive);

test('treinos mantêm só os atletas necessários e repetem sem marcar pontos',()=>{
 for(const [kind,counts] of Object.entries({attack:[3,0],defense:[1,2],block:[1,2],serve:[1,0],set:[6,0]})){
  const game=drill(kind);
  assert.deepEqual([0,1].map(team=>activePlayers(game).filter(p=>p.team===team).length),counts);
  if(kind==='serve')assert.ok(game.userTouch());
  advanceUntil(game,g=>g.repetitions===1);
  advanceUntil(game,g=>g.stage==='ready');
  assert.deepEqual(game.rules.points,[0,0]);
  assert.equal(game.rules.over,false);
 }
});

test('escolha do atacante muda a origem das cortadas, inclusive de fundo',()=>{
 for(const lane of attackLanes){
  const game=drill('defense',lane.id);
  advanceUntil(game,g=>g.stage==='incoming');
  assert.equal(game.flight.playerId,6+lane.index);
  assert.ok(Math.abs(game.flight.origin.x-lane.x)<.1);
  assert.ok(Math.abs(game.flight.origin.z+lane.z)<.1);
 }
});

test('nas cinco posições de ataque, o líbero passa e o levantador entrega a bola ao usuário',()=>{
 for(const lane of attackLanes){
  const game=drill('attack',lane.id);
  const p=game.controlled;
  advanceUntil(game,g=>g.flight?.kind==='pass');
  const pass=game.flight;
  const libero=game.players[pass.playerId];
  assert.equal(libero.role,'Líbero');
  assert.equal(libero.inactive,false);
  assert.ok(pass.origin.x<-3);
  assert.equal(game.rules.touches,1);
  assert.equal(game.userTouch(),false);
  advanceUntil(game,g=>g.flight?.kind==='set');
  assert.ok(Math.abs(game.flight.started-pass.started-1.38)<step);
  assert.equal(game.rules.touches,2);
  assert.equal(game.setTarget.playerId,p.id);
  advanceUntil(game,g=>g.stage==='feed'&&g.ball.vy<0&&g.ball.y<=3.35&&Math.hypot(g.ball.x-p.x,g.ball.z-p.z)<=1.15);
  assert.ok(game.userTouch(),lane.label);
  assert.equal(game.flight.kind,'tip');
  advanceUntil(game,g=>g.repetitions===1&&g.stage==='attack-pass');
  assert.equal(game.flight.playerId,libero.id);
 }
});

test('exercício de bloqueio responde ao salto perto da rede',()=>{
 const game=drill('block','middle');
 advanceUntil(game,g=>g.setTarget&&g.setTarget.time-g.clock<.38);
 game.controlled.z=-.5;
 game.special();
 advanceUntil(game,g=>g.flight?.kind==='block');
 assert.equal(game.flight.playerId,game.controlled.id);
});

test('um passe da linha de recepção pode ser levantado para o atacante escolhido',()=>{
 const game=drill('set','net');
 const p=game.controlled;
 advanceUntil(game,g=>g.stage==='pass'&&g.ball.vy<0&&g.ball.y<2.8&&Math.hypot(g.ball.x-p.x,g.ball.z-p.z)<1);
 assert.ok(game.flight.origin.x<-3);
 game.aim={x:-1.92,z:-3.15};
 assert.ok(game.userTouch());
 assert.equal(game.flight.target.z,-3.15);
 const hitter=game.setTarget.playerId;
 advanceUntil(game,g=>g.flight?.kind==='attack');
 assert.equal(game.flight.playerId,hitter);
 game.configure('set','back-6');
 assert.ok(game.controlled.x<-3);
});
