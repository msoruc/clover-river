let house=group(world,-36,0,-150)
box(house,0x72bcc2,0,2.2,0,12,4.4,6)
for(let i=0;i<15;i++)box(house,0x599faa,0,.2+i*.28,3,12,.032,.05)
for(let j of [-1,1]){
 let roof=box(house,0xad4737,0,5.32,j*1.85,13.1,.34,4.5);roof.rotation.x=j*.51
 box(house,cream,0,4.18,j*3.74,13.18,.3,.2)
 for(let i=-6;i<=6;i++)box(house,0xc95840,i,5.49,j*1.85,.075,.08,4.46).rotation.x=j*.51
 let x=3.65*j
 box(house,cream,x,2.3,3.1,2.42,2.23,.19);box(house,0x315274,x,2.3,3.21,2.13,1.98,.08)
 for(let k of [-1,1])box(house,0x235c66,x+k*1.48,2.3,3.16,.48,2.26,.15)
 box(house,cream,x,2.3,3.28,.1,2,.08);box(house,cream,x,2.3,3.28,2.2,.1,.08)
 box(house,wood,x,1.14,3.34,2.6,.41,.62)
 for(let i=0;i<12;i++)ball(house,[0xff7774,0xf9ca30,0xffeee1][i%3],x+rand()*2.2-1.1,1.47+rand()*.17,3.42,.18,.18,.18)
}
box(house,cream,0,1.58,3.14,2.18,3.16,.22);box(house,0xffaa34,0,1.5,3.29,1.85,3,.18)
ball(house,wood,.65,1.4,3.44,.1,.1,.1);box(house,0x9a5038,4.24,5.89,-.6,1,3,1)
