// Collider sizes follow the mechanism. The center deck remains usable when the wings lift.
function deckOffset(id){return walking(id)?-.05:id===8?-.59:id===9?-2.43:id===5?-2.08:id===1?-1.92:-.133}
const chassisDepth=id=>[1.45,1.59,1.89,2.21,1.36,2.32,.525,.55,1.32,2.35][id]
function bladeZ(id){return min(-chassisDepth(id),deckOffset(id)-(id===5?.94:.703))-.42}
function footprint(id,t=stateOfFold(id),blade=plowing){
 let w=clearanceHalf(id,t)
 let boxes=[[0,[.74,.84,.984,1.17,.91,1.40,.345,.545,.91,1.41][id],chassisDepth(id)],[deckOffset(id),w,walking(id)?.38:id===5?.79:.697]]
 if(walking(id))boxes.push([1.18,.34,.83])
 if(blade)boxes.push([bladeZ(id)-.112,plowSpan(id,t)*.5,.40])
 return boxes
}
function drivingBoxes(){
 let t=stateOfFold(unit)
 return footprint(unit,t>0&&!tightState[unit]?0:t)
}
// Trunks and rock cores stop the chassis. Spring-loaded outer guards can brush the edges.
const core=o=>o[2]*(o[3]==='rock'?.768:o[3]==='fir'?.218:.184)
let contact=null
const barriers=buildings.slice()
for(let [a,b] of depots){
 barriers.push([a,b-7.6,5.05,2.85],[a+4.54,b-4.16,.19,.19],[a-4.54,b-4.16,.19,.19])
}
let edge=-W
if(hasRiver)for(let a of bridges.concat(W+7)){
 let end=a-7
 barriers.push([(end+edge)*.5,0,(end-edge)*.5,6.46])
 edge=a+7
}
function clearPose(x,z,angle,boxes=drivingBoxes()){
 contact=null
 if(!landOpen(x,z))return false
 const s=sin(angle),c=cos(angle),u=abs(s),v=abs(c)
 for(let [off,w,h] of boxes){
  let outer=off!==0
  let a=x+off*s,b=z+off*c,dx=w*v+h*u,dz=w*u+h*v
  if(abs(a)+dx>W-.08||abs(b)+dz>H-.08)return false
  for(let i=0;i<obstacles.length;i++){
   let o=obstacles[i],X=o[0]-a,Z=o[1]-b,r=core(o)
   if(abs(X)>dx+r||abs(Z)>dz+r)continue
   let ax=X*c-Z*s,az=X*s+Z*c
   let sw=outer?w-min(.41,w*.108):w,sh=outer?h-.121:h
   let l=ax-clamp(ax,-sw,sw),m=az-clamp(az,-sh,sh)
   if(l*l+m*m<r*r){
    let a=1/(hypot(l,m)||1)
    contact=[-(l*c+m*s)*a,(l*s-m*c)*a,o]
    return false
   }
  }
  for(let i=0;i<barriers.length;i++){
   let o=barriers[i],X=o[0]-a,Z=o[1]-b
   if(abs(X)>=dx+o[2]||abs(Z)>=dz+o[3])continue
   if(abs(X*c-Z*s)<w+o[2]*v+o[3]*u&&abs(X*s+Z*c)<h+o[2]*u+o[3]*v)return false
  }
 }
 return true
}
function ensureClear(){
 let p=mower.position,boxes=drivingBoxes()
 if(!clearPose(p.x,p.z,yaw,boxes)){
  speed=0
  search:for(let ring=1;ring<=80;ring++){
   for(let i=0;i<40;i++){
    let x=p.x+sin(i*pi/20)*.25*ring,z=p.z+cos(i*pi/20)*.25*ring
    if(hasRiver&&abs(p.z)>6&&p.z*z<0)continue
    if(clearPose(x,z,yaw,boxes)){p.set(x,0,z);break search}
   }
  }
  if(!clearPose(p.x,p.z,yaw,boxes)){p.set(tour?0:homeX,0,tour?38:homeZ);yaw=camYaw=0}
 }
 seatMower(yaw)
}
// Re-arm after moving clear. A held throttle against one obstacle is a single Free Play hit.
let lastContact=null
function moveSafe(turnAngle,travel,dt=1/60){
 if(touchingTrees.size)releaseTrees()
 const p=mower.position,boxes=drivingBoxes()
 // Bound the arc traced by the tip of the widest deck as well as forward travel.
 let n=max(1,Math.ceil((abs(travel)+abs(turnAngle)*(deck()+3))/.115))
 let blocked=false
 for(let i=0;i<n;i++){
  let a=yaw+turnAngle/n
  if(turnAngle){
   if(clearPose(p.x,p.z,a,boxes))yaw=a
   else if(contact){
    treeImpact(contact,turnAngle/dt)
    // A small outward nudge allows a turn away even if a guard starts against bark.
    let [nx,nz]=contact,adjust=min(.119,abs(turnAngle/n)*(deck()+1)+.001)
    let x=p.x+nx*adjust,z=p.z+nz*adjust
    if(clearPose(x,z,yaw,boxes)&&clearPose(x,z,a,boxes)){p.x=x;p.z=z;yaw=a}
   }
  }
  let dx=-sin(yaw)*travel/n,dz=-cos(yaw)*travel/n
  if(clearPose(p.x+dx,p.z+dz,yaw,boxes)){p.x+=dx;p.z+=dz;continue}
  if(contact){
   treeImpact(contact,turnAngle/dt)
   let [nx,nz]=contact,dot=nx*dx+nz*dz
   let sx=dx-dot*nx,sz=dz-dot*nz
   // Retain tangential velocity on glancing impacts, never translate through an obstacle.
   if(sx*sx+sz*sz>(dx*dx+dz*dz)*.032){
    let ax=p.x+sx*.94+nx*.002,az=p.z+sz*.94+nz*.002
    if(clearPose(ax,az,yaw,boxes)){p.x=ax;p.z=az;continue}
   }
  }
  // Stop at the first point of contact. Reverse remains available.
  let lo=0,hi=1
  for(let j=0;j<7;j++){
   let t=(lo+hi)*.5
   if(clearPose(p.x+dx*t,p.z+dz*t,yaw,boxes))lo=t;else hi=t
  }
  p.x+=lo*dx;p.z+=lo*dz;blocked=true;break
 }
 if(lastContact&&hypot(p.x-lastContact.x,p.z-lastContact.z)>.12)lastContact=null
 if(blocked){
  if(nearbyStageEdge(p.x,p.z)){if(timer<=0)message('Mow '+clearPercent+'% of '+yards[stage]+(tour?' to travel on':' to expand the valley'))}
  else if(!freePlay)impact(abs(speed))
  else if(!lastContact&&travel){
   lastContact={x:p.x,z:p.z}
   impact(abs(speed))
  }
  speed=0
  if(timer<=0&&!walking(unit)&&!tightState[unit])message('T    Fold in for a narrower pass')
 }
 seatMower(yaw)
}
