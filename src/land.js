const marketLights=[],marketBuildings=[]
const glows=group(scene),lampMat=new T.MeshStandardMaterial({color:0xffd373,emissive:0xffb042}),lampGroup=group(scene)
function lamp(x,z){
 cyl(world,wood,x,1,z,.1,2.12);cyl(world,dark,x,2,z,.25,.14)
 cyl(lampGroup,cream,x,2.32,z,.19,.55);peak(world,dark,x,2.74,z,.36,.4);halo(glows,x,2.31,z,3.3,.9)
}
for(let j of [-1,1]){
 fence((W+.62)*j,0,H*2+1,-j*pi/2);fence(0,(H+.53)*j,W*2+1,j>0?pi:0)
}
function barn(x,z,a,f){
 let h=group(world,x,0,z);h.rotation.y=a
 box(h,f,0,2.8,0,9,5.6,7)
 for(let j of [-1,1]){
  box(h,0x354b63,j*2.4,6.85,0,5.95,.31,8.35).rotation.z=-j*.555
  box(h,cream,j*2.4,6.85,4.2,5.99,.23,.2).rotation.z=-j*.555
  box(h,cream,j*4.45,2.8,3.53,.19,5.58,.21)
  box(h,cream,j*1.98,2.12,3.56,.23,4.26,.28)
  box(h,0x644438,j*.935,2,3.56,1.87,4,.2)
  for(let k of [-1,1])box(h,cream,j*.935,2,3.7,.12,4.26,.12).rotation.z=k*.43
 }
 for(let n=-9;n<=9;n++){let t=max(.02,(9-abs(n))*.293);box(h,f,n*.48,5.6+t*.5,0,.49,t,7)}
 box(h,cream,0,4.17,3.7,4.2,.24,.35);box(h,cream,0,6,3.57,1.66,1.56,.2)
 box(h,0x38516d,0,6,3.7,1.42,1.3,.12)
}
barn(26,149.2,pi,0xca5141);barn(-173,21,pi/2,0xc16549)
for(let j of [-1,1]){
 box(world,0xb99863,0,-.18,j*6,336,.37,.3)
 for(let k=-167;k<168;k++){
  if(bridges.some(b=>abs(k-b)<8.1))continue
  if(rand()<.58)ball(world,0x98a590,k,.04,j*5.86,.43+rand()*.36,.13+rand()*.25,.41)
  for(let l=0;l<4;l++)peak(world,rand()>.5?0x719c2e:0x87b335,k+rand()*.6,.18,j*(5.6+rand()*.36),.097,.48+rand()*.5).rotation.z=rand()*.46
 }
}
for(let x of bridges){
 for(let i=0;i<32;i++){
  let z=(i-15.5)*.397
  box(world,[0x9c7750,0xa37d58,0xb28b61,0x997658,0xab8861][Math.floor(rand()*5)],x,-.044,z,14.7,.148,.385)
  for(let j of [-1,1])box(world,0x454039,x+6.8*j,.031,z,.079,.009,.079)
 }
 for(let j of [-1,1]){
  box(world,wood,x+j*7.21,.77,0,.16,.16,12.74)
  box(world,wood,x+j*7.21,.42,0,.125,.1,12.74)
  for(let i=-3;i<=3;i++)box(world,wood,x+j*7.21,.45,i*2.13,.26,1.19,.26)
  for(let k of [-1,1])lamp(x+j*7.21,k*6.2)
 }
}
for(let x of [-39.65,-32.35]){
 halo(glows,x,2.26,-145.85,5,.58)
 box(glows,0xffbb51,x,2.3,-146.78,2.09,1.92,.037).material=lampMat
}
makeDepots();makeOutskirts();landmarks();bake(lampGroup).material=lampMat
// Keep contiguous objects in local draw groups so whole stretches of river bank can be culled.
{
 let cells=new Map()
 for(let o of [...world.children]){
  let k=Math.floor(o.position.x/40)+':'+Math.floor(o.position.z/40)
  if(!cells.has(k))cells.set(k,group(world))
  cells.get(k).add(o)
 }
 let shared=null
 for(let cell of cells.values()){
  let cluster=bake(cell)
  if(shared){cluster.material.dispose();cluster.material=shared}else shared=cluster.material
  world.add(cluster);world.remove(cell)
 }
}
const balloon=group(scene)
function makeOutskirts(){
 seed=763
 for(let s of [-1,1])for(let j of [-1,1]){
 for(let i=0;i<14;i++){
 let x,z
 for(let attempt=0;attempt<90;attempt++){
 x=s*(7+rand()*99);z=j*(12+rand()*78)
 if((abs(x)>59||abs(z)>51)&&!depots.some(([u,v])=>hypot(x-u,z-v)<15)&&!prizes.some(([u,v])=>hypot(x-u,z-v)<5)&&!obstacles.some(([u,v])=>hypot(x-u,z-v)<8))break
 }
 obstacles.push([x,z,1.27+rand()*.49])
 }
 }
 // The outer four districts have denser wooded gullies and open summits.
 for(let [i,o] of obstacles.entries())o.push(i%9===3?'rock':o[1]<0||i%3===2?'fir':'oak')
 for(let i=0;i<156;i++)for(let n=0;n<150;n++){
  let x=rand()*322-161,z=rand()*274-137,r=1.18+rand()*.59
  if(abs(x)<114&&abs(z)<98||abs(z)<12||abs(x)<6||depots.some(([a,b])=>hypot(x-a,z-b+4)<15)||prizes.some(([a,b])=>hypot(x-a,z-b)<6)||obstacles.some(([a,b])=>hypot(x-a,z-b)<8))continue
  obstacles.push([x,z,r,i%5===1?'rock':z<0||i%4===2?'fir':'oak']);break
 }
 for(let j of [-1,1])for(let k=0;k<28;k++){
  tree(scene,k*12-162,j*154,1.1+rand()*.64,true);tree(scene,j*178,k*10-137,1.45,true)
 }
}
function ridges(){
 // Bands of irregular crags and high, broken snow lines.
 const pts=[],colors=[],lng=432
 for(let ring=0;ring<2;ring++){
 let lines=[]
 for(let h=0;h<=10;h++){
 let line=[]
 for(let k=0;k<lng;k++){
 let a=2*pi*k/lng,t=h*.1,r=1.08+.28*t+.06*ring+.046*sin(a*19+t*3)+.038*cos(a*7+t*2)
 let s=sin(a),c=cos(a),x=200*s*r,z=176*c*r
 let crown=39+sin(a*7+ring)*5+7*cos(13*a)+4*sin(a*27)+3.8*cos(a*41)+rand()*5+ring*10
 let y=Math.pow(t,1.35)*(crown+2.1*sin(a*41+8*t))-3
 let col=new T.Color(y>41+sin(a*22)*4?0xdce7ea:ring?0x6a7b87:0x4a625a)
 col.multiplyScalar(.72+.26*rand()+.12*cos(a*40))
 line.push([x,y,z,col])
 }
 lines.push(line)
 }
 for(let j=0;j<10;j++)for(let k=0;k<lng;k++){
 let u=(k+1)%lng,A=lines[j],B=lines[j+1]
 for(let p of [A[k],B[k],A[u],B[k],B[u],A[u]]){pts.push(...p.slice(0,3));colors.push(p[3].r,p[3].g,p[3].b)}
 }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
 let uv=[]
 for(let i=0;i<pts.length;i+=3)uv.push((pts[i]+pts[i+2])*.11,pts[i+1]*.12)
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const rockMat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,map:tex('stone',true)})
 rockMat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`diffuseColor.rgb*=.75+texture2D(map,vMapUv).rgb*1.38;`)}
 const mountains=new T.Mesh(geo,rockMat)
 scene.add(mountains)
}
ridges()

function makeDepots(){
 for(let [x,z] of depots){
  let g=group(scene,x,0,z-7.6)
  box(g,0x365747,0,2.05,0,9.75,4.1,5.21)
  for(let j of [-1,1]){
   for(let v=-6;v<=6;v++)box(g,0x3e6556,j*4.89,2.03,v*.408,.076,4.05,.055)
   for(let x of [-4.82,4.82])box(g,0x988971,x,2.04,j*2.616,.181,4.12,.107)
   box(g,0x243634,j*4.924,2.43,0,.064,1.39,2.739)
   for(let q=-1;q<=1;q++)box(g,0x809aa3,j*4.969,2.43,q*.87,.055,1.21,.789)
   for(let q=-1;q<=1;q++)box(g,0x436358,q*2.68,2,-2.638,.157,4,.128)
   box(g,0x293b39,j*2,2.389,-2.682,2.525,1.364,.066)
   for(let q=-1;q<=1;q++)box(g,0x869c98,j*2+q*.77,2.389,-2.731,.683,1.23,.061)
  }
  for(let i=-12;i<=12;i++)box(g,0x557966,i*.39,2.04,2.63,.05,4.07,.08)
  box(g,0x222d32,0,2,2.75,6.9,4,.14)
  for(let k=0;k<12;k++)box(g,0x537677,0,.22+k*.29,2.85,6.52,.262,.12)
  for(let j of [-1,1]){
   box(g,0xb16437,j*4.51,2.1,3,.32,4.3,.31)
   box(g,cream,j*4.51,1.04,3.02,.36,1.03,.35)
   lamp(x+j*4.54,z-4.16)
   box(g,0x83422c,0,4.75,j*1.87,10.82,.29,4.15).rotation.x=j*.31
   for(let i=-5;i<=5;i++)box(g,0xb26247,i,4.91,j*1.87,.08,.08,4.16).rotation.x=j*.31
  }
  box(g,0xffc745,0,4.22,3.84,9.56,1.29,.21)
  let c=document.createElement('canvas');c.width=1024;c.height=128
  let q=c.getContext('2d');q.fillStyle='#182f29';q.fillRect(0,0,1024,128);q.font='900 84px Helvetica';q.fillStyle='#ffe07e';q.textAlign='center';q.fillText('$   GRASS MARKET',512,94)
  let texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace
  let sign=new T.Mesh(new T.PlaneGeometry(9.32,1.12),new T.MeshBasicMaterial({map:texture}));sign.position.set(x,4.22,z-3.63);scene.add(sign)
  let shed=bake(g);marketBuildings.push([g,sign])
  let flood=new T.SpotLight(0xffda93,0,15,.89,.8,1.7)
  flood.position.set(x,5.22,z-3.16);flood.target.position.set(x,0,z-1);marketLights.push(flood)
  const padGlow=halo(glows,x,3.53,z-3.41,3.6,.8,0xffd080)
  box(lampGroup,cream,x,3.52,z-3.4,2.8,.1,.2)
  let slab=box(world,0x837967,x,-.038,z,10,.13,7.06)
  for(let j of [-1,1]){
   box(world,0xffc42e,x+j*4.84,.047,z,.23,.04,7)
   box(world,0xffcf33,x,.047,z+j*3.38,9.74,.04,.23)
   for(let k=-4;k<=4;k++)box(world,0xffce32,x+j*4.24,.047,z+k*.73,.99,.042,.32).rotation.y=-j*.57
  }
  let ring=mesh(world,new T.TorusGeometry(2.22,.08,6,50),0xffd354,x,.091,z,1,1,1);ring.rotation.x=pi/2
  for(let side of [-1,1])box(world,0xffcc32,x+side*.51,.058,z+.08,.24,.052,1.54).rotation.y=side*.73
 }
}
