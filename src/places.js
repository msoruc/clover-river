// A stage has a visible destination. Buildings and hay bales share the vehicle collision map.
const sites=[]
function landmarks(){
 const site=(x,z,w,d)=>{
  buildings.push([x,z,w,d])
  const g=group(scene,x,altitude(x,z),z)
  sites.push([g,w,d]);return g
 }
 for(let [i,[x,z,a]] of cottages.entries()){
  const h=site(x,z,3.33,2.66);h.rotation.y=a
  const wall=[0xf0cda2,0xb97658,0xe3e1bf,0x719698][i],roof=[0x953e30,0x374350,0x4d595e,0x884636][i]
  box(h,wall,0,1.23,0,6.3,4.32,5.04)
  box(h,0x5c554c,0,.32,0,6.44,.48,5.17)
  for(let j of [-1,1]){
   box(h,roof,j*1.77,4.22,0,4.13,.24,5.88).rotation.z=-j*.54
   for(let f of [-1,1])box(h,cream,j*1.77,4.17,f*2.92,4.18,.19,.16).rotation.z=-j*.54
   for(let t=0;t<11;t++)box(h,roof,j*1.77,4.35,t*.54-2.7,4.13,.048,.055).rotation.z=-j*.54
   for(let k of [-1,1]){
    box(h,cream,j*1.91,1.96,k*2.55,1.57,1.75,.12)
    box(h,0x30454c,j*1.91,1.96,k*2.63,1.36,1.54,.065)
    box(h,cream,j*1.91,1.96,k*2.69,.072,1.54,.05)
    box(h,cream,j*1.91,1.96,k*2.69,1.38,.082,.05)
    box(h,0x644531,j*1.91,1.04,k*2.72,1.71,.23,.32)
    for(let r=0;r<8;r++)ball(h,r%3?0x577d2a:0xd44737,j*1.91+(r-3.5)*.18,1.24,k*2.75,.16,.17,.16)
   }
  }
  for(let j=0;j<13;j++)box(h,wall,0,3.44+j*.144,0,6.3-j*.481,.16,5.05)
  box(h,0x7f4631,-1.98,4.59,-1,.72,2.61,.74);box(h,cream,-1.98,5.92,-1,.91,.18,.92)
  box(h,cream,0,1.32,2.58,1.55,2.68,.18)
  box(h,0x274644,0,1.22,2.69,1.29,2.43,.14);ball(h,0xfbb754,.45,1.17,2.81,.07,.07,.07)
 }
 const trees=[-36,-27,27,36]
 for(let x of trees)for(let z of [17,29,41,53]){
  if(obstacles.some(o=>hypot(o[0]-x,o[1]-z)<5))continue
  obstacles.push([x,z,1.04,'oak'])
  // Slatted crates at the base of the fruit trees.
  const o=group(world,x+.38,altitude(x+.38,z+.33),z+.33)
  buildings.push([x+.38,z+.33,.411,.29])
  for(let j of [-1,1])for(let k=0;k<3;k++){
   box(o,0xb67c40,j*.39,.075+k*.12,0,.052,.103,.56)
   box(o,0xce9958,0,.075+k*.12,j*.264,.78,.103,.045)
  }
  for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++)ball(o,(j+k)%3?0xbc2e1b:0xdc5623,j*.15,.36+.04*cos(j*8+k),k*.14,.082,.092,.082)
 }
 const mill=site(-32,-25,3.4,3.4)
 cyl(mill,0xf0debb,0,4,0,3.28,9.65);peak(mill,0x8e3e2a,0,10,0,4.08,3.64)
 box(mill,0x302f27,0,1.7,3.18,1.85,3.66,.3)
 const wheel=group(scene,-32,altitude(-32,-25)+7.71,-21.44)
 for(let j=0;j<4;j++){
  let wing=group(wheel);wing.rotation.z=j*pi*.5
  box(wing,wood,0,3.2,0,.21,6.73,.24)
  box(wing,0xf6edd2,.64,4.2,0,1.17,4.86,.115)
  for(let i=0;i<7;i++)box(wing,wood,.61,2+i*.72,.094,1.29,.055,.05)
 }
 cyl(wheel,0x874125,0,0,.13,.55,.87).rotation.x=pi/2;bake(wheel);rotors.push(wheel);mill.userData.wheel=wheel
 for(let [x,z] of [[-67,21],[65,-28],[-40,-64],[49,73],[12,-62]]){
  let g=site(x,z,2.28,1.21)
  for(let i=-1;i<=1;i++){
   let y=i?.96:2.52
   cyl(g,0xe2b753,i*1.06,y,0,1.02,2.27).rotation.x=pi/2
   for(let j of [-1,1])cyl(g,0x987138,i*1.06,y,j*.73,1.047,.069).rotation.x=pi/2
  }
 }
 for(let [x,z] of [[97,63],[-92,-61]]){
  const t=site(x,z,2.32,2.32)
  for(let j of [-2,2])for(let k of [-2,2])box(t,wood,j,4,k,.33,10,.33)
  box(t,0x794432,0,9,0,5.84,1.5,5.84);box(t,0x405456,0,10.4,0,5.34,1.42,5.34)
  peak(t,0x283943,0,12.1,0,4.75,2.27)
 }
 for(let [x,z] of [[-130,-104],[125,105],[121,-108],[-122,105]]){
  const g=site(x,z,.19,.19);cyl(g,0xabb3b6,0,2.76,0,.094,6.24)
  for(let j=0;j<6;j++)box(g,0xee5834,.23+j*.4,5.13+j*.111,.16*sin(j),.44,1.51-j*.255,.056)
 }
 for(let [x,z] of [[151,71],[-155,-44],[-53,132]]){
  const g=site(x,z,2.8,2.8)
  for(let i=0;i<6;i++)cyl(g,i%2?0xeaddc5:0xc14332,0,1.29+i*2.61,0,2.79-i*.27,2.63)
  cyl(g,0x323940,0,15.77,0,2.22,.42);cyl(g,0xffc951,0,17,0,1.31,2.4)
  peak(g,0x3b4e52,0,18.71,0,2.05,1.84)
  halo(glows,x,altitude(x,z)+17,z,9,.75)
 }
 for(const [g] of sites)bake(g)
}
