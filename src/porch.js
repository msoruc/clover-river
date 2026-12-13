// Porch, flower border, windmill and garden lanterns
for(let j of [-1,1]){
 box(house,cream,j*1.45,1.65,4,.14,3.3,.14)
 box(house,wood,j*1.45,3.32,4,.24,.18,.22)
 for(let i=0;i<4;i++)box(house,cream,j*3.6,2.95-i*.45,3.27,2.16,.025,.07)
}
box(house,0x397d78,0,3.58,3.6,3.66,.18,1.97).rotation.x=.2
box(house,cream,0,3.39,4.58,3.72,.15,.14)
for(let i=0;i<12;i++)box(house,0x58a8a1,-1.65+i*.3,3.68,3.58,.04,.06,1.94).rotation.x=.2
for(let i=0;i<4;i++)box(house,wood,0,.08+i*.12,4.54-i*.25,3.65,.18,.38)
const mill=group(world,13,0,-149)
mesh(mill,new T.CylinderGeometry(1.45,2.43,8,20),cream,0,4,0,1,1,1);peak(mill,0xde5940,0,9.1,0,2.15,2.6)
for(let i=0;i<4;i++)box(mill,0x2e4754,0,2+i*1.35,2.24-i*.16,.68,.87,.12)
let fan=group(scene,13,7.1,-146.4)
for(let j=0;j<4;j++){
 let arm=group(fan);arm.rotation.z=j*pi*.5
 box(arm,wood,0,2.53,0,.15,5.06,.17)
 box(arm,0xffefb6,.56,3.21,0,.98,3.64,.084)
 for(let i=0;i<6;i++)box(arm,0xcc7741,.56,1.5+i*.69,.06,1.08,.085,.12)
}
ball(fan,0xe2643c,0,0,.13,.51,.51,.38);bake(fan)
