// Snow moves in integer parcels. One parcel is an uncut 1/3 m square at 8 cm depth.
// The plain field uses the lane bitmap. Only cells with heaped snow require extra storage.
const bankMass=new Uint32Array(sw*sh),bankCells=new Set(),bankTiles=new Map(),changedTiles=new Set()
const parcelVolume=.08/9,bankSize=24,bankCols=sw/bankSize
let pushedSnow=0,bankedSnow=0,spilling=0,plowLift=0,bladeTurn=0
// Sample the same broad drifts used by the terrain shader. Thin frost can still be cut.
function localCover(id){
 const d=snowDepth
 if(d<=0||d>=1)return d
 const x=(id%sw+.5)/3-W,z=(Math.floor(id/sw)+.5)/3-H
 const a=.40*sin(x*.42+sin(z*.32))+.32*cos(z*.58-x*.24)+.19*sin(x*1.1+z*.8)
 return clamp(d+2.1*d*(1-d)*a,0,1)
}
const buried=id=>!snowMap[id]&&(bankMass[id]>0||localCover(id)>.18)
// Distribute partial depth across 8 cm parcels, deterministically for each field cell.
const freshParcel=id=>((id*16807)%65521)/65521<localCover(id)?1:0
const volumeLabel=n=>(n*parcelVolume).toFixed(1)+' m³'
const carryLimit=()=>Math.round(plowSpan(unit)*9*32)
const snowIndex=(x,z)=>clamp(Math.floor((x+W)*3),0,sw-1)+sw*clamp(Math.floor((z+H)*3),0,sh-1)
const bankHeight=(x,z)=>min(2.65,(bankMass[snowIndex(x,z)]||0)*.072)
function packBanks(){
 let ordered=Array.from(bankCells).sort((a,b)=>a-b),bytes=[],prior=0
 function write(value){
  while(value>=128){bytes.push((value&127)|128);value>>>=7}
  bytes.push(value)
 }
 for(let id of ordered){write(id-prior);write(bankMass[id]);prior=id}
 let blob=[]
 for(let i=0;i<bytes.length;i+=8192)blob.push(String.fromCharCode(...bytes.slice(i,i+8192)))
 return btoa(blob.join(''))
}
function bankChanged(i,j){
 const tx=Math.floor(i/bankSize),tz=Math.floor(j/bankSize)
 changedTiles.add(tx+tz*bankCols)
 const l=i%bankSize,m=j%bankSize
 if(l<=2||l>=bankSize-2||m<=2||m>=bankSize-2)
 for(let v of [-2,2])for(let u of [-2,2]){
  if(i+u>=0&&i+u<sw&&j+v>=0&&j+v<sh)changedTiles.add(Math.floor((i+u)/bankSize)+Math.floor((j+v)/bankSize)*bankCols)
 }
}
function resetBanks(prev){
 bankPen.clearRect(0,0,sw,sh)
 bankMass.fill(0);bankCells.clear();changedTiles.clear();bankedSnow=spilling=bladeTurn=plowLift=0
 for(let m of bankTiles.values()){scene.remove(m);m.geometry.dispose()}
 bankTiles.clear()
 pushedSnow=plowing?max(0,Math.floor(prev?.load||0)):0
 if(!prev?.heaps)return
 let data=atob(prev.heaps),k=0,id=0
 function read(){
  let v=0,s=0,b=0
  do{b=data.charCodeAt(k++);v+=(b&127)*2**s;s+=7}while(b&128&&s<35)
  return v
 }
 while(k<data.length){
  id+=read();let n=read()
  if(id>=bankMass.length||!n)break
  bankCells.add(id);bankMass[id]=n;bankedSnow+=n;snowMap[id]=0
  let i=id%sw,j=Math.floor(id/sw)
  bankPen.fillRect(i,j,1,1);bankChanged(i,j)
 }
}
function stain(i,j){
 snowPixel(j*sw+i)
 sx0=min(sx0,i);sx1=max(sx1,i);sz0=min(sz0,j);sz1=max(sz1,j)
}
function stackCell(id,n){
 const i=id%sw,j=Math.floor(id/sw)
 if(!bankMass[id]){
  // Keep the underlying fresh layer if snow is deposited on an unplowed patch.
  if(snowMap[id]){
   if(snowing){snowArea--;snowPen.fillStyle='rgba(221,237,251,.81)';snowPen.fillRect(i,j,1,1)}snowBits[id>>3]&=~(1<<(id&7));snowMap[id]=0
  }else n+=freshParcel(id)
  bankCells.add(id)
 }
 bankedSnow+=n;bankMass[id]+=n;stain(i,j)
 bankPen.fillRect(i,j,1,1);bankChanged(i,j)
}
function scoopCell(id,i,j){
 let n=bankMass[id]||freshParcel(id)
 if(bankMass[id]){
  bankCells.delete(id);bankPen.clearRect(i,j,1,1);bankMass[id]=0;bankedSnow-=n;bankChanged(i,j)
 }
 snowMap[id]=255;snowBits[id>>3]|=1<<(id&7);snowPen.clearRect(i,j,1,1)
 if(snowing)snowArea++;stain(i,j)
 return n
}
// A parabolic footprint settles toward the edges. Overlapping dumps stack up and broaden.
function spreadSnow(count,x,z,rx,rz,s,c){
 if(count<=0)return
 let r=hypot(rx,rz),samples=[],sum=0
 for(let j=max(0,Math.floor((z+H-r)*3));j<min(sh,Math.ceil((z+H+r)*3));j++){
  let b=(j+.5)/3-H
  if(hasRiver&&abs(b)<6.12)continue
  for(let i=max(0,Math.floor((x+W-r)*3));i<min(sw,Math.ceil((x+W+r)*3));i++){
   let a=(i+.5)/3-W,dx=a-x,dz=b-z,u=(dx*c-dz*s)/rx,v=(dx*s+dz*c)/rz,id=i+j*sw
   let weight=1-u*u-v*v+.045*sin(a*5.14+b*3.62)+.025*cos(b*11.3-a*3.8)
   if(weight<=0)continue
   weight=weight**1.22/(1+.079*bankMass[id])
   samples.push([id,weight]);sum+=weight
  }
 }
 if(!samples.length){
  // Spill at the nearest bank rather than losing the load off the edge of the world.
  let px=clamp(x,-W+rx,W-rx),pz=clamp(z,-H+rz,H-rz)
  if(hasRiver&&abs(pz)<6.2+rz)pz=(mower.position.z<0?-1:1)*(6.2+rz)
  if(hypot(px-x,pz-z)>.01){spreadSnow(count,px,pz,rx,rz,s,c);return}
  stackCell(snowIndex(px,pz),count);return
 }
 let running=0,paid=0
 for(let [id,weight] of samples){
  running+=weight
  let q=Math.round(count*running/sum)-paid
  if(q>0){stackCell(id,q);paid+=q}
 }
}
function shapeOfLoad(){
 let w=plowSpan(unit),h=Math.sqrt(pushedSnow*parcelVolume/max(1,w))
 return {rx:w*.53+h*.22,rz:.48+h*.98,h:min(2.1,h*1.20)}
}
function leaveBank(){
 if(!pushedSnow)return 0
 let n=pushedSnow,p=mower.position,s=sin(yaw),c=cos(yaw)
 let {rx,rz}=shapeOfLoad(),d=bladeZ(unit)-.38-rz*.87
 let layer=bankHeight(p.x+d*s,p.z+d*c)
 spreadSnow(n,p.x+d*s,p.z+d*c,rx+layer*.69,rz+layer*.38,s,c)
 pushedSnow=0;snowLoad=0;plowLift=.65;spilling=0;dirty=true
 return n
}
function dropSnow(){
 if(mode!=='play'||!plowing)return
 if(!pushedSnow){message('Drive forward to push snow');return}
 let n=leaveBank();speed=0;keys.w=keys.arrowup=false
 message(volumeLabel(n)+' piled   ·   Reverse to leave it here')
 snowHud()
}
$('dropBank').onclick=dropSnow
function clearSnow(dt,dist){
 let p=mower.position,cs=cos(yaw),sn=sin(yaw),d=bladeZ(unit)-.22
 let n=0
 if(dist>.00001&&speed<0&&pushedSnow)leaveBank()
 if(dist>.00001&&speed>0){
  let x=p.x+sn*d,z=p.z+cs*d,w=plowSpan(unit)*.5,h=.263+dist*.5
  let rx=abs(w*cs)+abs(h*sn),rz=abs(w*sn)+abs(h*cs)
  for(let j=max(0,Math.floor((z+H-rz)*3));j<min(sh,Math.ceil((z+H+rz)*3));j++){
   let b=(j+.5)/3-H-z
   if(hasRiver&&abs(b+z)<6.05)continue
   for(let i=max(0,Math.floor((x+W-rx)*3));i<min(sw,Math.ceil((x+W+rx)*3));i++){
    let id=j*sw+i
    if(snowMap[id]||(!bankMass[id]&&snowDepth<.015))continue
    let a=(i+.5)/3-W-x
    if(abs(a*cs-b*sn)>w||abs(a*sn+b*cs)>h)continue
    n+=scoopCell(id,i,j)
   }
  }
  pushedSnow+=n
  // A full scoop leaves compact ridges beyond the blade tips.
  let limit=carryLimit(),extra=pushedSnow-limit
  if(extra>=18){
   let side=(spilling++%2?1:-1)*(w+.62)
   spreadSnow(extra,x+side*cs+.47*sn,z-side*sn+.47*cs,.58,.71,sn,cs)
   pushedSnow-=extra
  }
 }
 snowLoad+=(min(1,n/max(.01,dt*plowSpan(unit)*54))-snowLoad)*min(1,dt*9)
}
const snowMat=new T.MeshStandardMaterial({color:0xf7fcff,roughness:.89,vertexColors:true,side:T.DoubleSide})
snowMat.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 icePos;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 icePos=position;`)
 s.fragmentShader=noiseCode+'\nvarying vec3 icePos;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 q=icePos.xz+vec2(.37,-.12)*icePos.y;
 float rime=noise2(7.*q)+.44*noise2(q*24.)+.2*noise2(q*75.);
 vec3 n=normalize(cross(dFdx(icePos),dFdy(icePos)));
 vec3 snowShade=mix(vec3(.58,.715,.91),vec3(1.09,1.11,1.12),smoothstep(.18,.995,n.y));
 diffuseColor.rgb*=snowShade*(.87+.12*rime);`)
}
function snowGrid(nx,nz){
 const g=new T.PlaneGeometry(1,1,nx,nz)
 g.setAttribute('color',new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3))
 g.attributes.position.setUsage(T.DynamicDrawUsage)
 let m=new T.Mesh(g,snowMat);m.receiveShadow=m.castShadow=true;m.frustumCulled=false
 scene.add(m);return m
}
function updateSurface(m){
 let g=m.geometry
 g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true
 g.computeVertexNormals();g.computeBoundingSphere()
}
function sampleDepth(i,j){
 if(i<0||j<0||i>=sw||j>=sh)return 0
 return bankMass[j*sw+i]*.078
}
function rebuildTile(key){
 let size=bankSize,x0=(key%bankCols)*size,z0=Math.floor(key/bankCols)*size
 let alive=false
 scan:for(let j=-2;j<=size+2;j++)for(let i=-2;i<=size+2;i++)if(sampleDepth(x0+i,z0+j)){alive=true;break scan}
 let obj=bankTiles.get(key)
 if(!alive){
  if(obj){scene.remove(obj);obj.geometry.dispose();bankTiles.delete(key)}
  return
 }
 if(!obj){obj=snowGrid(size,size);obj.frustumCulled=true;bankTiles.set(key,obj)}
 let attr=obj.geometry.attributes
 for(let j=0,k=0;j<=size;j++)for(let i=0;i<=size;i++,k++){
  let a=x0+i,b=z0+j,x=(a+.5)/3-W,z=(b+.5)/3-H
  let h=0
  for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++)h+=sampleDepth(a+u,b+v)*(u?1:2)*(v?1:2)/16
  let lip=smoothStep(0,.39,h),folds=.039*sin(x*6+cos(z*7))+.026*cos(z*8.6+x*4.25)
  h=h>0?min(h*1.09,2.34+.33*Math.log1p(h))+folds*lip:-.106
  let color=.52+lip*.31+.19*smoothStep(.3,1.2,h)
  attr.position.setXYZ(k,x,altitude(x,z)+h,z)
  attr.color.setXYZ(k,.79*color,.892*color,color)
 }
 updateSurface(obj)
}
const movingDrift=snowGrid(44,16)
function placeDrifts(menu,dt){
 for(let k of changedTiles)rebuildTile(k)
 changedTiles.clear()
 movingDrift.visible=Boolean(plowing&&pushedSnow&&!menu)
 plowLift=max(0,plowLift-dt)
 if(!movingDrift.visible)return
 const p=mower.position,{rx,rz,h}=shapeOfLoad(),sn=sin(yaw),cs=cos(yaw),d=bladeZ(unit)-.075
 let attr=movingDrift.geometry.attributes
 let roll=mileage*2.1
 for(let j=0,k=0;j<=16;j++)for(let i=0;i<=44;i++,k++){
  let u=i/22-1,v=j/16,edge=max(0,1-u**6),lateral=rx*u
  let f=sin(1.8+u*15+v*5)*.048+cos(roll+u*11+v*14)*.034+sin(u*43+v*3)*.027
  let offset=d-v*rz*1.8*(.76+.24*edge+f)
  let x=p.x+sn*offset+cs*lateral,z=p.z+cs*offset-sn*lateral
  let y=max(0,1-((v-.31)/.69)**2)**1.44*Math.sqrt(edge)
  let crest=1+.071*cos(u*8+v*5)+.036*sin(roll-16*v+24*u)
  let ht=(h*crest+.07+f)*y
  if(!i||i===44||j===16)ht=-.043
  let lit=.56+.47*y+f*.23
  attr.position.setXYZ(k,x,altitude(x,z)+ht,z)
  attr.color.setXYZ(k,lit*.82,lit*.923,lit)
 }
 // Rows run toward the front, so the generated surface faces down before reversing its normal.
 updateSurface(movingDrift)
}
