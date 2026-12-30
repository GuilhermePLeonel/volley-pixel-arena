import assert from 'node:assert/strict';
import test from 'node:test';
import {Game} from '../src/game.js';
import {BALL_RADIUS,PLAYER_NET_GAP} from '../src/physics.js';

const step=1/60;
function match(ballX,ballZ){
 const game=new Game({role:'Ponteiro',difficulty:'Normal',quick:true},()=>{});
 game.updateBots=()=>{};
 const p=game.controlled;
 Object.assign(p,{x:-5,z:0,facing:Math.PI,y:0,vy:0});
 Object.assign(game.ball,{x:ballX,y:.88,z:ballZ,vx:0,vy:-.22,vz:0,live:true,targetTeam:0,gravity:5});
 game.aim={x:8,z:-4};
 game.keys={d:true};
 return game;
}

test('mergulho segue o movimento, recupera bola baixa e faz um único toque',()=>{
 const game=match(-5,2.25),p=game.controlled;
 assert.ok(game.diveForward());
 assert.equal(p.dive.dx,0);
 assert.equal(p.dive.dz,1);
 assert.equal(game.diveForward(),false);
 assert.equal(game.userTouch(),false);
 for(let i=0;i<68;i++)game.update(step);
 assert.equal(p.dive,null);
 assert.equal(p.x,-5);
 assert.ok(p.z>2);
 assert.equal(game.rules.touches,1);
 assert.equal(game.rules.last,p.id);
 assert.equal(game.flight.kind,'pass');
});

test('mergulho perde a bola fora da direção e respeita a rede',()=>{
 const game=match(-5,-2.25),p=game.controlled;
 assert.ok(game.diveForward());
 for(let i=0;i<40;i++)game.update(step);
 assert.notEqual(game.rules.lastTouchTeam,0);
 game.ball.live=true;
 Object.assign(p,{x:-1.08,z:0,y:0,vy:0});
 game.keys={w:true};
 assert.ok(game.diveForward());
 for(let i=0;i<24;i++)game.update(step);
 assert.equal(p.x,-PLAYER_NET_GAP);
});

test('mergulho alcança ataque distante e deslocado para o lado sem repetir o toque',()=>{
 const game=match(-4.07,4);
 Object.assign(game.ball,{y:2.9,vy:-6,gravity:0});
 assert.ok(game.diveForward());
 for(let i=0;i<20;i++)game.update(step);
 assert.ok(game.controlled.dive.saved);
 assert.ok(game.ball.live&&game.ball.vy>0);
 assert.equal(game.flight.kind,'pass');
 assert.equal(game.rules.touches,1);
});

test('defesa estendida aproxima o atleta e segura o impacto sem parar a partida',()=>{
 const game=match(-3.8,4.55),p=game.controlled;
 Object.assign(game.ball,{y:2.6,vy:-4,gravity:0});
 assert.ok(game.diveForward());
 for(let i=0;i<24&&!game.ballHold;i++)game.update(step);
 assert.ok(game.ballHold);
 const {x,y,z}=game.ball;
 // The hands, not the athlete's center, should be within contact distance.
 assert.ok(Math.hypot(p.x-x,p.z+.67-z)<=BALL_RADIUS+.14+1e-8);
 assert.ok(game.ball.vy>6);
 const clock=game.clock;
 for(let i=0;i<15;i++)game.update(step);
 assert.ok(game.clock>clock);
 assert.deepEqual([game.ball.x,game.ball.y,game.ball.z],[x,y,z]);
 for(let i=0;i<12;i++)game.update(step);
 assert.ok(game.ball.y>y);
 assert.equal(game.rules.touches,1);
});

test('bola ao alcance das mãos não desloca o jogador nem interrompe a trajetória',()=>{
 const g=match(-5,0),p=g.controlled;
 g.diveForward();
 g.updateDive(p,.14);
 const {x,z,facing}=p;
 g.ball.x=x+.15;g.ball.z=z+.7;
 g.diveContact(p);
 assert.ok(p.dive.saved);
 assert.equal(p.dive.assist,undefined);
 assert.deepEqual([p.x,p.z,p.facing],[x,z,facing]);
});

test('margem extra aproxima sem girar e termina no mesmo destino nas duas animações',t=>{
 const random=t.mock.method(Math,'random',()=>.5);
 for(const roll of [false,true]){
  const game=match(-5,0),p=game.controlled;
  random.mock.mockImplementation(()=>roll ? .499 : .5);
  game.diveForward();
  const dive=p.dive,{targetX,targetZ,dx,dz}=dive,facing=p.facing;
  assert.equal(dive.roll,roll);
  game.updateDive(p,.10);
  const start=p.x;
  game.ball.x=start+1;game.ball.z=p.z+.67;
  game.diveContact(p);
  assert.ok(p.x>start&&p.x<game.ball.x);
  assert.deepEqual([dive.targetX,dive.targetZ,dive.dx,dive.dz,p.facing],[targetX,targetZ,dx,dz,facing]);
  game.keys={};
  for(let i=0;i<60;i++)game.update(step);
  assert.equal(p.dive,null);
  assert.deepEqual([p.x,p.z],[targetX,targetZ]);
 }
});
