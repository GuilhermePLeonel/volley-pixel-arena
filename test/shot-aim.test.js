import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';

const game=(role='Ponteiro')=>new Game({role,difficulty:'Normal',quick:true},()=>{});
const nearNet={x:.1,z:1};

test('a mira da cortada abre com a altura do salto e aprofunda longe da rede',()=>{
 const g=game(),p=g.controlled;
 g.aim={...nearNet};
 Object.assign(p,{x:-1.5,y:.8,z:0});
 const near=g.displayAim().x;
 p.x=-6;
 const low=g.displayAim().x;
 p.y=2.6;
 const high=g.displayAim().x;
 assert.ok(near>nearNet.x&&low>near&&high<low);
 assert.deepEqual(g.aim,nearNet);
 p.y=0;
 assert.deepEqual(g.displayAim(),nearNet);

 p.y=1;
 g.aim={x:-2,z:1};
 Object.assign(g.rules,{side:p.team,touches:1});
 assert.deepEqual(g.displayAim(),g.aim);
});

test('cursor, prévia e destino da cortada forte usam o mesmo limite',()=>{
 const g=game(),p=g.controlled;
 Object.assign(p,{x:-4,y:1.9,z:0,vy:0,attackJump:true,takeoffX:-4});
 Object.assign(g.ball,{x:p.x,y:4.45,z:0,live:true});
 Object.assign(g.rules,{side:0,touches:2});
 g.aim={x:.2,z:2};
 g.touchAiming=true;
 const displayed=g.displayAim();
 assert.ok(displayed.x>4.9&&displayed.x<=9);
 assert.equal(displayed.z,2);
 assert.deepEqual(g.previewShot().destination,displayed);
 assert.ok(g.userTouch());
 assert.deepEqual(g.flight.target,displayed);
 assert.equal(g.ball.gravity,0);
});

test('a mira do saque respeita a quadra e permite cair mais perto com contato alto',()=>{
 const g=game('Levantador'),p=g.controlled;
 g.aim={x:-2,z:7};
 p.x=-9.4;
 const nearer=g.displayAim();
 p.x=-10.4;
 const standing=g.displayAim();
 p.y=1.7;
 const jumping=g.displayAim();
 assert.ok(nearer.x>0&&standing.x>nearer.x&&jumping.x<standing.x);
 assert.equal(jumping.z,4.5);
 assert.deepEqual(g.aim,{x:-2,z:7});
 g.touchAiming=true;
 assert.deepEqual(g.previewShot().destination,jumping);
 assert.ok(g.userTouch());
 assert.deepEqual(g.flight.target,jumping);
});

test('o saque apontado na linha de fundo cai no alvo a partir do cursor limitado',()=>{
 const g=game('Levantador');
 g.aim={x:12,z:0};
 const displayed=g.displayAim();
 assert.equal(displayed.x,9);
 assert.ok(g.userTouch());
 g.hitLock=10;
 for(let i=0;i<180&&g.ball.live;i++)g.update(1/60);
 assert.equal(g.rules.points[0],1);
 assert.ok(Math.abs(g.ball.x-displayed.x)<.002);
});
