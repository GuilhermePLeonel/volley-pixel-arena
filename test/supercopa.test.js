import test from 'node:test';
import assert from 'node:assert/strict';
import {matchOutcome,nextStop,newTournament,readTournament,writeTournament} from '../src/supercopa/course.js';
import {drive,driveProgress,newDrive} from '../src/supercopa/bus.js';
import {meter,newDuel,turnCup,updateDuel} from '../src/supercopa/party.js';
import {walkTown} from '../src/supercopa/town.js';

test('Supercopa preserva a ordem dos ginásios e libera a festa entre as partidas',()=>{
 const fresh=newTournament();
 assert.equal(matchOutcome(fresh,true),fresh);
 let state={...fresh,phase:'map'};
 assert.equal(nextStop(state).id,'ciep');
 assert.equal(matchOutcome(state,false),state);
 state=matchOutcome(state,true);
 assert.equal(nextStop(state).id,'thiago-costa');
 state=matchOutcome(state,true);
 assert.equal(nextStop(state).id,'festa');
 assert.equal(matchOutcome(state,true),state);
 state=matchOutcome({...state,partyPlayed:true},true);
 assert.equal(nextStop(state).id,'arena-sombrao');
 state=matchOutcome(state,true);
 assert.equal(state.phase,'champion');
 assert.equal(state.round,4);

 const entries=new Map();
 const storage={getItem:key=>entries.get(key),setItem:(key,value)=>entries.set(key,value)};
 writeTournament(storage,state);
 assert.deepEqual(readTournament(storage),state);
 assert.equal(entries.has('volley-rino-progress-v1'),false);
});

test('ônibus parado bate, mas o jogador consegue completar a serra desviando',()=>{
 const stalled=newDrive();
 for(let i=0;i<1900;i++)drive(stalled,0,1/60);
 assert.equal(stalled.result,'crash');
 assert.equal(stalled.hits,3);
 const bus=newDrive();
 const switches=[170,525,735,835,1050];
 const rolls=[];
 for(let i=0;i<1900;i++){
  const chosen=switches.filter(distance=>bus.distance>=distance).length%2===0?.63:-.63;
  const previousRoll=bus.bump;
  drive(bus,bus.steer<chosen-.03?1:bus.steer>chosen+.03?-1:0,1/60);
  if(previousRoll===0&&bus.bump!==0)rolls.push(Math.sign(bus.bump));
 }
 assert.equal(bus.result,'arrival');
 assert.equal(driveProgress(bus),100);
 assert.deepEqual(rolls,[1,-1]);
});

test('ônibus mantém sua faixa e volta a ficar reto quando o volante é solto',()=>{
 const bus=newDrive();
 for(let i=0;i<12;i++)drive(bus,1,1/60);
 assert.ok(bus.steer>.3&&bus.tilt>0);
 for(let i=0;i<6;i++)drive(bus,-1,1/60);
 assert.ok(bus.steer<.3&&bus.tilt<0);
 const lane=bus.steer;
 while(bus.time<8.15)drive(bus,0,1/60);
 assert.equal(bus.steer,lane);
 assert.equal(bus.tilt,0);
 assert.ok(bus.bump>.8);
});

test('a batida retira o carro do trânsito e sinaliza o dano mesmo no último impacto',()=>{
 const bus=newDrive();
 bus.distance=88;
 bus.steer=-.63;
 bus.hits=2;
 for(let i=0;i<4&&bus.hits===2;i++)drive(bus,0,1/60);
 assert.equal(bus.result,'crash');
 assert.equal(bus.hits,3);
 assert.equal(bus.wrecks.size,1);
 assert.equal(bus.recentHit,2);
 const wreck=bus.wrecks.values().next().value;
 assert.ok(bus.distance<wreck.car.distance,'o impacto ocorre à frente do ônibus');
 assert.equal(wreck.start,bus.time);
 const distance=bus.distance;
 for(let i=0;i<119;i++)drive(bus,1,1/60);
 assert.ok(bus.recentHit>0);
 drive(bus,1,1/30);
 assert.equal(bus.recentHit,0);
 assert.equal(bus.distance,distance);
 assert.equal(bus.steer,-.63);
 assert.equal(bus.wrecks.size,1);
});

test('a viagem segue até o ônibus atravessar o arco de Vassouras',()=>{
 const bus=newDrive();
 bus.distance=1460;
 drive(bus,0,1/60);
 assert.equal(bus.result,null);
 assert.ok(driveProgress(bus)<100);
 for(let i=0;i<70;i++)drive(bus,0,1/60);
 assert.equal(bus.result,'arrival');
 assert.equal(driveProgress(bus),100);
 assert.ok(bus.distance>=1460+28,'a traseira também passa pelo arco');
});

test('vira-copo acelera após acertos, dá novas tentativas e encerra no terceiro copo',()=>{
 const duel=newDuel();
 assert.equal(turnCup(duel),false);
 updateDuel(duel,.4);
 const rates=[];
 for(let cup=0;cup<3;cup++){
  duel.phase=0;
  updateDuel(duel,.1);
  rates.push(duel.phase);
  const {green}=meter(duel);
  duel.phase=green;
  assert.equal(turnCup(duel),true);
  updateDuel(duel,.4);
 }
 assert.ok(rates[0]<rates[1]&&rates[1]<rates[2]);
 assert.equal(duel.finished,'player');
 assert.equal(turnCup(duel),null);
 const idle=newDuel();
 for(let i=0;i<300;i++)updateDuel(idle,.1);
 assert.equal(idle.finished,'rival');
 assert.equal(idle.rival,3);
});

test('mapa aceita diagonais e impede atravessar o bloco do CIEP',()=>{
 const position={x:124,y:131};
 const moved=walkTown(position,{x:Math.SQRT1_2,y:Math.SQRT1_2},.05);
 assert.ok(moved.x>position.x&&moved.y>position.y);
 let approaching=position;
 for(let i=0;i<20;i++)approaching=walkTown(approaching,{x:0,y:-1},.05);
 assert.ok(approaching.y>=123&&approaching.y<position.y);
});
