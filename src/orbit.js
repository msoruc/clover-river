// Camera controls live only on the 3D canvas so UI buttons and scrolling panels keep their own input.
const viewState=()=>({az:0,tilt:0,zoom:1,active:false})
const fieldCam=viewState(),cabCam=viewState(),mapCam=viewState(),inspectCam=viewState(),fitCam=viewState()
const isInspection=()=>['dealer','workshop','garage','home'].includes(mode)
const orbitView=()=>mode==='locker'?fitCam:isInspection()?inspectCam:mode==='play'?[fieldCam,cabCam,mapCam][view]:null
let grab=null
const orbitTarget=new T.Vector3()
function centerView(){
 releaseCamera()
 const o=orbitView()
 if(o)Object.assign(o,viewState())
 if(o===fitCam)turnLook=-.27
 if(o===fieldCam)camYaw=yaw
}
function grabCamera(e){
 const o=orbitView()
 if(!o||grab||e.button!==0||e.isPrimary===false)return
 if(!o.active&&o===inspectCam)o.az=mode==='home'?2.36+.15*sin(clock*.33):2.34+clock*.165
 o.active=true
 grab={id:e.pointerId,o,x:e.clientX,y:e.clientY}
 e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.style.cursor='grabbing'
 e.preventDefault()
}
function moveCamera(e){
 if(!grab||e.pointerId!==grab.id||grab.o!==orbitView())return
 const {x,y,o}=grab,dx=e.clientX-x,dy=e.clientY-y
 grab.x=e.clientX;grab.y=e.clientY
 const gain=5.9/max(565,min(1190,innerWidth*.74))
 if(o===fitCam)turnLook+=dx*gain
 else o.az-=dx*gain
 const low=o===cabCam?-.99:o===mapCam?-.98:o===fitCam?-.22:-.37
 const high=o===mapCam?0:o===cabCam?.97:o===fitCam?.48:.89
 o.tilt=clamp(o.tilt+dy*gain*(o===cabCam?-1:.59),low,high)
}
function releaseCamera(e){
 if(!grab||e&&e.pointerId!==grab.id)return
 const el=renderer.domElement,id=grab.id;grab=null
 if(el?.hasPointerCapture?.(id))el.releasePointerCapture(id)
 if(el)el.style.cursor='grab'
}
function zoomCamera(e){
 const o=orbitView();if(!o)return
 e.preventDefault()
 const raw=e.deltaY*(e.deltaMode===1?15:1)
 o.zoom=clamp(o.zoom*Math.exp(clamp(raw*.0019,-.25,.25)),o===fitCam?.49:o===cabCam?.6:o===mapCam?.44:.73,o===cabCam?1.22:o===fitCam?1.32:o===inspectCam?1.45:1.95)
}
if(renderer.domElement){
 const el=renderer.domElement
 el.style.touchAction='none';el.style.cursor='grab'
 el.onpointerdown=grabCamera;el.onpointermove=moveCamera
 el.onpointerup=e=>{moveCamera(e);releaseCamera(e)}
 el.onpointercancel=el.onlostpointercapture=releaseCamera
 el.ondblclick=centerView;el.addEventListener('wheel',zoomCamera,{passive:false})
}
function placeCamera(menu,p,dt){
 const shop=mode!=='home'
 camera.fov=menu?46:view===1?72*cabCam.zoom:view===2?64:57+clamp((speed-maxSp())/3.65,0,1)*7
 camera.updateProjectionMatrix()
 if(mode==='locker'){
  const d=3.74*max(1,1.38/camera.aspect)*fitCam.zoom,angle=.038+fitCam.tilt
  mannequin.rotation.y=turnLook
  mannequin.position.set(p.x,p.y+.502,p.z);podium.position.copy(p)
  const y=p.y+1.63+max(0,1-fitCam.zoom)*1.31
  camera.position.set(p.x,y+d*sin(angle),p.z-d*cos(angle))
  camera.lookAt(p.x+.19*d*camera.aspect,y,p.z)
 }else if(menu){
  const a=inspectCam.active?inspectCam.az:shop?2.34+clock*.165:2.36+.15*sin(clock*.33)
  const dist=(walking(preview)?4.34:shop?5.7:5.55)+max(.05,width(preview)-3)*(shop?.862:.70)+(preview===5?1.23:preview===1?1.54:0)
  const h=(shop?1.85+dist*.073:1.21),r=hypot(dist,h)*inspectCam.zoom
  const theta=clamp(Math.atan2(h,dist)+inspectCam.tilt,-.025,1.18),d=r*cos(theta)
  const tx=(shop?.223:.182)*r*clamp(camera.aspect/1.6,.85,1.53)
  camera.position.set(p.x+d*sin(a),max(p.y+1.15+r*sin(theta),altitude(p.x+d*sin(a),p.z+d*cos(a))+.5),p.z+d*cos(a))
  camera.lookAt(p.x-tx*cos(a),p.y+1.15,p.z+tx*sin(a))
 }else if(view===2){
  const d=27*mapCam.zoom,t=.001-mapCam.tilt
  camera.position.set(p.x+d*sin(t)*sin(mapCam.az),p.y+d*cos(t),p.z+d*sin(t)*cos(mapCam.az))
  camera.lookAt(p)
 }else if(view===1){
  let h=[1.77,2.12,2.17,2.68,1.34,2.54,1.63,1.63,1.81,2.33][unit],z=[-.18,-.21,-.81,-.7,-.18,-1.58,1.37,1.37,-.24,-.52][unit]
  camera.position.set(0,h+body.position.y,z).applyQuaternion(mower.quaternion).add(p)
  const a=cabCam.az,t=cabCam.tilt+Math.atan2(.69-h,6+z)
  camera.lookAt(orbitTarget.set(-sin(a)*cos(t),sin(t),-cos(a)*cos(t)).applyQuaternion(mower.quaternion).add(camera.position))
  camYaw=yaw
 }else{
  camYaw+=(yaw-camYaw)*(1-Math.exp(-dt*8))
  let d=[5.48,5.69,6.03,6.76,4.78,6.8,4.57,4.81,5.64,7.12][unit]+max(0,2*clearanceHalf(unit)-4)*.42+bladeView*.82
  const a=sin(camYaw+fieldCam.az),b=cos(camYaw+fieldCam.az),zScale=fieldCam.zoom
  const lift=(walking(unit)?2.9:unit===4?3.03:3.63)+max(0,d-6)*.38+bladeView*3.92,focus=1.19-bladeView*.46
  const r=hypot(d,lift-focus)*zScale,t=clamp(Math.atan2(lift-focus,d)+fieldCam.tilt,-.055,1.29)
  const x=p.x+a*r*cos(t)+b*bladeView*1.17,z=p.z+b*r*cos(t)-a*bladeView*1.17
  rise+=(max(0,abs(x)-W,abs(z)-H)*.77-rise)*(1-Math.exp(-dt*9))
  const base=altitude(x,z),lead=((walking(unit)?.4:2.47)+bladeView*.69)*min(1,zScale)*max(0,cos(fieldCam.az))**2
  let y=max(base+.65,p.y*.55+base*.45+focus+r*sin(t)+rise)
  for(let i=1;i<=4;i++){
   let f=i*.2,xx=p.x+(x-p.x)*f,zz=p.z+(z-p.z)*f
   y=max(y,p.y+focus+(altitude(xx,zz)+.33-p.y-focus)/f)
  }
  camera.position.set(x,y,z)
  camera.lookAt(p.x-a*lead,p.y*.57+altitude(p.x-a*lead,p.z-b*lead)*.43+focus,p.z-b*lead)
 }
}
