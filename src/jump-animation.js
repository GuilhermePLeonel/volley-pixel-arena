export const jumpLandingProgress=.16;

// Reuse the foot plant, overhead reach and arm recovery poses from the athlete atlas.
const keyframes=[
 {at:0,     row:6,column:2,width:1.05,height:.93,tilt:0},
 {at:.055,  row:6,column:3,width:1.00,height:1.01,tilt:-.035},
 {at:.125,  row:6,column:4,width:.97,height:1.05,tilt:-.065},
 {at:.20,   row:4,column:3,width:.98,height:1.04,tilt:-.04},
 {at:.275,  row:4,column:5,width:1.00,height:1.01,tilt:-.015},
 {at:.35,   row:6,column:5,width:1.00,height:1.03,tilt:0},
 {at:.42,   row:6,column:6,width:.98,height:1.06,tilt:.025},
 {at:.49,   row:8,column:6,width:1.01,height:1.05,tilt:.07},
 {at:.57,   row:6,column:8,width:1.03,height:1.01,tilt:.04},
 {at:.65,   row:4,column:8,width:1.02,height:.99,tilt:-.015},
 {at:.73,   row:4,column:9,width:1.00,height:.98,tilt:-.05},
 {at:.81,   row:6,column:9,width:1.02,height:.99,tilt:-.03},
 {at:.92,   row:6,column:3,width:1.03,height:.96,tilt:.015},
 {at:1,     row:0,column:7,width:1.06,height:.89,tilt:.035},
 {at:1.065, row:0,column:9,width:1.03,height:.94,tilt:.02},
 {at:1.12,  row:6,column:3,width:1.00,height:1.01,tilt:0},
 {at:1+jumpLandingProgress,row:6,column:4,width:1,height:1,tilt:0},
];

export function jumpSpritePose(progress){
 let index=0;
 while(index<keyframes.length-1&&progress>=keyframes[index+1].at)index++;
 const current=keyframes[index],next=keyframes[index+1];
 if(!next)return current;
 const t=Math.max(0,(progress-current.at)/(next.at-current.at));
 const mix=t*t*(3-2*t);
 return {row:current.row,column:current.column,
  width:current.width+(next.width-current.width)*mix,
  height:current.height+(next.height-current.height)*mix,
  tilt:current.tilt+(next.tilt-current.tilt)*mix};
}
