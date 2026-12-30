import assert from 'node:assert/strict';
import test from 'node:test';
import {Game} from '../src/game.js';
import {PLAYER_NET_GAP} from '../src/physics.js';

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
 assert.ok(Math.hypot(p.x-x,p.z-z)<.8);
 assert.ok(game.ball.vy>6);
 const clock=game.clock;
 for(let i=0;i<15;i++)game.update(step);
 assert.ok(game.clock>clock);
 assert.deepEqual([game.ball.x,game.ball.y,game.ball.z],[x,y,z]);
 for(let i=0;i<12;i++)game.update(step);
 assert.ok(game.ball.y>y);
 assert.equal(game.rules.touches,1);
});
