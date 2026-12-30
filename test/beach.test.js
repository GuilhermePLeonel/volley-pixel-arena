import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {BeachGame} from '../src/beach.js';
import {TrainingGame} from '../src/training.js';

const opts={quick:true,difficulty:'Normal',role:'Ponteiro',athlete:'leonel'};
const create=(overrides={})=>new BeachGame({...opts,...overrides},()=>{});
function tick(g,n){for(let i=0;i<n;i++)g.update(1/60)}
function pass(g,team,receiver){
 const setter=g.players[team*6+receiver],mate=g.players[team*6+1-receiver];
 g.awaitUserServe=false;
 g.hitLock=0;
 Object.assign(g.rules,{last:mate.id,side:team,touches:1});
 Object.assign(g.ball,{live:true,x:setter.x,z:setter.z,y:2,vy:-2,vx:0,vz:0,targetTeam:team});
 g.trackFlight('pass',mate,{x:setter.x,z:setter.z,y:1.6});
 return {setter,mate};
}

test('areia tem dois por lado, área de 20 × 10 e alternância de saque, inclusive com líbero',()=>{
 const g=create({role:'Líbero',athlete:'gabe'});
 assert.equal(g.controlled.athleteId,'gabe');
 assert.ok(g.aimValid({x:10,z:-5}));
 assert.ok(!g.aimValid({x:10.1,z:0}));
 assert.ok(!g.aimValid({x:1,z:5.1}));
 for(let i=0;i<6;i++){
  g.rules.rotation[0]=i;g.serve();
  assert.deepEqual(g.players.filter(p=>!p.inactive).map(p=>p.id),[0,1,6,7]);
  assert.equal(g.servingPlayer().id,i%2);
  assert.ok(g.servingPlayer().x<-10);
 }
 g.controlled.x=-1.15;
 g.jump(g.controlled);
 assert.ok(g.controlled.attackJump);
});

test('cada dupla levanta para a última posição do parceiro e congela o alvo no contato',()=>{
 for(const team of [0,1])for(const receiver of [0,1]){
  const g=create();
  const {setter,mate}=pass(g,team,receiver);
  Object.assign(mate,{x:team?5.6:-5.6,z:1.2});
  assert.equal(g.contact(mate,{x:2,z:0},.5),false);
  if(setter===g.controlled)assert.ok(g.autoContact());
  else g.updateBots(0);
  assert.equal(g.flight.kind,'set');
  assert.equal(g.setTarget.playerId,mate.id);
  assert.equal(g.setTarget.x,mate.x/2);
  assert.equal(g.setTarget.z,mate.z);
  const snapshot={...g.flight.target};
  const vx=g.ball.vx,vz=g.ball.vz;
  mate.x=team?1.1:-1.1;mate.z=-2;
  tick(g,8);
  assert.deepEqual(g.flight.target,snapshot);
  assert.equal(g.ball.vx,vx);
  assert.equal(g.ball.vz,vz);
 }
});

test('ataque de segunda sobrepõe levantamento e erro no ar permite salvar o passe após pousar',()=>{
 const g=create();
 pass(g,0,0);
 Object.assign(g.controlled,{y:1.9,vy:1,attackJump:true});
 g.ball.y=3.8;
 g.aim={x:7,z:0};
 assert.ok(g.userTouch());
 assert.equal(g.flight.kind,'attack');
 assert.equal(g.rules.touches,2);
 const h=create();
 pass(h,0,0);
 Object.assign(h.controlled,{y:1,vy:2,attackJump:true});
 h.ball.z+=1.6;
 assert.equal(h.userTouch(),false);
 assert.equal(h.controlled.actionPose,'swing');
 assert.equal(h.rules.touches,1);
 h.ball.z=h.controlled.z;
 assert.equal(h.autoContact(),false);
 Object.assign(h.controlled,{y:0,vy:0,attackJump:false});
 assert.ok(h.autoContact());
 assert.equal(h.flight.kind,'set');
});

test('golpe sem contato é visual em quadra, treino e praia',()=>{
 for(const g of [new Game(opts,()=>{}),new TrainingGame(opts,()=>{}),create()]){
  Object.assign(g.controlled,{y:1,vy:1});
  g.awaitUserServe=false;
  Object.assign(g.ball,{live:true,z:14});
  const before={...g.ball};
  assert.equal(g.userTouch(),false);
  assert.equal(g.controlled.actionPose,'swing');
  assert.deepEqual(g.ball,before);
 }
});

test('treinos de areia repetem sem pontos ou troca de lado',()=>{
 for(const beachDrill of ['set','receive','second']){
  const g=create({beachDrill});
  tick(g,80);
  const first=g.flight;
  assert.ok(g.ball.live);
  tick(g,410);
  assert.notEqual(g.flight,first);
  assert.deepEqual(g.rules.points,[0,0]);
  assert.equal(g.rules.server,0);
 }
});

test('dupla escolhida permanece no rodízio e não repete o atleta',()=>{
 const g=create({partner:'pele'});
 for(const rotation of [0,1]){
  g.rules.rotation[0]=rotation;g.serve();
  assert.equal(g.players[1].athleteId,'pele');
 }
 assert.notEqual(create({partner:'leonel'}).players[1].athleteId,'leonel');
});

test('na areia o sacador anda com a bola atrás da linha até lançar ou sacar',()=>{
 const g=create();
 g.keys={s:true};tick(g,60);
 assert.equal(g.controlled.x,-15);
 assert.equal(g.planServeShot({x:10,z:0},.5,{limitAim:true}).destination.x,10);
 g.keys={d:true,w:true};tick(g,120);
 assert.ok(g.controlled.x<-10&&g.controlled.z>4.5&&g.controlled.z<5);
 assert.equal(g.ball.x,g.controlled.x);
 assert.equal(g.ball.z,g.controlled.z);
 assert.ok(g.userTouch());
 assert.ok(g.serveFlight);
});

test('na areia o primeiro pulo lança e o segundo permite o saque viagem',()=>{
 const g=create();
 g.special();
 assert.ok(g.serveToss);
 tick(g,48);
 assert.equal(g.controlled.y,0);
 g.keys.w=true;tick(g,8);g.special();tick(g,17);
 g.keys.w=false;tick(g,15);
 assert.ok(g.userTouch());
 assert.ok(g.serveFlight);
});

test('prazo do saque inclui lançamento e respeita pausa e treino',()=>{
 const g=create();
 g.paused=true;tick(g,60);g.paused=false;
 tick(g,599);assert.equal(g.rules.points[1],0);
 tick(g,1);assert.equal(g.rules.points[1],1);
 assert.equal(g.serveSeconds,null);
 const toss=create();tick(toss,570);toss.special();tick(toss,30);
 assert.equal(toss.rules.points[1],1);
 const bot=create();bot.rules.server=1;bot.serve();
 assert.equal(bot.serveSeconds,8);
 bot.timer=12;tick(bot,480);
 assert.ok(bot.serveFlight);
 assert.equal(bot.serveSeconds,null);
 assert.equal(create({beachDrill:'set'}).serveSeconds,null);
});

test('mira do ataque aparece no contato, inclusive durante a pausa',()=>{
 const g=create();
 const {setter}=pass(g,1,0);
 assert.ok(g.contact(setter,g.aim,.45,true,null,2));
 assert.equal(g.rivalAim,null);
 tick(g,20);
 assert.equal(g.rivalAim,null);
 for(let i=0;i<70&&g.flight.kind==='set';i++)tick(g,1);
 assert.equal(g.flight.team,1);
 assert.equal(g.flight.kind,'attack');
 assert.equal(g.rivalAim,g.flight.target);
 tick(g,3);
 if(g.ballHold)tick(g,Math.ceil(g.ballHold.remaining*60)+1);
 assert.deepEqual(g.rivalAim,g.flight.target);
 g.point(0,'fim');assert.equal(g.rivalAim,null);
});

test('defensor lê com atraso e sorteia o erro apenas uma vez por jogada',t=>{
 const g=create();
 const {setter}=pass(g,0,1);
 assert.ok(g.contact(setter,g.aim,.45,true,null,2));
 const random=t.mock.method(Math,'random',()=>.29);
 g.aim={x:8,z:3};
 assert.equal(g.readCursor(g.controlled,3).target,undefined);
 g.clock+=.2;
 assert.ok(g.readCursor(g.controlled,3).target.z<0);
 g.clock+=.2;
 g.readCursor(g.controlled,3);
 assert.equal(random.mock.callCount(),1);
 g.trackFlight('set',setter,g.aim);
 random.mock.mockImplementation(()=>.30);
 g.readCursor(g.controlled,3);
 g.clock+=.2;
 assert.equal(g.readCursor(g.controlled,3).target.z,3);
});

test('a mira do saque só aparece depois que a bola sai da mão',()=>{
 const g=create();
 g.rules.server=1;
 g.serve();
 assert.equal(g.rivalAim,null);
 const {x,z}=g.plannedAim;
 const start=g.controlled.z;
 g.keys.d=true;tick(g,10);
 assert.ok(g.controlled.z>start);
 g.keys.d=false;
 g.doServe();
 assert.equal(g.rivalAim,null);
 tick(g,1);
 assert.equal(g.rivalAim.x,x);
 assert.equal(g.rivalAim.z,z);
 assert.equal(g.rivalAim,g.flight.target);
 g.trackFlight('pass',g.controlled,{x:-3,z:0});
 assert.equal(g.rivalAim,null);
});

test('bloqueio dirigido só ativa no salto e muda o alcance para o lado escolhido',()=>{
 for(const side of [-1,1]){
  const g=create(),p=g.controlled;
  g.awaitUserServe=false;
  Object.assign(g.ball,{live:true,x:2,y:3.4,z:0,vx:-10,targetTeam:0});
  g.trackFlight('attack',g.players[6],{x:-7,z:0});
  Object.assign(p,{x:-1.04,z:0});
  assert.equal(g.beginBlock(),false);
  g.special();
  assert.ok(g.beginBlock());
  g.keys[side<0?'a':'d']=true;
  for(let i=0;i<12;i++){g.updateJump(p,1/60);g.moveControlled(1/60)}
  assert.equal(p.z,0);
  assert.ok(p.blockShift*side>.5);
  assert.equal(g.tryBlock(1,3,-side),false);
  assert.ok(g.tryBlock(1,3,side));
  assert.ok(g.flight.target.z*side>0);
  g.releaseBlock();
  assert.equal(p.blockShift,null);
 }
});

test('as duas duplas dividem rede e fundo, e a dupla acompanha a escolha do usuário',()=>{
 for(const team of [0,1]){
  const g=create();
  const {setter}=pass(g,team,1);
  assert.ok(g.contact(setter,g.aim,.45,true,null,2));
  g.updateBots(1/60);
  const {blocker,defender}=g.coverage;
  assert.equal(blocker.team,1-team);
  assert.notEqual(blocker,defender);
  if(team===1){
   assert.equal(defender,g.controlled);
   g.controlled.x=-1.1;
   g.updateBots(1/60);
   assert.equal(g.coverage.blocker,g.controlled);
   assert.equal(g.coverage.defender,g.players[1]);
  }else{
   tick(g,65);
   assert.ok(blocker.x<1.13);
   assert.ok(defender.x>4);
   assert.equal(blocker.actionPose,'block');
  }
 }
});

test('bloqueador não persegue nem recebe o corte durante a descida',()=>{
 const g=create(),p=g.players[1];
 g.awaitUserServe=false;
 Object.assign(p,{x:-1.04,z:0,y:.35,vy:-6,attackJump:true,actionPose:'block'});
 Object.assign(g.ball,{live:true,targetTeam:0,x:p.x,z:0,y:1.55,vy:-2,vx:-5});
 g.trackFlight('attack',g.players[6],{x:-6,z:0});
 g.hitLock=0;
 g.updateBots(1/60);
 assert.equal(p.x,-1.04);
 assert.equal(g.flight.kind,'attack');
 assert.equal(g.contact(p,g.aim,.45,true,null,2),false);
 Object.assign(p,{y:0,vy:0,attackJump:false});
 g.updateBots(1/60);
 assert.equal(g.flight.kind,'pass');
});

test('no salto da praia só há rebote com bloqueio ativo ou golpe',()=>{
 const g=create(),p=g.controlled;
 g.awaitUserServe=false;
 Object.assign(p,{x:-1.04,z:0,y:1,vy:2,attackJump:true});
 Object.assign(g.ball,{live:true,targetTeam:0,x:2,z:0,y:3,vy:-2,vx:-5});
 g.trackFlight('attack',g.players[6],{x:-6,z:0});
 g.hitLock=0;
 assert.equal(g.tryBlock(1,3,0),false);
 g.swing();
 assert.ok(g.tryBlock(1,3,0));
});

test('parceiro abre espaço para o usuário receber, prepara o levantamento e cobre se ele sair',()=>{
 const g=create(),user=g.controlled,mate=g.players[1];
 g.awaitUserServe=false;
 g.hitLock=0;
 Object.assign(user,{x:-6,z:.5});
 Object.assign(mate,{x:-6,z:0});
 Object.assign(g.ball,{live:true,targetTeam:0,x:-6,z:0,y:1.8,vy:-2,vx:0,vz:0});
 g.trackFlight('serve',g.players[6],{x:-6,z:0});
 g.updateBots(1/60);
 assert.equal(g.flight.kind,'serve');
 assert.ok(mate.x>-6&&mate.z<0);
 user.z=3;
 g.updateBots(1/60);
 assert.equal(g.flight.kind,'pass');
 assert.equal(g.flight.playerId,mate.id);
});

function chargedRally(){
 const g=create({desktopCharge:true});
 g.awaitUserServe=false;
 g.serveSeconds=null;
 g.hitLock=0;
 Object.assign(g.controlled,{x:-1.5,z:0});
 Object.assign(g.ball,{live:true,targetTeam:0,x:-1.5,z:0,y:4.1});
 Object.assign(g.rules,{side:0,touches:2,last:1});
 g.aim={x:7,z:0};
 return g;
}

test('Praia desktop limita a altura pela carga e preserva a carga simultânea de ataque',()=>{
 for(const [hold,height] of [[0,.82],[.225,2.285],[.45,3.75],[1,3.75]]){
  const g=chargedRally(),p=g.controlled;
  g.beginCharge('jump');
  g.beginCharge('attack');
  g.clock+=hold;
  g.releaseCharge('jump');
  assert.notEqual(g.charging.attack,null);
  for(let i=0;i<120&&p.vy>0;i++)g.updateJump(p,1/60);
  assert.ok(Math.abs(p.y-height)<.04,p.y);
  g.cancelCharges();
  assert.equal(g.charging.attack,null);
 }
});

test('Praia desktop distingue normal, amarelo e azul pela carga sem corrida',()=>{
 for(const hold of [.239,.24,.479,.48,1]){
  const g=chargedRally();
  Object.assign(g.controlled,{y:2,vy:4,attackJump:true,runningTakeoff:false});
  g.beginCharge('attack');
  g.clock+=hold;
  assert.ok(g.releaseCharge('attack'));
  assert.equal(g.flight.comet,hold>=.24);
  assert.equal(g.flight.special,hold>=.48);
 }
});

test('A mira carregada respeita a altura e a distância no contato',()=>{
 function land(x,y){
  const g=chargedRally();
  Object.assign(g.controlled,{x,y:y-2});
  Object.assign(g.ball,{x,y});
  g.aim.x=-.1;
  g.beginCharge('attack');
  g.clock+=.6;
  const predicted=g.displayAim().x;
  assert.ok(g.releaseCharge('attack'));
  assert.equal(g.flight.target.x,predicted);
  return predicted;
 }
 assert.ok(land(-3,4)>land(-3,5));
 assert.ok(land(-3,4)>land(-1,4));
});

test('Saque desktop permite carregar salto e golpe juntos após lançar para frente',()=>{
 const g=create({desktopCharge:true});
 g.aim={x:8,z:g.controlled.z};
 g.beginCharge('attack');
 tick(g,36);
 assert.equal(g.ball.live,false);
 g.releaseCharge('attack');
 assert.ok(g.serveToss);
 assert.ok(g.ball.vy>8.9);
 g.beginCharge('attack');
 g.beginCharge('jump');
 tick(g,27);
 g.releaseCharge('jump');
 g.keys.w=true;
 tick(g,31);
 g.keys.w=false;
 tick(g,4);
 assert.ok(g.releaseCharge('attack'));
 assert.ok(g.serveFlight&&g.flight.special);
});

test('Lançamento curto permite saque em pé e segue a orientação do sacador',()=>{
 const g=create({desktopCharge:true});
 g.aim={x:7,z:3};
 g.beginCharge('attack');
 g.releaseCharge('attack');
 assert.ok(g.ball.vz>0&&g.ball.vx<1);
 g.beginCharge('attack');
 tick(g,65);
 assert.ok(g.releaseCharge('attack'));
 assert.ok(g.serveFlight);
 assert.equal(g.controlled.y,0);
});

test('Passe da praia com carga ganha mais tempo no ar',()=>{
 const duration=desktopCharge=>{
  const g=create({desktopCharge});
  return g.planShot(g.controlled,{x:-3,z:1},.25,1,0,{x:-4,y:1.7,z:0}).duration;
 };
 assert.ok(duration(true)>duration(false));
});
