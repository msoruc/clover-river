function dropStars(){
 let shape=new T.Shape()
 for(let j=0;j<10;j++){let a=j*pi/5,r=j%2?.35:.68;shape[j?'lineTo':'moveTo'](sin(a)*r,cos(a)*r)}
 let star=new T.ExtrudeGeometry(shape,{depth:.13,bevelThickness:.05,bevelSize:.065,bevelSegments:2})
 let gold=new T.MeshStandardMaterial({color:0xffc924,emissive:0xe69314,emissiveIntensity:.22,metalness:.64,roughness:.29})
 for(let [x,z] of prizes){
 let g=group(scene,x,1,z);prizeList.push(g)
 mesh(g,star,0xffba08,0,0,0,1,1,1).material=gold

 halo(g,0,0,0,3,.48)
 }
}
function nowArea(){return stage}
function percent(j){return Math.floor(100*done[j]/zoneSize[j])}
function reward(info){
 earned++;dirty=true;energy=min(100,energy+30);chime(704);setTimeout(()=>chime(940),110)
 message(info+'　+1 ★　·　U to upgrade')
}
function mow(){
 if(plowing)return 0
 let q=footprint(unit)[1],sn=sin(yaw),cs=cos(yaw),x=mower.position.x+q[0]*sn,z=mower.position.z+q[0]*cs,half=cutHalf(unit)+.105,reachZ=q[2]+.16,rad=hypot(half,reachZ)+.1,n=0,previous=done.slice()
 pen.fillStyle='#afe16c'
 for(let j=max(0,Math.floor((z+H-rad)*R));j<min(Z,(z+H+rad)*R);j++)
 for(let i=max(0,Math.floor((x+W-rad)*R));i<min(N,(x+W+rad)*R);i++){
  let id=j*N+i,age=mask[id];if(parcels[id]!==stage||age<11||hasSnow()&&buried((j>>1)*sw+(i>>1)))continue
  let u=(i+.5)/R-W,v=(j+.5)/R-H
  if(abs((u-x)*cs-(v-z)*sn)>half||abs((u-x)*sn+(v-z)*cs)>reachZ)continue
  gx0=min(gx0,i);gx1=max(gx1,i);gz0=min(gz0,j);gz1=max(gz1,j)


  cutCell(id);n++
  if(isDone(id))continue
  bits[id>>3]|=1<<(id&7)

  pen.fillRect(i,j,1,1);done[stage]++;count++
 }
 if(!n)return 0
 collectGrass(n)
 for(let j=0;j<yards.length;j++)for(let v of thresholds)if(previous[j]*100<zoneSize[j]*v&&done[j]*100>=zoneSize[j]*v)reward(yards[j]+'  '+v+'%')
 for(let k=0;k<min(n,2);k++){
  let b=flakes[next++%flakes.length],v=1+rand()*2.5
  let xx=x+cs*(q[1]-.15),zz=z-sn*(q[1]-.15);b.visible=true;b.position.set(xx,altitude(xx,zz)+.34,zz)
  b.vel=[cos(yaw)*v+sin(yaw),1+rand()*2.4,-sin(yaw)*v+cos(yaw)]
 }
 return n
}
function hud(){
 let j=nowArea(),pct=percent(j)
 $('yard').textContent=(j+1)+' / '+plots.length+'   '+yards[j]
 $('val').textContent=pct+'%'
 $('targetPct').textContent=won?'':' / '+clearPercent+'%'
 $('fill').style.width=min(100,100*done[j]/cutTarget(j))+'%'
 $('goal').textContent=won?'Complete':Math.ceil(max(0,cutTarget(j)-done[j])/36).toLocaleString('en-US')+' m² left'
 $('stars').textContent='★ '+balance()
 $('wxLabel').textContent=weatherName();$('watch').textContent=(flakeRate>.04?'❄  ':rainfall>.1?'☂  ':cloudiness>.48?'☁  ':night>.5?'☾  ':'☀  ')+labelTime()
 $('alt').textContent=Math.round(mower.position.y)+' m  ·  '+(Math.round(100*incline(mower.position.x,mower.position.z,yaw)))+'% grade';$('session').textContent='Drive time  '+Math.floor(elapsed/60)+':'+String(Math.floor(elapsed%60)).padStart(2,'0')
 $('km').textContent=Math.round(abs(speed)*3.6);$('power').textContent=boosting?'⚡ TURBO':overheated?'RECHARGING':'⚡ SHIFT'
 $('energy').style.width=energy+'%';$('energy').style.background=boosting?'#ffcb50':'var(--lime)'
 $('compass').hidden=!waypoint
 if(waypoint){
  let dx=waypoint[0]-mower.position.x,dz=waypoint[1]-mower.position.z
  $('meters').textContent=Math.round(hypot(dx,dz))+' m'
  $('point').style.transform='rotate('+(Math.atan2(dx,-dz)+yaw)+'rad)'
 }
 snowHud();lampHud();conditionHud();widthHud();tradeHud();if(clock>=nextMap||nextMap>clock+.107){drawMap(ctx,false);nextMap=clock+.105}
}
let nextMap=0
function drawMap(c,large){
 const [w,n,s]=plots[stage],scale=large?1:min(W/(w+3),2*H/(s-n+6))
 const ratio=large?1/3:scale/6
 c.setTransform(ratio,0,0,ratio,large?0:168-N*ratio/2,large?0:144-(H+(s+n)/2)*R*ratio)
 c.fillStyle='#3caac6';c.fillRect(0,0,N,Z);c.drawImage(map,0,0);if(snowDepth>0){c.save();c.globalAlpha=snowDepth;c.drawImage(snowSheet,0,0,N,Z);c.restore()}
 if(bankCells.size)c.drawImage(bankSheet,0,0,N,Z)
 c.save();c.translate(N/2,Z/2);c.scale(R,R)
 for(let x of bridges){c.fillStyle='#e9bc81';c.fillRect(x-7,-6.25,14,12.5)}
 for(let [x,z,r,spread,name] of peaks){
 c.lineWidth=.46;c.strokeStyle='#fff6c466'
 for(let j=1;j<4;j++){c.beginPath();c.arc(x,z,j*spread*.21,0,pi*2);c.stroke()}
 c.fillStyle='#fffbdf';c.beginPath();c.moveTo(x,z-3.4);c.lineTo(x+3,z+1.7);c.lineTo(x-3,z+1.7);c.closePath();c.fill()
 }
 for(let [x,z,r,kind] of obstacles){
 c.fillStyle=kind==='rock'?'#777666':'#164a3c';c.beginPath();c.arc(x,z,r+.18,0,pi*2);c.fill()
 }
 for(let i=0;i<prizes.length;i++){
 if(collected.has(i)||!landOpen(...prizes[i]))continue
 let [x,z]=prizes[i];c.beginPath()
 for(let j=0;j<10;j++){let a=j*pi/5,r=(j%2?.51:1)*(large?3.1:4.4/scale);c.lineTo(x+sin(a)*r,z-cos(a)*r)}
 c.closePath();c.strokeStyle='#825a12';c.lineWidth=.59;c.stroke();c.fillStyle='#ffdb41';c.fill()
 }
 c.fillStyle='#061d23bc'
 c.fillRect(-W,-H,W*2,n+H);c.fillRect(-W,s,W*2,H-s)
 c.fillRect(-W,n,W-w,s-n);c.fillRect(w,n,W-w,s-n)
 c.lineWidth=(large?.86:1.23)/scale;c.strokeStyle='#ffe385';c.strokeRect(-w,n,w*2,s-n)
 for(let [x,z,a,b] of buildings){c.fillStyle='#844636';c.fillRect(x-a,z-b,2*a,2*b)}
 c.textAlign='center'
 for(let [x,z] of depots){
  if(!landOpen(x,z))continue
  let r=large?4.36:6.5/scale;c.fillStyle='#123c2b';c.beginPath();c.arc(x,z,r,0,pi*2);c.fill();c.lineWidth=.92;c.strokeStyle='#ffe18a';c.stroke();c.fillStyle='#ffdf65';c.font='bold '+r*1.65+'px Helvetica';c.fillText('$',x,z+r*.54)
 }
 let p=mower.position
 if(waypoint){
 let [x,z]=waypoint
 c.strokeStyle='#77faff';c.lineWidth=large?.48:.86;c.beginPath();c.setLineDash([1.1,1.22]);c.moveTo(p.x,p.z);c.lineTo(x,z);c.stroke();c.setLineDash([])
 c.beginPath();c.arc(x,z,2.12,0,7);c.fillStyle='#23e9ff';c.fill();c.strokeStyle='white';c.stroke()
 }
 c.translate(p.x,p.z);c.rotate(-yaw);let f=large?1.15:1.79/scale;c.scale(f,f);c.beginPath();c.moveTo(0,-4.2);c.lineTo(-2.9,3.3);c.lineTo(0,2.1);c.lineTo(2.9,3.3);c.closePath();c.fillStyle='#e53319';c.fill();c.lineWidth=.81;c.strokeStyle='white';c.stroke();c.restore()
}
$('summitPin').innerHTML='<option value="-1">Route to a hilltop…</option>'+peaks.map(([x,z,h,r,name],i)=>'<option value="'+i+'">'+name+' · '+Math.round(altitude(x,z))+' m</option>').join('')
$('summitPin').onchange=e=>{
 let peak=peaks[Number(e.target.value)]
 if(peak&&!landOpen(...peak)){message('This peak is still locked');return}
 if(peak){waypoint=peak.slice(0,2);persist();showMap();e.target.blur()}
}
function showMap(){
 drawMap($('bigMap').getContext('2d'),true)
 $('mapTitle').textContent='Stage '+(stage+1)+' / '+plots.length
 $('regions').innerHTML=plots.map(([w,n,s,name,desc],i)=>'<div class="item"><div class="flex between"><b>'+name+'</b><span>'+(i>stage?'Locked':percent(i)+'%')+'</span></div><div class="track"><div style="width:'+percent(i)+'%"></div></div></div>').join('')
 $('pinHelp').textContent=plots[stage][4]+'. Gold marks the boundary. Light green is cut. '+(won?'Valley cleared.':'Mow '+clearPercent+'% to advance.')+' Click to mark a spot.'
 $('clearPin').hidden=!waypoint
 $('summitPin').value=String(peaks.findIndex(([x,z])=>waypoint&&waypoint[0]===x&&waypoint[1]===z))
}
function message(t){$('toast').hidden=false;$('toast').textContent=t;timer=2.6}
function titles(){
 $('status').innerHTML='Stage '+(stage+1)+' / '+plots.length+'　·　'+yards[stage]+'<br>'+percent(stage)+'% cleared　·　'+labelTime()
 $('go').textContent=elapsed?'Continue　↵':'Start mowing　↵'
 $('starsTotal').innerHTML='<b>★</b>　'+balance()+'　 ·　'+money(cash)
}
let equipmentTab=0
function selectEquipment(tab){
 equipmentTab=tab;workshop()
}
$('shopParts').onclick=()=>selectEquipment(0)
$('shopUnique').onclick=()=>selectEquipment(1)
$('shopHills').onclick=()=>selectEquipment(2)
$('shopLights').onclick=()=>selectEquipment(4)
function workshop(note){
 ;['shopParts','shopUnique','shopHills','shopService','shopLights'].forEach((id,i)=>$(id).className=i===equipmentTab?'chosen':'')
 $('credits').textContent='★ '+balance()+'    /    '+money(cash)
 $('activeName').textContent=model().name
 $('rows').replaceChildren()
 $('rows').hidden=equipmentTab===3;$('service').hidden=equipmentTab!==3
 $('workIntro').textContent=equipmentTab===4?'Lights for this mower · Drag the model to inspect your fittings.':equipmentTab===3?'Service this machine anywhere using your grass sales.':'Spend stars or cash to upgrade this mower.'
 if(equipmentTab===3){servicePanel(note);return}
 upgrades().forEach(([name,fmt,effect],i)=>{
 if((i<5?0:i<7?1:i<10?2:4)!==equipmentTab)return
 if(i===5||i===7){let h=document.createElement('div');h.className='sectionLabel';h.textContent=i===7?'Traction, braking and recovery':'Exclusive to '+model().name;$('rows').appendChild(h)}
 let n=up[i],maxed=n===bounds[i],row=document.createElement('div');row.className='up flex between'
 row.innerHTML='<div><b>'+name+'<span class="lv">'+'●'.repeat(n)+'○'.repeat(bounds[i]-n)+'</span></b><small>'+(effect?effect+'　':'')+fmt(n)+(maxed?'':' → '+fmt(n+1))+'</small></div>'
 let actions=document.createElement('div');actions.className='flex pay'
 if(maxed)actions.innerHTML='<small>MAX</small>'
 else for(let type of ['star','cash']){
 let b=document.createElement('button'),star=type==='star',cost=star?priceStars(i,n):priceCash(unit,i,n)
 b.textContent=star?'★ '+cost:money(cost);b.disabled=(star?balance():cash)<cost;b.className=type
 b.onclick=()=>buy(i,type);actions.appendChild(b)
 }
 row.appendChild(actions);$('rows').appendChild(row)
 })
 $('gearHint').textContent=note||(equipmentTab===4?'L switches the headlights. Fog lights come on automatically in fog.':equipmentTab===2?'Steep climbs slow you down. Traction reduces the speed loss.':'Earn stars at 10%, 35%, 65% and 90% coverage per stage.')
}
function buy(i,type='star'){
 let n=up[i];if(i<0||i>=bounds.length||!Number.isInteger(i))return false;if(!owned.includes(unit)||n>=bounds[i])return false
 if(type==='cash'){let v=priceCash(unit,i,n);if(cash<v)return false;cash-=v}
 else{let v=priceStars(i,n);if(balance()<v)return false;spent+=v}
 up[i]++;fit(unit);ensureClear();persist();chime(990);workshop(upgrades()[i][0]+' fitted to '+model().name+'.')
 return true
}
let returnTo='home'
function state(s){
 releaseCamera()
 let from=mode
 if(from==='locker'&&s!=='locker')endFitting()
 if(from==='dealer')cancelPreview()
 if((s==='workshop'||s==='garage')&&!['workshop','garage','locker'].includes(from))returnTo=from
 if(from==='play'&&s!=='play'){persist();stopSound(s==='done')}
 if(s==='home'){speed=0;boosting=false;rise=0}
 if((s==='home'||from==='home')&&s!==from)Object.assign(inspectCam,viewState())
 mode=s;menuAudio();keys={};nextHud=0;nextMap=0;$('toast').hidden=true
 for(let id of ['home','garage','workshop','atlas','locker'])$(id).hidden=s!==id
 $('hud').hidden=s!=='play'
 $('overlay').hidden=!['done','pause','options'].includes(s)
 if(s==='home')titles();$('dealer').hidden=s!=='dealer'
 if(s==='dealer')showOffer()
 if(s==='atlas')showMap()
 if(s==='garage')showGarage()
 if(s==='locker')showLocker()
 if(s==='workshop'){
  equipmentTab=up.slice(0,7).every((v,j)=>v===bounds[j])?2:0;workshop();$('return').textContent=returnTo==='play'?'Resume　↵':'Back　↵'
 }
 if(!$('overlay').hidden){
  $('weather').value=climate;$('graphics').value=quality;let end=s==='done',opt=s==='options'
  $('caption').textContent='Clover River Highlands 8  /  Season '+round
  $('result').textContent=opt?'Game settings':end?'Valley cleared!':'Paused'
  $('detail').textContent=end?'You cleared all seven stages. Explore the whole valley or start another campaign with your equipment and earnings.':'Mow '+clearPercent+'% to clear a stage. The remaining edges are trimmed automatically and stay cut. Press G to find uncut grass.'
  $('again').textContent=opt?'Back　↵':'Resume　↵';$('leave').hidden=opt;$('refresh').hidden=!won||opt
  for(let id of ['help','soundControls','credit','cycleline'])$(id).hidden=end
  $('cycle').value=cycle;$('dawn').hidden=end||opt||time>=7&&time<18
 }
}
function begin(){
 if(mode==='locker'){closeLocker();return}
 if(mode==='garage'){state('workshop');return}
 if(mode==='options'){state('home');return}
 if(mode==='workshop'&&returnTo!=='play'){state(returnTo);return}
 if(mode==='play')return
 let fresh=mode==='home'||mode==='done'||!engineStarted
 state('play');playEngine(fresh);camYaw=yaw
 if(fresh)message(snowing?'X   Fit plow    ·    V   Leave a pile    ·    T   Fold in':'G   Find grass　·　Tab   Map　·　I   Hide dashboard　·　P   Help')
}
function home(){fit(unit);state('home')}
function refield(){
 if(!won)return
 stage=0;round++;won=false;collected.clear();bits.fill(0);seedField();markPlot();mower.position.set(homeX,0,homeZ);yaw=camYaw=0;ensureClear();tread=0;tireMarks.count=0;waypoint=null
 persist();begin();message('Season '+round+'   ·   Fresh lawns and stars')
}

function toggleDash(){
 const panel=$('hud')
 panel.className=panel.className==='minimal'?'':'minimal'
 message(panel.className?'I   Show dashboard':'I   Hide dashboard')
}
