// The hydraulic cylinders and pins are exported in local space from Highlands Implements.blend.
const hardware={}
for(const [id,raw] of Object.entries(__IMPLEMENTS__)){
 const pts=readArray(raw,Int16Array),g=new T.BufferGeometry()
 for(let [k,offset,scale] of [['position',0,12000],['normal',3,32767],['color',6,32767]]){
  let a=new Float32Array(pts.length/3)
  for(let i=offset,j=0;i<pts.length;i+=9)for(let n=0;n<3;n++)a[j++]=pts[i+n]/scale
  g.setAttribute(k,new T.BufferAttribute(a,3))
 }
 g.userData.asset=true;hardware[id]=g
}
function addHardware(parent,part,x=0,y=0,z=0){
 let m=new T.MeshStandardMaterial({vertexColors:true,metalness:.30,roughness:.43,envMap:env,envMapIntensity:.42})
 let o=new T.Mesh(hardware[part],m)
 o.castShadow=o.receiveShadow=true;o.position.set(x,y,z);parent.add(o);return o
}
const coreSpan=id=>walking(id)?width(id)*.5:[.81,.935,1.09,1.27,.99,1.485,0,0,1.05,1.55][id]
const tightState=models.map((m,i)=>Boolean((saved||legacy).compact?.[i]))
let jointTravel=tightState[unit]?1:0,travelMachine=unit
const easeJoint=t=>t*t*(3-2*t)
const stateOfFold=id=>id===travelMachine?jointTravel:Number(tightState[id])
const hingeAngle=t=>easeJoint(t)*1.556
function clearanceHalf(id,t=stateOfFold(id)){
 let h=coreSpan(id),l=width(id)*.5-h,a=hingeAngle(t)
 // At 89 degrees the outermost point is the lower roller on the raised wing.
 return h+min(l,l*cos(a)+(.244+(l>3.25?.277:0)*easeJoint(t))*sin(a))
}
function cutHalf(id){
 return stateOfFold(id)>.025?coreSpan(id):width(id)*.5
}
function plowSpan(id,t=stateOfFold(id)){
 return width(id)+.92+(2*(clearanceHalf(id,1)+.025)-width(id)-.92)*easeJoint(t)
}
function resetTravel(){
 travelMachine=unit;jointTravel=Number(tightState[unit])
}
function sameSpotSafe(t,blade=plowing){
 let p=mower.position
 return clearPose(p.x,p.z,yaw,footprint(unit,t,blade))
}
function toggleWidth(){
 if(mode!=='play')return false
 if(walking(unit)){message('Fixed deck · Already compact');return false}
 if(travelMachine!==unit)resetTravel()
 if(tightState[unit]&&!sameSpotSafe(0)){
  message('No room to unfold   ·   Move into the open');return false
 }
 if(plowing&&pushedSnow)leaveBank()
 tightState[unit]=!tightState[unit];dirty=true
 if(audio&&buffers.bump){
  let latch=audio.createBufferSource()
  latch.buffer=buffers.bump;latch.playbackRate.value=tightState[unit]?.79:.94
  latch.connect(bus(engineGain,.24));latch.start()
 }
 widthHud()
 return true
}
function tickTravel(dt){
 if(travelMachine!==unit)resetTravel()
 const target=Number(tightState[unit])
 if(jointTravel===target)return
 // Reserve full width throughout opening. Stop instead of moving a vehicle out of an obstruction.
 if(!target&&!sameSpotSafe(0)){
  tightState[unit]=true;dirty=true;message('Wings held   ·   More space needed');return
 }
 jointTravel=clamp(jointTravel+(target?1:-1)*dt*1.23,0,1)
 if(jointTravel===target)dirty=true
}
function widthHud(){
 $('foldGear').hidden=walking(unit)
 let closed=tightState[unit],moving=jointTravel!==+closed
 $('foldGear').className=closed?'packed':''
 $('foldText').textContent=moving?(closed?'Folding…':'Opening…'):(closed?'Unfold':'Fold in')
 let span=plowing?plowSpan(unit):clearanceHalf(unit)*2
 $('machineSpan').textContent=span.toFixed(1)+' m wide'
 $('foldGear').title='T   '+(closed?'Unfold to full width':'Fold for narrow gaps')
 if(typeof $('foldGear').setAttribute==='function')$('foldGear').setAttribute('aria-pressed',String(closed))
}
$('foldGear').onclick=toggleWidth
