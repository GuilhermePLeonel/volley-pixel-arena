import {BALL_RADIUS} from '../src/physics.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {jumpSpritePose} from '../src/jump-animation.js';

const makeGame=(role='Ponteiro',notify=()=>{})=>
 new Game({role,difficulty:'Normal',quick:true,training:false},notify);
const frame=1/60;

test('o giro começa no contato, inverte nos toques seguintes e para sozinho',()=>{
 const g=makeGame(), b=g.ball;
 g.update(frame);
 assert.equal(b.angle,0);
 g.doServe();
 const serveSpin=b.spin;
 assert.notEqual(serveSpin,0);

 const receiver=g.players[8], setter=g.players[6];
 for(const player of [receiver,setter]){
  const previous=b.spin;
  Object.assign(b,{x:player.x,y:1.7,z:player.z});
  g.hitLock=0;
  assert.ok(g.contact(player,{x:2.2,z:0},.45));
  assert.equal(Math.sign(b.spin),-Math.sign(previous));
 }
 Object.assign(b,{vx:0,vy:0,vz:0,gravity:0});
 g.hitLock=10;
 for(let i=0;i<120;i++)g.update(frame);
 assert.equal(Math.abs(b.spin),0);
 assert.notEqual(b.angle,0);
 const angle=b.angle;
 g.update(frame);
 assert.equal(b.angle,angle);
});

test('o ponto final é marcado uma vez e a bola termina três quiques decrescentes',()=>{
 const events=[], g=makeGame('Ponteiro',event=>events.push(event));
 g.rules.points[1]=6;
 Object.assign(g.ball,{x:-5,y:.27,z:0,vx:-4,vy:-10,vz:1,gravity:9.8,live:true,targetTeam:0,spin:2});
 g.hitLock=10;
 g.update(frame);
 assert.equal(g.rules.over,true);
 assert.deepEqual(g.rules.sets,[0,1]);
 assert.equal(g.ball.live,false);
 assert.equal(g.ball.y,BALL_RADIUS);
 assert.equal(g.ball.impact.ground,true);
 assert.equal(g.ball.impact.y,1);
 const firstImpact=g.ball.impact.time;

 const peaks=[];
 let peak=BALL_RADIUS;
 for(let i=0;i<120;i++){
  g.update(frame);
  if(g.ball.y>BALL_RADIUS)peak=Math.max(peak,g.ball.y);
  else if(peak>BALL_RADIUS){peaks.push(peak);peak=BALL_RADIUS;}
 }
 assert.equal(peaks.length,3);
 assert.ok(g.ball.impact.time>firstImpact);
 assert.ok(peaks[0]>peaks[1]&&peaks[1]>peaks[2]);
 assert.equal(g.ball.y,BALL_RADIUS);
 assert.equal(g.ball.spin,0);
 assert.equal(events.filter(event=>event==='point').length,1);
 const position=[g.ball.x,g.ball.z];
 g.update(frame);
 assert.deepEqual([g.ball.x,g.ball.z],position);
});

test('cada equipe emite um único evento ao marcar um ponto',()=>{
 const events=[],g=makeGame('Ponteiro',(event,data)=>events.push([event,data?.team]));
 for(const team of [0,1]){
  g.ball.live=true;
  g.point(team,'Bola no chão');
  g.resumePlay();
 }
 assert.deepEqual(g.rules.points,[1,1]);
 assert.deepEqual(events,[['point',0],['point',1]]);
});

test('a formação volta a encarar a rede e o saque usa sua pose própria',()=>{
 const g=makeGame('Levantador');
 for(const player of g.players){player.spriteBack=player.team===1;player.spriteMirror=true;}
 g.serve();
 for(const player of g.players){
  assert.equal(player.spriteBack,player.team===0);
  assert.equal(player.spriteMirror,false);
 }
 assert.equal(g.controlled.action,'serve-ready');
 g.jump(g.controlled);
 g.update(frame);
 assert.equal(g.controlled.actionPose,'serve-ready');
 assert.ok(g.userServe({x:6,z:0},.7));
 assert.equal(g.controlled.actionPose,'serve');
});

test('o mesmo toque dá largada no chão, cortada média no ar e impacto máximo no topo',()=>{
 const resultingSpeed={};
 for(const phase of ['ground','ascending','peak','descending']){
  const events=[],g=makeGame('Ponteiro',event=>events.push(event)),p=g.controlled;
  Object.assign(p,{x:-1.6,z:0});
  if(phase!=='ground'){
   g.special();
   for(let i=0;i<9;i++)g.update(frame);
   if(phase==='peak'||phase==='descending'){
    while(p.vy>0)g.update(frame);
    if(phase==='descending')while(g.inPowerWindow())g.update(frame);
   }
  }
  Object.assign(g.ball,{x:p.x,y:2.9,z:p.z,live:true});
  Object.assign(g.rules,{side:0,touches:2,last:5});
  g.aim={x:7,z:0};
  g.hitLock=0;
  assert.ok(g.userTouch());
  assert.equal(g.lastHit,phase==='ground'?'Largada':'Ataque');
  assert.equal(g.ball.comet,phase==='peak');
  assert.equal(events.includes('impact'),phase==='peak');
  resultingSpeed[phase]=g.ball.vx;
 }
 assert.ok(resultingSpeed.ground<resultingSpeed.ascending);
 assert.equal(resultingSpeed.ascending,resultingSpeed.descending);
 assert.ok(resultingSpeed.peak>resultingSpeed.ascending);
});

test('janela de potência inclui subida e descida sem interromper o salto',()=>{
 const g=makeGame(),p=g.controlled;
 Object.assign(p,{x:-2,z:0});
 Object.assign(g.ball,{live:true,x:5,y:5,gravity:0,targetTeam:1});
 g.hitLock=5;
 g.special();
 g.touchMove={x:0,y:.35};
 const powered=[];
 let highest=0,previousHeight=0,maxStill=0,still=0;
 for(let i=0;i<90;i++){
  g.update(frame);
  if(p.y>0&&p.y===previousHeight)maxStill=Math.max(maxStill,++still);
  else still=0;
  previousHeight=p.y;
  highest=Math.max(highest,p.y);
  if(g.inPowerWindow()){
   powered.push({time:g.clock,velocity:p.vy,x:p.x});
   assert.equal(g.touchStyle().power,1);
  }
 }
 assert.ok(powered.some(sample=>sample.velocity>0));
 assert.ok(powered.some(sample=>sample.velocity<0));
 assert.ok(Math.abs(powered.at(-1).time-powered[0].time-.46)<frame*2);
 assert.notEqual(powered[0].x,powered.at(-1).x);
 assert.ok(Math.abs(highest-1.38*8.6**2/(2*16))<.001);
 assert.equal(maxStill,0);
 assert.equal(p.y,0);
 assert.equal(g.inPowerWindow(),false);
});

test('salto sem tocar na bola percorre várias poses no ápice e termina com a aterrissagem',()=>{
 const g=makeGame(),p=g.controlled;
 g.special();
 assert.equal(p.jumpProgress,0);
 assert.equal(p.actionTime,0);
 const peak=new Set(),landing=new Set();
 const total=new Set();
 for(let i=0;i<90&&p.jumpProgress!=null;i++){
  const {row,column}=jumpSpritePose(p.jumpProgress);
  const cell=row+':'+column;
  total.add(cell);
  if(g.inPowerWindow())peak.add(cell);
  if(p.jumpProgress>=1)landing.add(cell);
  g.update(frame);
 }
 assert.ok(total.size>=12);
 assert.ok(peak.size>=5);
 assert.ok(landing.size>=3);
 assert.equal(p.jumpProgress,null);
 assert.equal(p.y,0);
});

test('sacar no ápice acelera a bola, mantém altura de rede e ativa o rastro',()=>{
 function serve(atPeak){
  const impacts=[];
  const g=new Game({role:'Levantador',difficulty:'Normal',quick:true,training:false},(type,data)=>{
   if(type==='impact')impacts.push(data);
  });
  g.aim={x:7,z:1};
  g.jump(g.controlled);
  for(let i=0;i<12;i++)g.update(frame);
  if(atPeak)while(g.controlled.vy>0)g.update(frame);
  g.touchAiming=true;
  const preview=g.previewShot();
  assert.ok(g.userTouch());
  assert.ok(Math.abs(g.ball.vx-(preview.destination.x-preview.origin.x)/preview.duration)<1e-9);
  const t=-g.ball.x/g.ball.vx;
  assert.ok(g.ball.y+g.ball.vy*t-.5*g.ball.gravity*t*t>=2.83-1e-9);
  assert.equal(g.ball.comet,atPeak);
  assert.equal(impacts.length,atPeak?1:0);
  assert.equal(g.message,atPeak?'Saque viagem potente':'Saque viagem');
  return g.ball.vx;
 }
 assert.ok(serve(true)>serve(false)*1.25);
});

test('dois acionamentos de salto lançam a bola e permitem um saque especial em partida',()=>{
 const impacts=[];
 const g=makeGame('Levantador',(event,data)=>{if(event==='impact')impacts.push(data)});
 const p=g.controlled;
 const step=n=>{for(let i=0;i<n;i++)g.update(frame)};
 g.special();
 assert.equal(g.serveToss,true);
 step(43);
 assert.equal(p.y,0);
 assert.equal(g.userTouch(),false,'bater longe da bola não inicia o rally');
 g.keys.w=true;
 step(13);
 g.special();
 step(17);
 g.keys.w=false;
 step(15);
 assert.ok(p.takeoffX<-9&&p.x>-9,'salta fora e avança dentro da quadra');
 assert.ok(g.userTouch());
 assert.equal(g.rules.last,p.id);
 assert.equal(g.serveToss,false);
 assert.equal(g.serveFlight,true);
 assert.equal(g.flight.special,true);
 assert.equal(p.hitHold.flight.kind,'serve');
 const x=g.ball.x;
 step(1);
 assert.equal(g.ball.x,x);
 assert.ok(p.hitHold);
 step(30);
 assert.notEqual(g.ball.x,x);
 step(80);
 assert.equal(impacts[0].special,true);
});

test('bot lança a bola antes de sacar parado ou no salto',t=>{
 const random=t.mock.method(Math,'random',()=>.8);
 for(const jump of [false,true]){
  const g=makeGame('Ponteiro',()=>{});
  g.rules.server=1;g.serve();
  const server=g.servingPlayer();
  random.mock.mockImplementation(()=>jump ? .2 : .8);
  for(let i=0;i<76;i++)g.update(frame);
  assert.equal(server.actionPose,'windup');
  assert.ok(g.ball.y>1.8&&!g.ball.live);
  assert.equal(server.y>0,jump);
  for(let i=0;i<15;i++)g.update(frame);
  assert.equal(g.flight.kind,'serve');
  assert.equal(g.flight.origin.y>2,jump);
  assert.equal(g.botServe,null);
 }
});
