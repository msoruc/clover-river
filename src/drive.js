function step(dt){
 advanceWeather(dt);tickTravel(dt)
 let down=(a,b)=>(keys[a]||keys[b])?1:0
 let throttle=down('w','arrowup')-down('s','arrowdown'),turn=down('a','arrowleft')-down('d','arrowright')

 if(energy>=22)overheated=false
 boosting=Boolean(hp(2)>=10&&keys.shift&&throttle>0&&!keys[' ']&&!overheated)
 let cap=boosting?maxSp()+boostAdd():throttle>0?maxSp():walking(unit)?.98:5,accel=(keys[' ']?brakeForce():boosting?15:10)*dt
 if(walking(unit))accel=dt*(keys[' ']?5+up[8]:throttle===0?3.5:unit===6?1.67:2.1)
 let slopeGrade=incline(mower.position.x,mower.position.z,yaw)*Math.sign(throttle)
 cap*=1-clamp(slopeGrade*1.19,0,.42)*traction()
 if(plowing)cap*=.78-.28*min(1,pushedSnow/carryLimit())
 if(bankCells.size)cap/=1+min(3,1.74*bankHeight(mower.position.x,mower.position.z))
 cap*=.36+.64*min(1,hp(0)/45)
 speed+=clamp((keys[' ']?0:throttle*cap)-speed,-accel,accel)
 let p=mower.position,ox=p.x,oz=p.z,oa=yaw
 let rate=turn*grip()*(boosting?.84:1)
 if(walking(unit)){
  // Foot speed limits pivot rate and keeps a running turn wider than a slow one.
  gait.steer+=(rate*(.83-.38*min(1,abs(speed)/maxSp()))-gait.steer)*(1-Math.exp(-dt*10))
  rate=gait.steer
 }
 moveSafe(rate*dt,speed*dt,dt)
 if(walking(unit))walkStep(dt,p.x-ox,p.z-oz,yaw-oa,slopeGrade)
 let dist=hypot(ox-p.x,oz-p.z)
 if(dist<dt*.01&&abs(speed)>.1)speed*=.4
 mileage+=Math.sign(speed)*dist
 for(let [w,r] of wheels){w.rotation.x-=Math.sign(speed)*dist/r;if(r<.4)w.rotation.y=turn*.32}
 for(let [w,r,front] of extraWheels[unit]){w.rotation.x-=Math.sign(speed)*dist/r;if(unit===8&&!front)w.rotation.x-=(yaw-oa)*w.position.x/r;if(front)w.rotation.y+=(turn*.30-w.rotation.y)*min(1,dt*12)}
 body.position.y=.0014*sin(clock*22)
 driver.position.y=body.position.y;driver.rotation.z+=(turn*.066*min(1,abs(speed)/4)-driver.rotation.z)*dt*7
 for(let o of rearLights)o.material.opacity=keys[' ']?1:.13+night*.6
 if(dist>.0001||turn)track(p.x,p.z)
 if(plowing)clearSnow(dt,dist)
 let n=!plowing&&hp(1)>0?mow()||0:0
 wearParts(dist,n,dt)

 cutLoad+=(min(1,n/max(1,dt*710))-cutLoad)*min(1,dt*7)

 energy=clamp(energy+(boosting?-100*dt/(4+up[3]*2):(hp(2)<30?.6:1)*chargeFactor()*(dt*1.25+n*.011)*(unit===4?1+up[5]*.8:1)),0,100)
 if(!energy)overheated=true
 elapsed+=dt;time=(time+dt*24/cycle)%24
 prizes.forEach(([x,z],i)=>{
 if(!landOpen(x,z)||collected.has(prizeIDs[i])||hypot(p.x-x,p.z-z)>reach())return
 collected.add(prizeIDs[i]);reward('Star found')
 })
 if(waypoint&&hypot(p.x-waypoint[0],p.z-waypoint[1])<2.32){waypoint=null;message('Waypoint reached')}
 if(n||saveFail)finishPlot()
 if(dirty||elapsed-saveAt>=4)persist()
}
function draw(dt){
 let menu=['home','options','garage','workshop','dealer','locker'].includes(mode)
 if(menu||mode==='play')clock+=dt
 for(let wheel of rotors)wheel.rotation.z=-clock*(wheel.userData.rate||.35)
 for(const car of gondolas)car.rotation.z=clock*.135
 if(mode==='play'&&stageMessage>0&&(stageMessage-=dt)<=0)$('stageCard').hidden=true
 // Preview a manually selected sky on the title screen. No accumulation or thaw in menus.
 if(mode==='home'&&climate&&blendTime<blendLength)advanceWeather(dt,true)
 if(serviceFlash>0){serviceFlash=max(0,serviceFlash-dt);$('damageFx').style.opacity=serviceFlash/.41}
 wind.value=clock
 if(timer>0&&(timer-=dt)<=0)$('toast').hidden=true
 if(mode==='play'){
  let sub=dt;while(sub>.000001&&mode==='play'){step(min(.018,sub));sub-=.018}
 }
 bladeView+=((plowing?1:0)-bladeView)*(1-Math.exp(-dt*5))
 let p=mower.position,pose=menu?p.clone():null
 if(menu){p.set(0,0,32);seatMower(0);driver.rotation.z=0}
 if(mode==='play')for(let b of flakes)if(b.visible){
  let v=b.vel;v[1]-=8*dt;b.position.x+=v[0]*dt;b.position.y+=v[1]*dt;b.position.z+=v[2]*dt
  b.rotation.x+=dt*11;b.rotation.z+=dt*7;if(b.position.y<altitude(b.position.x,b.position.z))b.visible=false
 }
 for(let [i,g] of prizeList.entries()){
  g.rotation.y=clock*1.7+i;g.position.y=altitude(g.position.x,g.position.z)+1.25+.19*sin(clock*3+g.position.x)
  g.visible=landOpen(...prizes[i])&&!collected.has(prizeIDs[i])&&!menu
 if(g.visible){
  let [x,z]=prizes[i],d=hypot(x-p.x,z-p.z),pull=reach()>1.75?clamp((reach()+2.5-d)/2.5,0,1):0
  g.position.x=x+(p.x-x)*pull*.8;g.position.z=z+(p.z-z)*pull*.8
  g.scale.setScalar(1-.37*pull)
 }
 }
 let fieldHour=time;if(menu)time=9.35;lighting();time=fieldHour;animateGarden();updateWeather(dt);updateTreeMotion();updateLamps();if(mode==='play'){soundTick();if(clock>=nextHud){hud();nextHud=clock+.05}}
 uploadCrop()

 balloon.visible=!tour||tour===7
 balloon.position.set(24+sin(clock*.047)*13,14.4+sin(clock*.28)*1.1,-26+cos(clock*.067)*9)
 bugs.position.set(p.x,0,p.z)
 driver.visible=!menu&&view!==1
 placeCamera(menu,p,dt)
 let dx=camera.position.x-p.x,dz=camera.position.z-p.z,L=hypot(dx,dz)||1
 decor.children.forEach((child,i)=>{
 let [u,v,r]=obstacles[i],t=clamp(((u-p.x)*dx+(v-p.z)*dz)/(L*L),0,1)
 let gap=hypot(u-p.x-dx*t,v-p.z-dz*t),h=p.y+1.1+t*(camera.position.y-p.y-1.1)-altitude(u,v)
 child.visible=!(t>.05&&gap<r*1.62&&h<(obstacles[i][3]==="rock"?r:9))
 })
 for(const [m,w,d] of sites){
  const {x,z}=m.position
  const t=clamp(((x-p.x)*dx+(z-p.z)*dz)/(L*L),0,1)
  m.visible=!(t>.04&&abs(x-p.x-dx*t)<w+.52&&abs(z-p.z-dz*t)<d+.52)
  if(m.userData.wheel)m.userData.wheel.visible=m.visible
 }
 machineTick(menu);winterDraw(menu,dt);powderTrail(menu,dt);dressScene()
 for(let o of tiles){
  let dist=(o.position.x+4-p.x)**2+(o.position.z+4-p.z)**2
  o.visible=dist<(quality?34:25)**2
  if(o.visible)o.geometry=quality&&dist<11**2?thickLawn:dist<(quality?18:13)**2?shortLawn:distantLawn
 }
 sky.position.copy(camera.position)
 marketLighting(p,dx,dz,L);placeRain();sprayTyres(dt);mirrorPuddles();riverPass();renderer.render(scene,camera)
 if(menu){p.copy(pose);seatMower(yaw)}
}
let bladeView=0,nextHud=0,last=performance.now()
function frame(t){
 let dt=(t-last)/1000
 if(mode==='play'||dt>=(['pause','options','atlas','setup'].includes(mode)?.08:.031)){draw(clamp(dt,0,.085));last=t}
 requestAnimationFrame(frame)
}
for(let m=0;m<realMachines.length;m++)machineParts(m);makeGrass();seedField();markPlot();dropStars();fit(unit);initRain();syncSnow(true);
mower.position.set(saved?.x??legacy.x,0,saved?.z??legacy.z);ensureClear()
window.faster=!quality;if(!quality)size();syncVolume()
let autoStart=false
try{autoStart=sessionStorage.getItem('cr2arrival')===String(stage);sessionStorage.removeItem('cr2arrival')}catch{}
if(graduated)persist()
if(freePlay){begin();persist()}
else if(autoStart){begin();if(tour)arrival(stage-1)}
else state('home')
// Older campaigns can already be past the new target when loaded.
finishPlot()
requestAnimationFrame(frame)
