import {clamp} from '../physics.js';
import {fill,polygon} from './scene.js';

export const roadSize={width:480,height:330};
const gateDistance=1460;
const endDistance=gateDistance+49;
const damageDuration=2;
const skidDuration=.52;
const roadWidth=70;
const busHalfLength=28;
const headlightReach=busHalfLength*5;
const bumpTimes=[7.8,18.2];
const bumpDuration=.62;
const landscape={
 lit:{shoulder:'#60533c',road:'#4b4845',edge:'#918779',stripe:'#d0ab66',bark:'#514135',leaves:'#2d4939',highlight:'#466449'},
 // The unlit palette blends roughly 10% of the landscape's lit colors into #080a0d.
 night:{shoulder:'#111112',road:'#0f1013',edge:'#16171a',stripe:'#1c1a16',bark:'#0f1011',leaves:'#0c1011',highlight:'#0e1313'},
};
const cars=[132,238,354,472,582,691,794,884,1000,1113,1210,1320]
 .map((distance,i)=>({id:i,distance,lane:[-.63,.63,0,.63,-.63,0,.63,-.63,0,.63,0,.63][i]}));
const center=distance=>Math.sin(distance/88)*47+Math.sin(distance/45)*17;

function roadCurve(distance){
 const origin=center(distance);
 const heading=(center(distance+4)-center(distance-4))/8;
 return z=>center(distance+z)-origin-z*heading;
}

export function newDrive(){
 return {distance:0,steer:0,tilt:0,hits:0,recentHit:0,bump:0,time:0,wrecks:new Map(),result:null};
}

export function drive(state,input,dt){
 state.time+=dt;
 state.recentHit=Math.max(0,state.recentHit-dt);
 if(state.result)return;
 const bump=bumpTimes.findIndex(time=>state.time>=time&&state.time<time+bumpDuration);
 const phase=bump<0?0:(state.time-bumpTimes[bump])/bumpDuration;
 state.bump=(bump===1?-1:1)*Math.sin(phase*Math.PI)**2;
 const steer=clamp(state.steer+input*1.9*dt,-.83,.83);
 const tilt=steer===state.steer?0:input*.42;
 state.steer=steer;
 state.tilt+=(tilt-state.tilt)*(1-Math.exp(-10*dt));
 if(Math.abs(state.tilt)<.001)state.tilt=0;
 state.distance+=57*dt;
 const curve=roadCurve(state.distance);
 for(const car of cars){
  const ahead=car.distance-state.distance;
  if(state.wrecks.has(car.id)||ahead>43||ahead<-43)continue;
  const lateral=(car.lane-state.steer)*roadWidth+curve(ahead)-state.tilt*clamp(ahead,-busHalfLength,busHalfLength);
  if(Math.abs(lateral)>29)continue;
  const side=Math.sign(lateral)||(car.id%2===0?1:-1);
  state.wrecks.set(car.id,{car,start:state.time,side});
  state.hits++;
  state.recentHit=damageDuration;
  if(state.hits>=3)break;
 }
 if(state.hits>=3)state.result='crash';
 else if(state.distance>=endDistance)state.result='arrival';
}

export const driveProgress=state=>Math.min(100,Math.floor(100*state.distance/endDistance));

function camera(distance,steer,tilt){
 const cameraX=steer*roadWidth*.73;
 const curve=roadCurve(distance);
 return {
  turn:tilt,
  roadX:z=>curve(z)-cameraX,
  project(x,z,y=0){
   const forward=z+154;
   const down=110-y-z*.13;
   const scale=337/(forward*.92+down*.39);
   return [240+x*scale,177+(down*.92-forward*.39)*scale];
  },
 };
}

function segment(ctx,color,project,roadX,lo,hi,from,to){
 polygon(ctx,color,[
  project(roadX(from)+lo,from),project(roadX(from)+hi,from),
  project(roadX(to)+hi,to),project(roadX(to)+lo,to),
 ]);
}

function drawRoad(ctx,view,distance,lit){
 const {project,roadX}=view;
 const colors=lit?landscape.lit:landscape.night;
 const start=lit?158:298,end=lit?busHalfLength-8:-50;
 for(let z=start;z>end;z-=6){
  const near=z-6;
  segment(ctx,colors.shoulder,project,roadX,-78,78,near,z);
  segment(ctx,colors.road,project,roadX,-roadWidth,roadWidth,near,z);
  for(const edge of [-roadWidth+4,roadWidth-5]){
   segment(ctx,colors.edge,project,roadX,edge,edge+1.25,near,z);
  }
  if(Math.floor((distance+near)/19)%2===0){
   segment(ctx,colors.stripe,project,roadX,-1.1,1.1,near,z);
  }
 }
}

function drawTree(ctx,project,x,z,height,side,colors){
 const p=(dx,y)=>project(x+dx,z,y);
 polygon(ctx,colors.bark,[p(-3,0),p(3,0),p(1,18),p(-2,18)]);
 polygon(ctx,colors.leaves,[p(-14,9),p(-20,20),p(-14,height-8),p(-7,height),
  p(8,height+3),p(16,height-7),p(19,height-20),p(12,8)]);
 polygon(ctx,colors.highlight,[p(-13*side,15),p(-15*side,height-13),p(-4*side,height),
  p(5*side,height+1),p(10*side,height-9),p(4*side,height-20),p(-2*side,16)]);
}

function drawForest(ctx,{project,roadX},distance,lit){
 const colors=lit?landscape.lit:landscape.night;
 const first=Math.floor((distance+(lit?175:250))/21)*21;
 for(let mark=first;mark>=distance+(lit?12:-42);mark-=21){
  const z=mark-distance,variation=Math.abs(mark*17)%19;
  for(const side of [-1,1]){
   const x=roadX(z)+side*(roadWidth+15+variation);
   drawTree(ctx,project,x,z,30+variation,side,colors);
  }
 }
}

function headlight({project,turn},busX,side,inner=false){
 const points=[];
 const reach=headlightReach*(inner?.88:1);
 for(let i=0;i<=24;i++){
  const angle=i/24*Math.PI*2;
  const depth=(1+Math.cos(angle))/2;
  const z=busHalfLength+reach*depth;
  const x=busX+z*turn+side*(12+depth*21);
  const spread=(inner?34:51)*Math.sin(angle)*depth**.72;
  points.push(project(x+spread,z));
 }
 return points;
}

function appendOutline(ctx,points){
 ctx.moveTo(...points[0]);
 for(const p of points.slice(1))ctx.lineTo(...p);
 ctx.closePath();
}

function posts(distance){
 const items=[];
 for(let mark=Math.ceil(distance/95)*95;mark<distance+510;mark+=95){
  items.push({z:mark-distance,side:Math.floor(mark/95)%2===0?-1:1});
 }
 return items;
}

function lampFrame(ctx,{project,roadX},{z,side}){
 const x=roadX(z)+side*(roadWidth+11);
 polygon(ctx,'#827662',[project(x-1.1,z),project(x+1.1,z),project(x+1.1,z,42),project(x-1.1,z,42)]);
 polygon(ctx,'#999074',[project(x,z,41),project(x-side*7,z,41),project(x-side*7,z,44),project(x,z,44)]);
}

function lightPoint(ctx,[x,y],radius,halo,core){
 fill(ctx,halo,x-radius-1,y-radius-1,radius*2+2,radius*2+2);
 fill(ctx,core,x-radius*.6,y-radius*.6,Math.max(1,radius*1.2),Math.max(1,radius*1.2));
}

function lampLight(ctx,{project,roadX},{z,side}){
 const x=roadX(z)+side*(roadWidth+4);
 lightPoint(ctx,project(x,z,42),z<170?2:1,'#30251b',z<200?'#ae8147':'#6f5637');
}

function drawCar(ctx,project,x,z,turn=0){
 const sine=Math.sin(turn),cosine=Math.cos(turn);
 const p=(width,depth,y)=>project(x+width*cosine+depth*sine,z+depth*cosine-width*sine,y);
 polygon(ctx,'#575769',[p(-12,-15,1),p(12,-15,1),p(12,12,5),p(-12,12,5)]);
 polygon(ctx,'#747181',[p(-12,-15,1),p(12,-15,1),p(11,-14,8),p(-11,-14,8)]);
 polygon(ctx,'#746d77',[p(-8,-7,8),p(8,-7,8),p(7,7,15),p(-7,7,15)]);
 polygon(ctx,'#323f4b',[p(-8,-7,8),p(8,-7,8),p(7,-1,14),p(-7,-1,14)]);
}

function carLights(ctx,{project,roadX},car,z){
 for(const side of [-1,1]){
  const x=roadX(z)+car.lane*roadWidth+side*8.3;
  lightPoint(ctx,project(x,z-15,4),z<170?2:1,'#34312a',z<170?'#eed9ae':'#958a6e');
 }
}

function drawWrecks(ctx,view,state){
 for(const {car,start,side} of state.wrecks.values()){
  const age=state.time-start;
  if(age>skidDuration+1)continue;
  const skid=clamp(age/skidDuration,0,1);
  const slide=1-(1-skid)**2;
  const z=car.distance-state.distance+skid*30;
  const x=view.roadX(z)+car.lane*roadWidth*(1-slide)+side*111*slide;
  if(z<-75)continue;
  const [cx,cy]=view.project(x,z,10);
  if(skid<1){
   drawCar(ctx,view.project,x,z,side*skid*2.9);
   for(let i=0;i<6;i++){
    const spread=i*3+skid*18;
    fill(ctx,i%2?'#ec8e46':'#ffdc8b',cx-side*spread,cy+6+(i%3)*3,3,2);
   }
  }else{
   const burst=age-skidDuration;
   const radius=9+burst*52;
   ctx.save();
   ctx.globalAlpha=clamp(1-burst,0,1);
   polygon(ctx,'#e25831',[[cx-radius,cy+6],[cx-radius*.57,cy-radius*.62],[cx,cy-radius],
    [cx+radius*.52,cy-radius*.64],[cx+radius,cy+2],[cx+radius*.61,cy+radius*.53],[cx-radius*.54,cy+radius*.43]]);
   polygon(ctx,'#ffad4e',[[cx-radius*.55,cy],[cx-radius*.22,cy-radius*.62],[cx+radius*.27,cy-radius*.5],
    [cx+radius*.63,cy+4],[cx,cy+radius*.36]]);
   fill(ctx,'#fff0b4',cx-radius*.19,cy-radius*.29,radius*.38,radius*.37);
   for(let i=0;i<12;i++){
    const angle=i*Math.PI/6;
    const spread=(radius+4)*(1+i%3*.17);
    fill(ctx,i%3===0?'#fff5c7':'#f47540',cx+Math.cos(angle)*spread,cy+Math.sin(angle)*spread*.74,3,3);
   }
   ctx.restore();
  }
 }
}

function drawGate(ctx,view,z){
 if(z>205||z<-52)return;
 const x=view.roadX(z);
 const p=(offset,y)=>view.project(x+offset,z,y);
 ctx.save();
 ctx.globalAlpha=clamp((205-z)/47,0,1);
 for(const side of [-1,1]){
  const left=side*85-8,right=side*85+8;
  polygon(ctx,'#574e44',[p(left,0),p(right,0),p(right,52),p(left,52)]);
  polygon(ctx,'#b28e61',[p(left+2,0),p(left+6,0),p(left+6,52),p(left+2,52)]);
  polygon(ctx,'#302a29',[p(left-2,0),p(right+2,0),p(right+2,7),p(left-2,7)]);
  lightPoint(ctx,p(side*85,44),2,'#73502c','#ffcf79');
 }
 const arch=(width,height)=>Array.from({length:21},(_,i)=>{
  const angle=i*Math.PI/20;
  return p(Math.cos(angle)*width,49+Math.sin(angle)*height);
 });
 polygon(ctx,'#c4a172',[...arch(94,46),...arch(76,30).reverse()]);
 polygon(ctx,'#76583f',[...arch(91,42),...arch(79,33).reverse()]);
 polygon(ctx,'#302329',[p(-56,85),p(56,85),p(56,66),p(-56,66)]);
 polygon(ctx,'#f4c77b',[p(-56,85),p(56,85),p(56,83.7),p(-56,83.7)]);
 polygon(ctx,'#f4c77b',[p(-56,67.3),p(56,67.3),p(56,66),p(-56,66)]);
 const [labelX,labelY]=p(0,75);
 const letters=Math.max(10,Math.round(Math.abs(p(0,85)[1]-p(0,66)[1])*.7));
 ctx.font=`900 ${letters}px monospace`;
 ctx.textAlign='center';
 ctx.textBaseline='middle';
 ctx.fillStyle='#ffe5b1';
 ctx.fillText('VASSOURAS',labelX,labelY,Math.abs(p(54,75)[0]-p(-54,75)[0]));
 ctx.restore();
}

function drawBus(ctx,view,busX,recentHit,bump){
 const {project,turn}=view;
 const pivot=bump<0?17:-17;
 const roll=bump*.36;
 const sine=Math.sin(roll),cosine=Math.cos(roll);
 const p=(x,z,y)=>{
  const width=x-pivot;
  return project(busX+pivot+width*cosine-y*sine+z*turn,z,width*sine+y*cosine);
 };
 const rear=(x,y)=>p(x,-busHalfLength,y);
 const front=(x,y)=>p(x,busHalfLength,y);
 const hit=recentHit>0;
 const bright=Math.floor((damageDuration-recentHit)*4)%2===1;
 const trim=hit?(bright?'#ffffff':'#fa4c3f'):'#bc8254';
 const body=hit?(bright?'#f8eded':'#e53534'):'#825032';
 const rearColor=hit?(bright?'#e2dce2':'#b81a28'):'#5f3128';
 const ground=(x,z)=>project(busX+x+z*turn,z);
 polygon(ctx,'#0d1419',[ground(-21,-busHalfLength),ground(21,-busHalfLength),
  ground(20,busHalfLength),ground(-20,busHalfLength)]);
 for(const x of [-17,17]){
  polygon(ctx,'#20232a',[rear(x-4,0),rear(x+4,0),rear(x+4,8),rear(x-4,8)]);
 }
 const side=turn>=0?1:-1;
 polygon(ctx,'#352b2c',[rear(side*19,5),front(side*19,5),front(side*19,35),rear(side*19,35)]);
 polygon(ctx,'#683b2d',[rear(side*19,19),front(side*19,19),front(side*19,23),rear(side*19,23)]);
 polygon(ctx,body,[rear(-19,35),rear(19,35),front(19,35),front(-19,35)]);
 polygon(ctx,trim,[rear(-16,35.7),rear(16,35.7),front(16,35.7),front(-16,35.7)]);
 polygon(ctx,'#6a5244',[p(-9,-7,36),p(9,-7,36),p(9,6,36),p(-9,6,36)]);
 polygon(ctx,'#987256',[p(-7,-5,36.2),p(7,-5,36.2),p(7,4,36.2),p(-7,4,36.2)]);
 polygon(ctx,rearColor,[rear(-19,5),rear(19,5),rear(19,35),rear(-19,35)]);
 polygon(ctx,'#1b232a',[rear(-15,18),rear(15,18),rear(15,30),rear(-15,30)]);
 polygon(ctx,'#384048',[rear(-14,27),rear(13,27),rear(13,29),rear(-14,29)]);
 polygon(ctx,'#ad6a3c',[rear(-18,12),rear(18,12),rear(18,16),rear(-18,16)]);
 polygon(ctx,'#322e32',[rear(-19,4),rear(19,4),rear(19,7),rear(-19,7)]);
 for(const x of [-15,15])lightPoint(ctx,rear(x,10),2,'#66382e','#f07449');
 const [plateX,plateY]=rear(0,8);
 fill(ctx,'#b59c74',plateX-4,plateY,8,2);
}

export function drawDrive(ctx,state){
 const {distance,steer,tilt,bump,recentHit}=state;
 const view=camera(distance,steer,tilt);
 const busX=steer*roadWidth*.27;
 const litPosts=posts(distance);
 const traffic=cars.map(car=>({car,z:car.distance-distance}))
  .filter(({z,car})=>z>-20&&z<490&&!state.wrecks.has(car.id));
 const beams=[headlight(view,busX,-1),headlight(view,busX,1)];
 fill(ctx,'#080a0d',0,0,roadSize.width,roadSize.height);
 drawRoad(ctx,view,distance,false);
 drawForest(ctx,view,distance,false);
 ctx.save();
 ctx.beginPath();
 for(const beam of beams)appendOutline(ctx,beam);
 ctx.clip();
 fill(ctx,'#2b352b',0,0,roadSize.width,roadSize.height);
 drawRoad(ctx,view,distance,true);
 for(const side of [-1,1]){
  polygon(ctx,'#e7bf7720',headlight(view,busX,side,true));
 }
 drawForest(ctx,view,distance,true);
 litPosts.forEach(item=>lampFrame(ctx,view,item));
 for(let i=traffic.length-1;i>=0;i--){
  const {car,z}=traffic[i];
  drawCar(ctx,view.project,view.roadX(z)+roadWidth*car.lane,z);
 }
 ctx.restore();
 for(const item of litPosts)lampLight(ctx,view,item);
 for(const {car,z} of traffic)carLights(ctx,view,car,z);
 drawWrecks(ctx,view,state);
 const gateZ=gateDistance-distance;
 if(gateZ>=-busHalfLength)drawGate(ctx,view,gateZ);
 drawBus(ctx,view,busX,recentHit,state.result?0:bump);
 if(gateZ<-busHalfLength)drawGate(ctx,view,gateZ);
}
