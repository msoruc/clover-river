// Coordinates here drive the scenery, exclusion mask, collision boxes and map.
// Separate seeds prevent a prop change from moving a saved pickup.
const gondolas=[]
function destinationLayout(){
 const [w,,d]=plots[stage],obstacles=[],prizes=[],plinths=[],peaks=[]
 const depots=[[13,38]]
 const place=(name,x,z,a,b)=>plinths.push([x,z,a,b,name])
 const pair=[-1,1]
 if(tour>1)depots.push([-w+15,-d+23])
 if(tour>3)depots.push([w-16,-d+24],[-w+16,d-14])
 if(tour>5)depots.push([w-20,d-16],[-42,-32],[45,-38])
 switch(tour){
 case 1:
  for(let s of pair){
   for(let z of [-24,0,24])place('stand',31*s,z,4,10)
   for(let x of pair)place('light',24*x,36*s,.5,.5)
  }
  place('score',0,-38,7,1)
  break
 case 2:
  for(let x of [-30,30])place('shrine',x,x===30?-25:21,5,5)
  for(let z of [-31,-10,11])for(let x of pair)place('gate',x*7,z,.6,.65)
  for(let x of [-45,-17,17,45])for(let z of [-43,-23,-3,17,37])
   if((x!==-45||z>-15)&&(x!==17||z!==37))obstacles.push([x,z,1.16,'oak'])
  peaks.push([23,12,5,15,'Petal Hill'])
  break
 case 3:
  for(let [x,z,r] of [[-34,-32,9],[39,-45,7],[51,18,8],[-48,31,6],[23,-2,4],[-21,2,5]])
   place('mesa',x,z,r,r)
  peaks.push([-12,-52,9,20,'Ochre Rim'],[28,43,11,21,'Sienna Spur'])
  break
 case 4:
  for(let x of [-63,-24,24,63])for(let z of [-36,6,48])place('turbine',x,z,1.5,1.5)
  for(let z of [-58,-18,28,66])for(let x of [-43,43])place('solar',x,z,10,3)
  break
 case 5:
  for(let s of pair){
   for(let z of [-57,-15,27,69])place('hangar',s*65,z,13,12)
   for(let z of [-44,0,44])place('plane',s*32,z,8,6)
   place('tower',s*32,s*79,4,4)
  }
  break
 case 6:
  for(let [x,z] of [[0,-61],[91,51],[-85,58]])place('keep',x,z,12,9)
  for(let center of [-72,72])for(let j=0;j<9;j++)place('stone',center+22*sin(j*.698),-55+22*cos(j*.698),1.3,1.4)
  peaks.push([-30,72,20,32,'Stag Ridge'],[48,78,16,32,'Cairn Top'],[14,-96,14,25,'Abbey Hill'])
  break
 case 7:
  for(let [x,z] of [[0,-8],[99,72],[-99,72],[0,-98]])place('wheel',x,z,13,5)
  for(let x of [-124,-58,58,124])for(let z of [-85,0,97])place('tent',x,z,9,9)
  for(let z of [-55,45,112])for(let x of [-32,32,-85,85])place('booth',x,z,5,2)
  break
 }
 let prev=seed
 function scatter(list,n,margin){
  seed=619+tour*7951+margin
  for(let tries=0;list.length<n&&tries<3000;tries++){
   let x=(2*rand()-1)*(w-5),z=(2*rand()-1)*(d-5)
   if(abs(x)<(tour===5?18:8)||tour===6&&abs(z)<14||
    depots.some(([a,b])=>hypot(x-a,z-b+4)<13)||
    plinths.some(([a,b,u,v])=>abs(x-a)<u+5&&abs(z-b)<v+5)||
    obstacles.some(([a,b])=>hypot(x-a,z-b)<8)||
    prizes.some(([a,b])=>hypot(x-a,z-b)<12))continue
   list.push(list===prizes?[x,z]:[x,z,1.12+rand()*.45,tour===3?'cactus':tour===6?'fir':rand()<.24?'rock':'oak'])
  }
 }
 scatter(obstacles,[0,0,19,41,21,0,75,59][tour],8)
 scatter(prizes,5+tour*4,12)
 seed=prev
 return {obstacles,orchard:[],prizes,peaks,depots,river:tour===6,plinths}
}
function buildDestination(site){
 const pair=[-1,1],red=0xc53e29,slate=0x223343,gold=0xf6af39
 for(const [x,z,w,d,kind] of layout.plinths){
  const g=site(x,z,w,d),side=Math.sign(x),beam=(...p)=>box(g,...p)
  const tower=(...p)=>cyl(g,...p)
  if(kind==='stand'){
   for(let i=0;i<7;i++){
    beam(0x687477,side*(i-3),i*.36,0,1,.8+i*.72,20)
    for(let t=-10;t<=10;t++)if(t)beam((i+t)%3?0x235ba2:cream,side*(i-3),i*.72+.65,t*.91,.76,.48,.78)
   }
   for(let k of pair){
    beam(slate,side*3.5,4,k*9,.31,9,.32)
    rod(g,slate,[side*3.5,5.9,k*9],[-side*3.2,8.4,k*9],.094)
    beam(cream,-side*3.7,.99,k*9.8,.12,.12,1)
   }
   for(let j=-4;j<=4;j++)beam(slate,0,8.02,j*2,9.3,.19,.095).rotation.z=-side*.1
   beam(slate,-side*4.65,8.7,0,.21,.53,20)
   for(let j=-4;j<=4;j++)beam(cream,-side*4.76,8.67,j*2,.045,.21,1.61)
   beam(0xe3e2dd,0,8.3,0,9.5,.43,20).rotation.z=-side*.1
   beam(red,-side*3.63,.45,0,.18,.9,20)
  }else if(kind==='light'){
   tower(slate,0,8,0,.23,16)
   beam(slate,0,16,0,4,2,.43)
   for(let i=-2;i<=2;i++)for(let k of pair)beam(cream,i*.74,16+k*.44,-Math.sign(z)*.24,.62,.72,.08)
   halo(glows,x,16,z-Math.sign(z),12,.9,0xe6faff)
  }else if(kind==='score'){
   for(let k of pair)beam(slate,5*k,3,0,.47,6,.7)
   beam(slate,0,7,0,14,6,.74)
   for(let k of pair){
    for(let t of pair){beam(gold,3.5*k+t,7,.4,.33,3.9,.1);beam(gold,3.5*k,7+t*1.8,.4,2,.32,.1)}
    beam(cream,0,7+k*.6,.4,.42,.42,.1)
   }
  }else if(kind==='shrine'){
   for(let n=0;n<3;n++){
    let y=n*4.25,r=4.6-n*.78
    beam(cream,0,y+1.9,0,r*1.63,4.1,r*1.63)
    for(let a of pair)for(let b of pair){
     tower(red,a*r*.8,y+2,b*r*.8,.29,4.2)
     beam(wood,a*r*.46,y+2,b*r*.82,1.3,2,.16)
    }
    for(let j=0;j<8;j++){
     let l=r*(1.15-j*.067)
     beam(j===0?red:slate,0,y+3.52+j*.17,0,2*l,.23,2*l)
    }
   }
   peak(g,gold,0,14.2,0,.54,2.7)
  }else if(kind==='gate'){
   tower(red,0,3.6,0,.4,7.2);tower(slate,0,.72,0,.5,1.44)
   beam(red,-side*3.5,5.4,0,8.7,.45,.55)
   beam(slate,-side*3,7.2,0,9.98,.44,1.12).rotation.z=side*.07
   beam(red,-side*3.5,6.83,0,9.27,.48,.77)
   ball(g,gold,0,3,.93,.54,.71,.54);halo(glows,x,3,z+1.35,4,.84)
  }else if(kind==='mesa'){
   for(let j=0;j<12;j++){
    let size=w*(1-j*.037)
    mesh(g,new T.CylinderGeometry(.96,1,1,9),[0xa94f32,0xbc603d,0xda935e,0x963d28][j%4],
     .09*w*sin(j*.5),w*(j*.221+.085),.073*w*cos(j*.5),size,.25*w,size).rotation.y=.12*sin(j)
   }
  }else if(kind==='turbine'){
   mesh(g,new T.CylinderGeometry(.49,1.23,29,18),cream,0,14.5,0,1,1,1)
   beam(cream,0,29,0,2.1,2,4)
   const hub=group(scene,x,29,z+2.45)
   for(let a=0;a<3;a++){
    const b=group(hub);b.rotation.z=a*2*pi/3
    mesh(b,new T.CylinderGeometry(.12,.8,15,8),cream,0,7.55,0,1,1,.33).rotation.z=.04
    box(b,red,-.56,14,0,.36,.81,.2)
   }
   ball(hub,cream,0,0,0,1.1,1.1,1.44)
   bake(hub);rotors.push(hub);g.userData.wheel=hub
  }else if(kind==='solar'){
   for(let i=-4;i<=4;i++){
    tower(slate,i*2.1,1.6,0,.116,3.2)
    let panel=group(g,i*2.1,2.42,0);panel.rotation.x=.46
    box(panel,0xbec7d1,0,0,0,2.1,.12,6)
    for(let k=-2;k<=2;k++)box(panel,0x163557,0,.08,k*1.17,2.02,.08,1.12)
   }
  }else if(kind==='hangar'){
   beam(0xabb8b9,0,4,0,25,8,23)
   for(let k of pair)beam(slate,0,9.42,k*6,26,.45,12.8).rotation.x=k*.24
   for(let i=-10;i<=10;i++)beam(i%3?0x506576:0x344655,-12.55*side,3.6,i,.24,7.2,.91)
   beam(red,-12.6*side,7.6,0,.27,.55,23)
  }else if(kind==='plane'){
   ball(g,cream,0,1.54,0,.96,.96,5.94)
   ball(g,0x344757,0,2.09,-1,.82,.93,1.79)
   beam(red,0,1.55,-.58,15.93,.19,2.42);beam(cream,0,1.65,4.25,5.4,.17,1.17)
   beam(red,0,2.35,4.55,.24,2.65,1.7).rotation.x=.36
   for(let j of pair){
    beam(slate,j*1.26,.64,-1,.15,1.2,.15);ball(g,slate,j*1.26,.37,-1,.17,.39,.39)
    beam(slate,0,1.49+j*.72,-5.95,.17,1.45,.13)
   }
  }else if(kind==='tower'||kind==='keep'){
   let fort=kind==='keep',r=fort?8:3
   beam(fort?0x817864:cream,0,7,0,r*2,14,r*1.6)
   if(!fort){
    beam(slate,0,15,0,8,3,8);beam(red,0,16.6,0,8.42,.42,8.42)
    for(let j=-2;j<=2;j++)for(let k of pair)beam(0x72a2b1,k*4,15,j*1.52,.13,2.25,1.32)
    tower(slate,0,19,0,.11,5)
   }else{
    for(let a of pair)for(let b of pair){
     tower(0x908877,a*8,8,b*5,3.16,16)
     tower(0x564e46,a*8,15.8,b*5,3.45,.59)
     for(let j=0;j<10;j++)beam(0xb0a08b,a*8+3*cos(j*.628),16.6,b*5+3*sin(j*.628),1,1.25,1)
     for(let j=0;j<3;j++)beam(slate,a*8,4+4*j,b*8.15,.44,2,.12)
    }
    beam(wood,0,3,6.42,4,6,.2);tower(wood,0,17,0,.13,8);beam(red,1.87,20,0,3.78,1.97,.1)
   }
  }else if(kind==='stone'){
   beam(0x676559,0,2.77,0,2.51,6,2.26).rotation.z=.076*sin(x)
   beam(0x94917d,0,5.88,0,2.77,.55,2.54)
  }else if(kind==='wheel'){
   for(let k of pair)for(let t of pair)rod(g,slate,[k*7,0,t*4],[0,16,t*1.7],.41)
   const hub=group(scene,x,16,z)
   for(let j of pair)mesh(hub,new T.TorusGeometry(12,.24,6,64),cream,0,0,j,1,1,1)
   for(let i=0;i<16;i++){
    let a=i*pi/8,u=12*sin(a),v=12*cos(a)
    rod(hub,gold,[0,0,0],[u,v,0],.12)
   }
   bake(hub);hub.userData.rate=.135;rotors.push(hub);g.userData.wheel=hub
   for(let i=0;i<16;i++){
    let a=i*pi/8,c=group(hub,12*sin(a),12*cos(a),0)
    box(c,[red,gold,0x35acba,0x8f4f89][i%4],0,-1,0,2.4,1.8,2.7)
    box(c,cream,0,.83,0,2.7,.26,3)
    for(let s of pair)box(c,slate,1.01*s,.25,0,.1,1.33,.17)
    bake(c);gondolas.push(c)
   }
  }else if(kind==='tent'){
   tower(cream,0,2.5,0,8,5)
   for(let i=0;i<24;i++){
    let a=i*pi/12
    mesh(g,new T.ConeGeometry(9,10,3,1,true,a,pi/12),i%2?red:cream,0,10,0,1,1,1)
    if(i%2)beam(red,7.94*sin(a),2.5,7.94*cos(a),1.5,5,.39).rotation.y=a
   }
   tower(gold,0,15,0,.12,5);beam(gold,1.4,17,0,2.85,1.3,.11)
  }else{
   beam(0x26929a,0,1,0,10,2,4)
   for(let k of pair)beam(wood,k*4.5,2.5,0,.22,5,.22)
   for(let i=-5;i<=5;i++)beam(i%2?red:cream,i*.92,5,0,.92,.48,4.35)
   for(let i=-3;i<=3;i++)ball(g,i%2?red:gold,i,2.53,0,.5,.57,.5)
   halo(glows,x,4,z+1,6,.89)
  }
 }
}
