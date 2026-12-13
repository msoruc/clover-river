const weatherList=['Auto','Clear','Overcast','Rain','Fog','Storm','Snow'],fronts=[1,2,3,4,1,1,2,5,3,2,1,4,6,6,2,1]
let climate=saved?.climate??legacy.climate??0
// Keep the forecast, precipitation and lying snow on separate clocks.
// A pre-v6 save resumes in its original forecast slot, including a half-finished snow day.
const skyStates=[[0,0,0,0],[0,0,0,0],[.69,0,.11,0],[.93,.63,.19,0],[.78,0,1,0],[1,1,.43,0],[.84,0,.216,1]]
const oldSky=(saved||legacy).weather,frontLength=120
let frontIndex=oldSky?.frontIndex??Math.floor(elapsed/60)%fronts.length
let frontAge=oldSky?.frontAge??(elapsed%60)*frontLength/60
const currentWeather=()=>climate||fronts[frontIndex]
let goal=currentWeather(),fromSky=oldSky?.fromSky||skyStates[goal]
let blendTime=oldSky?.blendTime??0,blendLength=oldSky?.blendLength??0
let [cloudiness,rainfall,mist,flakeRate]=fromSky,rainGroup=group(scene),streaks,splash
let snowDepth=oldSky?.depth??(goal===6?1:0),coldHold=oldSky?.coldHold??0
function saveWeather(){
 return {puddles,frontIndex,frontAge,fromSky,blendTime,blendLength,depth:snowDepth,coldHold}
}
function blendWeather(){
 const end=skyStates[goal],t=blendLength?smoothStep(0,blendLength,blendTime):1
 cloudiness=fromSky[0]+(end[0]-fromSky[0])*t
 rainfall=fromSky[1]+(end[1]-fromSky[1])*t
 mist=fromSky[2]+(end[2]-fromSky[2])*t
 flakeRate=fromSky[3]+(end[3]-fromSky[3])*t
}
blendWeather()
let puddles=oldSky?.puddles??rainfall
function planWeather(seconds){
 if(goal===currentWeather())return
 fromSky=[cloudiness,rainfall,mist,flakeRate]
 goal=currentWeather();blendTime=0;blendLength=seconds
}
function advanceWeather(dt,preview=false){
 if(!preview&&!climate){
  frontAge+=dt
  if(frontAge>=frontLength){
   frontAge-=frontLength;frontIndex=(frontIndex+1)%fronts.length
   planWeather(30)
  }
 }
 if(blendTime<blendLength){
  blendTime=min(blendLength,blendTime+dt);blendWeather()
 }
 if(preview)return
 // Humid soil fills quickly. Open water drains slowly after the shower.
 const target=rainfall>.01?Math.sqrt(rainfall):0
 puddles+=clamp(target-puddles,-dt*(1-night*.42)/62,dt/12)
 if(flakeRate>0){
  snowDepth=min(1,snowDepth+flakeRate*dt/40)
  coldHold=snowDepth<.005?0:30
 }else if(coldHold>0)coldHold=max(0,coldHold-dt)
 else if(snowDepth>0)snowDepth=max(0,snowDepth-dt*(1+.6*rainfall)*(1-.55*night)/100)
 syncSnow();thaw(dt)
}
function weatherName(){
 let name=weatherList[goal]
 if(goal===6&&flakeRate<.62)name='Flurries'
 else if(goal!==6&&flakeRate>.04)name='Snow easing'
 else if(goal===5&&rainfall<.75)name='Storm ahead'
 else if(goal===3&&rainfall<.42)name='Light rain'
 else if(goal!==5&&goal!==3&&rainfall>.09)name='Rain easing'
 else if(goal===1&&cloudiness>.19)name='Clearing'
 return name+(climate?'':'  ·  Auto')
}
function setClimate(n){
 climate=n;planWeather(12);syncSnow();$('weather').value=n;persist()
 message(goal===6?'Snow   ·   X   Switch between plow and mower':'Weather   ·   '+weatherList[n]+'   ·   Y to change')
}
$('weather').onchange=e=>{setClimate(Number(e.target.value));e.target.blur()}
function updateWeather(dt){
 let u=sky.material.uniforms,wet=rainfall
 rainGroup.visible=wet>.0005;wetU.filled.value=puddles;finishWet.value=max(wet,puddles*.79);gust.value=1+wet*1.25

 u.cloud.value=cloudiness
 u.hi.value.lerp(tempColor.set(0x83949e).multiplyScalar((1-night*.9)*(1-.53*wet)),cloudiness)
 u.lo.value.lerp(tempColor.set(0xccd5d6).multiplyScalar((1-night*.86)*(1-.44*wet)),cloudiness)
 sun.intensity*=1-cloudiness*.84
 hemi.intensity*=1+cloudiness*.32-wet*.33
 hemi.groundColor.lerp(tempColor.set(0xbac1bc),cloudiness*.7)
 scene.fog.color.copy(u.lo.value)
 scene.fog.density+=.059*mist+.012*wet
 lampMat.emissiveIntensity+=.58*mist+.44*wet
 const winterLight=max(flakeRate,.52*snowDepth)
 hemi.intensity*=1+.03*winterLight;sun.intensity*=1+.65*winterLight
 hemi.groundColor.lerp(tempColor.set(0xb3cedd),.5*winterLight)
 scene.fog.color.lerp(tempColor.set(0xbcd2e6).multiplyScalar(1-night*.87),.4*winterLight)
 if(wet>.1||flakeRate>.08)butterflies.visible=bugs.visible=false
 lakeU.rain.value=wet;lakeU.haze.value=scene.fog.density
}
