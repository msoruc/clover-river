// An independent 3 samples/metre map stores exposed turf. Plowing must never award a cut.
const sw=N/2,sh=Z/2,snowMap=new Uint8Array(sw*sh),snowBits=new Uint8Array(sw*sh/8)
// The two channels distinguish cleared lanes from heaps which survive the field thaw.
const snowPixels=new Uint8Array(2*sw*sh)
const snowTex=new T.DataTexture(snowPixels,sw,sh,T.RGFormat)
function snowPixel(id){
 snowPixels[id*2]=snowMap[id];snowPixels[id*2+1]=bankMass[id]?255:0
}
snowTex.magFilter=snowTex.minFilter=T.LinearFilter;snowTex.needsUpdate=true
const snowSheet=document.createElement('canvas');snowSheet.width=sw;snowSheet.height=sh
const snowPen=snowSheet.getContext('2d'),snowActive={value:0}
const bankSheet=document.createElement('canvas');bankSheet.width=sw;bankSheet.height=sh
const bankPen=bankSheet.getContext('2d');bankPen.fillStyle='#7896bb'
const snowScratch=new Uint8Array(2*128*128),snowCrop=new T.DataTexture(null,1,1,T.RGFormat)
let snowing=false,plowing=false,snowArea=0,bladeId='',snowLoad=0,sx0=sw,sx1=0,sz0=sh,sz1=0
const plowRig=group(mower),snowOnTurf={value:0}
let meltClock=0
function hasSnow(){return snowing||bankCells.size>0||pushedSnow>0}
function thaw(dt){
 if(snowing||!bankCells.size)return
 // Thaw different parts of each heap in turn instead of dropping the entire bank a step at once.
 const start=Math.floor(meltClock*4)
 meltClock+=dt*1.35*(1+rainfall*1.4)*(1-night*.65)
 const steps=Math.floor(meltClock*4)-start
 if(!steps)return
 meltClock%=5
 for(let id of bankCells){
  const slot=((id*16807)%65521)%20
  if((slot+20-start)%20>=steps)continue
  let n=max(1,Math.ceil(bankMass[id]*.0625))
  let i=id%sw,j=Math.floor(id/sw)
  bankMass[id]-=n;bankedSnow-=n;bankChanged(i,j)
  if(!bankMass[id]){
   bankCells.delete(id);snowMap[id]=255;stain(i,j);bankPen.clearRect(i,j,1,1)
  }
 }
 if(!hasSnow()){
  snowOnTurf.value=0;plowing=false;snowLoad=0;dirty=true;snowHud()
  message('Snow melted   ·   Mowing deck ready')
 }
}
function saveSnow(){
 if(!hasSnow())return null
 let chunks=[]
 if(snowing)for(let i=0;i<snowBits.length;i+=8192)chunks.push(String.fromCharCode(...snowBits.subarray(i,i+8192)))
 return {meltClock,blade:plowing,heaps:packBanks(),load:pushedSnow,lanes:btoa(chunks.join(''))}
}
function syncSnow(first=false){
 snowActive.value=snowOnTurf.value=snowDepth
 let incoming=goal===6||snowDepth>0||flakeRate>0
 if(!first&&incoming===snowing)return
 snowing=incoming;snowLoad=0
 snowBits.fill(0);snowMap.fill(incoming?0:255);snowArea=0
 const prev=first?(saved||legacy).snow:{heaps:packBanks(),blade:plowing,load:pushedSnow,meltClock}
 meltClock=(prev?.meltClock||0)%5
 plowing=Boolean(prev?.blade)
 if(snowing){
  snowPen.fillStyle='rgba(221,237,251,.81)';snowPen.clearRect(0,0,sw,sh);snowPen.fillRect(0,0,sw,sh)
  snowPen.clearRect(0,sh/2-18,sw,36)
  if(prev?.lanes){
   let data=atob(prev.lanes)
   for(let j=0;j<min(snowBits.length,data.length);j++){
    let b=snowBits[j]=data.charCodeAt(j)
    if(b)for(let bit=0;bit<8;bit++)if(b&(1<<bit)){
     let i=j*8+bit;snowMap[i]=255;snowArea++;snowPen.clearRect(i%sw,Math.floor(i/sw),1,1)
    }
   }
  }
 }
 if(!incoming)snowPen.clearRect(0,0,sw,sh)
 resetBanks(prev)
 if(!hasSnow())plowing=false
 for(let i=0;i<snowMap.length;i++)snowPixel(i)
 snowTex.needsUpdate=true;sx0=sw;sx1=0;sz0=sh;sz1=0
 if(!first){dirty=true;if(mode==='play')message(incoming?'Snowfall   ·   X   Fit the snowplow':(hasSnow()?'Thaw   ·   Field clear':'Mower ready'))}
 snowHud()
}
function switchTool(){
 if(!hasSnow()||mode!=='play')return false
 if(!plowing&&!sameSpotSafe(tightState[unit]?stateOfFold(unit):0,true)){
  message('No room for the blade   ·   Back up or press T');return false
 }
 if(plowing)leaveBank()
 plowing=!plowing;cutLoad=0;snowLoad=0;dirty=true;chime(plowing?392:523)
 message(plowing?'Push forward   ·   V or reverse to pile snow':'Deck engaged   ·   Mow the cleared grass')
 snowHud();widthHud();return true
}
$('swapTool').onclick=switchTool
function snowHud(){
 $('winterBar').hidden=!hasSnow()
 $('bankPanel').hidden=!plowing
 if(!hasSnow())return
 $('toolName').textContent=plowing?'Snowplow':'Mowing deck'
 $('winterPath').textContent=!snowing?(bankCells.size?'Snow piles thawing':'Field clear'):plowing?Math.floor(snowArea/9).toLocaleString('en-US')+' m² cleared':(flakeRate>0||goal===6?'Snow ':coldHold>0?'Settled ':'Thawing ')+(snowDepth*8).toFixed(1)+' cm'
 $('swapTool').textContent=plowing?'X   Switch to mower':'X   Fit snowplow'
 if(plowing){
  $('bladeLoad').textContent=volumeLabel(pushedSnow)
  $('bladeMeter').style.width=clamp(pushedSnow/carryLimit()*100,0,100)+'%'
  $('dropBank').disabled=!pushedSnow
  $('dumpLabel').textContent=pushedSnow>=carryLimit()?'Full · spilling':'Push load'
 }
}
const sidePosts=[],boardFace=group(plowRig)
function buildPlow(){
 const span=plowSpan(unit),z=bladeZ(unit),maxWidth=width(unit)+.92
 if(bladeId!==unit){
  bladeId=unit
  plowRig.traverse(m=>{if(m.isMesh){m.material.dispose();if(!m.geometry.userData.asset)m.geometry.dispose()}})
  plowRig.clear();plowRig.add(boardFace);boardFace.clear();sidePosts.length=0
  let ct=Math.ceil(maxWidth/1.28)
  for(let i=0;i<ct;i++){
   let o=addHardware(boardFace,'board',(i+.5)/ct-.5,0,0)
   o.scale.x=1/ct
  }
  let arms=group(plowRig)
  for(let j of [-1,1]){
   sidePosts.push(addHardware(plowRig,'marker',j,0,0))
   rod(arms,iron,[j*.307,.482,1.58],[j*.642,.274,.204],.073)
   rod(arms,steel,[j*.527,.61,1.21],[j*.67,.458,.145],.046)
   cyl(arms,steel,j*.645,.31,.21,.065,.219).rotation.z=pi*.5
  }
  box(arms,iron,0,.392,.19,1.52,.235,.157)
  bake(arms,.49)
 }
 boardFace.scale.x=span
 for(let i=0;i<2;i++)sidePosts[i].position.x=(i?1:-1)*(span*.5-.023)
 let p=mower.position,pt=suspensionPoint.set(0,0,z).applyQuaternion(mower.quaternion).add(p)
 let adjust=clamp(altitude(pt.x,pt.z)-pt.y,-.34,.34)
 plowRig.position.set(0,.039+adjust+.205*sin(pi*plowLift/.65),z)
 const edge=span*.47
 let a=suspensionPoint.set(edge,0,z).applyQuaternion(mower.quaternion).add(p)
 let error=altitude(a.x,a.z)-a.y-adjust
 plowRig.rotation.z=clamp(Math.atan2(error,edge),-.14,.14)
}
function uploadSnow(){
 if(sx0>sx1)return
 let w=sx1-sx0+1,h=sz1-sz0+1
 if(2*w*h>snowScratch.length||!renderer.copyTextureToTexture)snowTex.needsUpdate=true
 else{
  for(let row=0;row<h;row++){
   let a=(sz0+row)*sw+sx0;snowScratch.set(snowPixels.subarray(a*2,2*(a+w)),row*w*2)
  }
  snowCrop.image={width:w,height:h,data:snowScratch.subarray(0,2*w*h)}
  renderer.copyTextureToTexture(cropOffset.set(sx0,sz0),snowCrop,snowTex)
 }
 sx0=sw;sx1=0;sz0=sh;sz1=0
}
// Two camera-centred volumes of world-space flakes. Each flake fades in at its own
// precipitation threshold. The near layer shows tumbling crystals, the far layer soft specks.
const snowfall=(()=>{
 const count=17300,geo=new T.BufferGeometry(),seeds=new Float32Array(count*3),traits=new Float32Array(count*4)
 for(let i=0;i<seeds.length;i++)seeds[i]=Math.random()
 for(let i=0;i<count;i++)traits.set([Math.random(),Math.random(),Math.random(),i%6===0?1:0],i*4)
 geo.setAttribute('position',new T.BufferAttribute(seeds,3))
 geo.setAttribute('traits',new T.BufferAttribute(traits,4))
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{moment:breeze,rate:{value:0},fade:{value:1},pixel:{value:1}},
 vertexShader:`uniform float moment,pixel,rate;
 attribute vec4 traits;varying float strength,detail;varying vec2 spin;
 void main(){
  float phase=position.y*89.+traits.x*61.;
  float speed=.85+traits.y*1.19;
  vec3 d=mix(vec3(30.,22.,30.),vec3(13.,13.,13.),traits.w);
  float sway=moment*(.78+traits.z*.56)+phase;
  vec3 wind=vec3(.36*moment+.36*sin(sway)+.95*sin(moment*.41),-moment*speed+.085*sin(sway*1.2),.37*cos(sway*.75)+.37*sin(moment*.53));
  vec3 off=mod(position*d+wind-cameraPosition,d)-d*.5;
  vec4 eye=viewMatrix*vec4(cameraPosition+off,1.);
  gl_Position=projectionMatrix*eye;
  float radius=.015+.029*traits.z+.009*traits.w;
  gl_PointSize=clamp(pixel*radius/max(.48,-eye.z),1.35,21.);
  float edge=1.-smoothstep(.35,.5,length(off/d));
  float onset=smoothstep(.87*traits.x,.87*traits.x+.13,rate);
  strength=edge*onset*smoothstep(.44,1.7,-eye.z)*(.63+.35*traits.z);
  float angle=phase+(.52-traits.y)*1.7*moment;
  spin=vec2(cos(angle),sin(angle));detail=smoothstep(5.,12.,gl_PointSize);
 }`,
 fragmentShader:`uniform float fade;varying float strength,detail;varying vec2 spin;
 void main(){
  vec2 p=gl_PointCoord-.5;
  float r=length(p);
  if(r>.5||strength<.005)discard;
  float soft=1.-smoothstep(.08,.5,r);
  // Fold into a 30 degree sector, then trace the main stem and two branches.
  vec2 q=abs(mat2(spin.x,spin.y,-spin.y,spin.x)*p);
  if(q.y>q.x*.57735)q=vec2(dot(q,vec2(.5,.866025)),abs(dot(q,vec2(-.866025,.5))));
  float arms=min(q.y,abs(q.x-q.y-.195)*.7071+max(0.,q.y-.126));
  float ice=(1.-smoothstep(.023,.085,arms))*(1.-smoothstep(.36,.49,r));
  float alpha=mix(soft,.26*soft+.80*ice,detail);
  gl_FragColor=vec4(mix(vec3(.79,.88,.99),vec3(1.),min(1.,alpha*1.8)),strength*alpha*fade);
 }`})
 let f=new T.Points(geo,m);f.frustumCulled=false;f.renderOrder=4;scene.add(f);return f
})()
function winterDraw(menu,dt){
 placeDrifts(menu,dt)
 plowRig.visible=plowing&&!menu
 if(plowRig.visible)buildPlow()
 snowfall.visible=flakeRate>.0001
 uploadSnow()
 if(!snowfall.visible)return
 snowfall.geometry.setDrawRange(0,quality?17300:9900)
 const u=snowfall.material.uniforms
 u.rate.value=flakeRate;u.fade.value=.98-night*.36
 u.pixel.value=innerHeight*min(devicePixelRatio,1.24)
}
// Two fans of loose powder leave the ends of the blade, then fall under gravity.
const powderTrail=(()=>{
 const n=290,geo=new T.BufferGeometry(),origin=new Float32Array(n*3),motion=new Float32Array(n*3),fired=new Float32Array(n)
 fired.fill(-100)
 let head=0
 const launch=new T.BufferAttribute(origin,3),velocity=new T.BufferAttribute(motion,3),birth=new T.BufferAttribute(fired,1)
 geo.setAttribute('position',launch);geo.setAttribute('velocity',velocity);geo.setAttribute('birth',birth)
 let points=new T.Points(geo,new T.ShaderMaterial({
 uniforms:{t:breeze,light:{value:1}},transparent:true,depthWrite:false,
 vertexShader:`uniform float t;attribute float birth;attribute vec3 velocity;varying float alpha;
 void main(){
  float age=clamp(t-birth,0.,.68);
  vec3 p=position+velocity*age;p.y-=4.905*age*age;
  vec4 v=viewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*v;
  gl_PointSize=clamp((54.+age*120.)/max(-v.z,1.),1.,24.);
  alpha=1.-smoothstep(.12,.63,age);
 }`,fragmentShader:`uniform float light;varying float alpha;
 void main(){gl_FragColor=vec4(vec3(.88,.95,1.)*light,.79*alpha*(1.-smoothstep(.09,.5,length(gl_PointCoord-.5))));}`
 }))
 scene.add(points);points.frustumCulled=false
 return function(menu,dt){
  points.visible=plowing&&!menu
  if(!points.visible||mode!=='play'||speed<.7||snowLoad<.03)return
  let sn=sin(yaw),cs=cos(yaw),d=bladeZ(unit)-.11
  for(let i=0;i<min(24,Math.round(snowLoad*dt*480));i++){
   let j=(head&1)?1:-1,side=(plowSpan(unit)*.5-.035-Math.random()*.46)*j
   let x=mower.position.x+sn*d+cs*side,z=mower.position.z+cs*d-sn*side
   let s=j*(.7+Math.random()*2.12),v=speed*(.24+Math.random()*.71)
   launch.setXYZ(head,x,altitude(x,z)+.23+Math.random()*.33,z)
   velocity.setXYZ(head,cs*s-sn*v,.37+Math.random()*2.41,-sn*s-cs*v)
   birth.setX(head,clock);head=(head+1)%n
  }
  points.material.uniforms.light.value=1-night*.56
  launch.needsUpdate=velocity.needsUpdate=birth.needsUpdate=true
 }
})()
