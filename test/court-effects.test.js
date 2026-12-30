import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {PowerEffects} from '../src/power-effects.js';
import {CourtNet} from '../src/net.js';
import {BALL_RADIUS} from '../src/physics.js';

test('rastro segue a curva, afina e muda de cor sem reaparecer no saque',()=>{
 const fx=new PowerEffects(new THREE.Scene(),BALL_RADIUS);
 const game={clock:0,ball:{live:true},flight:{}};
 const root=new THREE.Group(),camera=new THREE.PerspectiveCamera();
 camera.position.z=10;
 for(let i=0;i<3;i++){
  root.position.set(i,i===1?1:0,0);
  game.clock+=.1;
  fx.update(game,camera,root);
 }
 const vertex=i=>new THREE.Vector3().fromBufferAttribute(fx.positions,i);
 assert.equal(vertex(0).distanceTo(vertex(1)),0);
 assert.equal(vertex(2).lerp(vertex(3),.5).y,1);
 assert.ok(Math.abs(vertex(4).distanceTo(vertex(5))-2*BALL_RADIUS)<1e-6);
 assert.equal(fx.rim.material.color.getHex(),0xffffff);
 game.ball.comet=true;
 fx.update(game,camera,root);
 assert.equal(fx.rim.material.color.getHex(),0xffd520);
 game.flight.special=true;
 fx.update(game,camera,root);
 assert.equal(fx.rim.material.color.getHex(),0x219bff);
 game.ball.live=false;
 fx.update(game,camera,root);
 assert.ok(!fx.rim.visible&&!fx.trail.visible);
});

test('rede cede na direção da bola e volta ao repouso com as pontas presas',()=>{
 const net=new CourtNet(new THREE.Scene());
 const game={clock:.08,netImpact:{z:0,y:2.05,time:0,force:1}};
 net.update(game);
 const center=6*81+40;
 assert.ok(net.position.getX(center)>.3);
 assert.equal(net.position.getX(center-40),0);
 game.clock=1.2;
 net.update(game);
 assert.equal(net.position.getX(center),0);
});
