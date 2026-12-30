import test from 'node:test';
import assert from 'node:assert/strict';
import {mobileAction,courtAim,joystickVector,installTouchControls} from '../src/touch-controls.js';
import {Game} from '../src/game.js';
import {BeachGame} from '../src/beach.js';

test('mira móvel prende os dois eixos nas linhas da quadra',()=>{
 assert.deepEqual(courtAim({x:-18,z:12}),{x:-9,z:4.5});
 assert.deepEqual(courtAim({x:12,z:-7}),{x:9,z:-4.5});
 assert.deepEqual(courtAim({x:-6,z:2}),{x:-6,z:2});
});

test('direcional tem zona morta, limite circular e movimento proporcional',()=>{
 assert.deepEqual(joystickVector(4,0,50),{x:0,y:0});
 const middle=joystickVector(25,0,50),edge=joystickVector(100,100,50);
 assert.ok(middle.x>0&&middle.x<1);
 assert.ok(Math.abs(Math.hypot(edge.x,edge.y)-1)<1e-9);
 assert.equal(edge.x,edge.y);
});

function element(){
 const listeners={};
 return {style:{},classList:{add(){},remove(){}},addEventListener(type,fn){(listeners[type]??=[]).push(fn)},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:100,height:100}},emit(type,values={}){for(const fn of listeners[type]||[])fn({pointerId:1,clientX:50,clientY:50,button:0,detail:1,preventDefault(){},...values})}};
}
test('analógico responde a arrastes pequenos e apenas o botão separado pula',()=>{
 const stick=element(),knob=element(),attack=element(),aimKnob=element(),jump=element(),pause=element();
 const moves=[],jumps=[];
 let active=true;
 installTouchControls({stick,knob,attack,aimKnob,jump,pause,
  canPlay:()=>active,move:(x,y)=>moves.push([x,y]),aim:()=>{},beginAim:()=>true,endAim:()=>{},
  cancelAim:()=>{},onJump:()=>jumps.push('jump'),onPause:()=>{}});
 stick.emit('pointerdown');stick.emit('pointerup');
 assert.equal(jumps.length,0);
 stick.emit('pointerdown');
 stick.emit('pointermove',{clientX:57});
 assert.ok(moves.at(-1)[0]>0);
 jump.emit('pointerdown',{pointerId:2});
 jump.emit('click');
 assert.equal(jumps.length,1);
 assert.ok(moves.at(-1)[0]>0);
 stick.emit('pointercancel');
 assert.deepEqual(moves.at(-1),[0,0]);
 jump.emit('click',{detail:0});
 assert.equal(jumps.length,2);
 active=false;
 jump.emit('pointerdown');jump.emit('click',{detail:0});
 assert.equal(jumps.length,2);
});

test('movimento, pulo e mira podem ocorrer antes de soltar para tocar',()=>{
 const stick=element(),knob=element(),attack=element(),aimKnob=element(),jump=element(),pause=element();
 const moves=[],aims=[],actions=[];
 const controls=installTouchControls({stick,knob,attack,aimKnob,jump,pause,
  canPlay:()=>true,move:(x,y)=>moves.push([x,y]),aim:(x,y,dt)=>aims.push([x,y,dt]),beginAim:()=>(actions.push('begin'),true),
  endAim:()=>actions.push('end'),cancelAim:()=>actions.push('cancel'),onJump:()=>actions.push('jump'),onPause:()=>actions.push('pause')});
 stick.emit('pointerdown',{pointerId:1,clientX:50});stick.emit('pointermove',{pointerId:1,clientX:90});
 attack.emit('pointerdown',{pointerId:2,clientX:300,clientY:600});
 attack.emit('pointermove',{pointerId:2,clientX:320,clientY:600});controls.update(.1);
 assert.ok(moves.at(-1)[0]>0);assert.ok(aims.at(-1)[0]>.8);assert.equal(aims.at(-1)[1],0);assert.equal(aims.at(-1)[2],.1);
 jump.emit('pointerdown',{pointerId:3});
 assert.deepEqual(actions,['begin','jump']);
 assert.ok(moves.at(-1)[0]>0);
 attack.emit('pointerup',{pointerId:2,clientX:320,clientY:600});
 assert.deepEqual(actions,['begin','jump','end']);
 stick.emit('pointerup',{pointerId:1});assert.deepEqual(moves.at(-1),[0,0]);
 attack.emit('pointerdown',{pointerId:4});attack.emit('pointercancel',{pointerId:4});
 assert.deepEqual(actions.slice(-2),['begin','cancel']);
 controls.reset();assert.deepEqual(moves.at(-1),[0,0]);
});

test('movimento pelo analógico é 10% mais veloz no mesmo deslocamento e teclado usa a velocidade máxima',()=>{
 function speed({strength=0,keys={}}){
  const g=new Game({role:'Ponteiro',athlete:'leonel',difficulty:'Normal',quick:true},()=>{});
  Object.assign(g.ball,{live:true,targetTeam:1,x:4,y:3});
  Object.assign(g.controlled,{x:-5,z:0});
  g.touchMove={x:strength,y:0};g.keys=keys;
  g.update(1/60);
  return Math.abs(g.controlled.z)*60;
 }
 for(const strength of [.1,.3,1]){
  const original=(3.4+1.8*strength)*strength;
  assert.ok(Math.abs(speed({strength})/original-1.1)<1e-9);
 }
 assert.equal(speed({keys:{d:true}}),5.2);
 assert.equal(speed({keys:{d:true,shift:true}}),5.2);
});

test('no celular, o botão preserva o saque e só libera o ataque no ar a partir do segundo toque',()=>{
 for(const Match of [Game,BeachGame]){
  const g=new Match({role:'Ponteiro',athlete:'leonel',quick:true,difficulty:'Normal'},()=>{});
  g.awaitUserServe=true;
  assert.equal(mobileAction(g),'SACAR');
  g.awaitUserServe=false;
  Object.assign(g.ball,{live:true,targetTeam:0});
  Object.assign(g.rules,{side:1,touches:3});
  assert.equal(mobileAction(g),'ROLAR');
  g.controlled.y=1;
  assert.equal(mobileAction(g),'PASSE');
  Object.assign(g.rules,{side:0,touches:1});
  assert.equal(mobileAction(g),'ATACAR');
  g.rules.touches=2;
  assert.equal(mobileAction(g),'ATACAR');
  g.controlled.y=0;
  assert.equal(mobileAction(g),'ROLAR');
  assert.ok(g.diveForward(true));
  assert.equal(g.controlled.dive.roll,true);
 }
});

test('cargas móveis independentes no saque, salto e ataque de quadra e praia',()=>{
 for(const Type of [Game,BeachGame]){
  const game=new Type({desktopCharge:true,role:'Levantador',athlete:'joao',difficulty:'Normal',quick:true},()=>{});
  const jump=element(),attack=element();
  installTouchControls({jump,attack,stick:element(),knob:element(),aimKnob:element(),pause:element(),
   canPlay:()=>true,move:()=>{},aim:()=>{},onPause:()=>{},
   onJump:()=>game.beginCharge('jump'),endJump:()=>game.releaseCharge('jump'),
   cancelJump:()=>{game.charging.jump=null},
   beginAim:()=>{game.beginCharge('attack');return true},
   endAim:()=>game.releaseCharge('attack'),cancelAim:()=>{game.charging.attack=null}});
  assert.equal(mobileAction(game),'LANÇAR');
  attack.emit('pointerdown');game.clock+=.48;attack.emit('pointerup');
  assert.equal(mobileAction(game),'SACAR');
  jump.emit('pointerdown',{pointerId:2});attack.emit('pointerdown');
  game.clock+=.6;
  assert.equal(game.controlled.vy,0);
  jump.emit('pointerup',{pointerId:2});
  assert.ok(game.controlled.vy>0);
  assert.equal(game.charge('attack'),1);
  attack.emit('pointercancel');
  assert.equal(game.charging.attack,null);
  game.awaitUserServe=game.serveToss=false;
  game.controlled.vy=0;
  game.ball.targetTeam=0;
  Object.assign(game.rules,{side:0,touches:1});
  assert.equal(mobileAction(game),'ATACAR');
  jump.emit('pointerdown');jump.emit('lostpointercapture');
  assert.equal(game.charging.jump,null);
  assert.equal(game.controlled.vy,0);
 }
});
