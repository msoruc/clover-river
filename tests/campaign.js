const THREE=require('../vendor/three.js'),assert=require('assert')
const ctx=new Proxy({},{get:(t,p)=>p==='createImageData'?((w,h)=>({data:new Uint8ClampedArray(w*h*4)})):(p==='createRadialGradient'||p==='createLinearGradient')?()=>({addColorStop(){}}):()=>{}}),el={getContext:()=>ctx,style:{},setAttribute(k,v){this[k]=v},focus(){},replaceChildren(){},appendChild(){}}
let dom={}
Object.assign(global,{window:global,requestAnimationFrame(){},THREE,document:{getElementById:x=>dom[x]??={...el},createElement:()=>({...el}),body:{prepend(){}}},innerWidth:1120,innerHeight:700,devicePixelRatio:1})
let code=require('fs').readFileSync(__dirname+'/../dist/game.js','utf8')
code=code.replace(/new T.WebGLRenderer\(.*\)/,'{shadowMap:{},setPixelRatio(){},setSize(){},setRenderTarget(){},render(){}}').replace("requestAnimationFrame(frame)\n","")
const mem={};global.localStorage={setItem:(k,v)=>mem[k]=v,getItem:k=>mem[k]||null}
require('./trees.js')(code)
require('./operator.js')(code)
require('./wheels.js')(code)
eval(code+`
assert.deepStrictEqual(owned,[0,6]);assert.equal(cash,2000);assert.equal(unit,0);assert.equal(cargo,0)
assert($('starsTotal').innerHTML.includes('$2,000'))
assert.equal(stage,0)
assert.equal(count,0)
assert(!clearPose(24,30,0))
assert(clearPose(homeX,homeZ,0))
assert.equal(zoneSize.length,14)
assert(zoneSize.slice(0,7).every((v,i)=>v>0&&(!i||v>zoneSize[i-1])))
assert.equal(new Set(yards).size,14)
assert.equal(new Set(motors.map(m=>m.sample)).size,10)
{
 const starts=[]
 const param=()=>({setTargetAtTime(v){this.target=v}})
 const node=()=>({gain:param(),playbackRate:param(),frequency:param(),Q:param(),connect(){},start(){starts.push(this.loopStart)}})
 audio={currentTime:0,createBufferSource:node,createGain:node,createBiquadFilter:node}
 buffers.pushIdle={duration:9};buffers.pushWork={duration:6}
 const rack=createMachine(6,false)
 assert.deepEqual(starts,[2.38,0])
 rev(rack,1,1,false,1);assert.equal(rack.tracks.load.level.gain.target,0)
 audio.currentTime=2.5
 rev(rack,.8,0,false,1);const cruise=rack.tracks.load.level.gain.target
 rev(rack,.8,1,false,1);assert(rack.tracks.load.level.gain.target>cruise)
 assert(rack.tracks.load.source.playbackRate.target<1)
 assert.equal(starts.length,2)
 delete buffers.pushIdle;delete buffers.pushWork;audio=undefined
 console.log('One-shot ignition, load and idle loops passed')
}
state('play')
for(let key of 'wasd'){
 let prevented=0,e={key,preventDefault(){prevented++}}
 onkeydown(e);assert(keys[key])
 onkeydown({...e,repeat:true});onkeyup(e)
 assert(!keys[key]);assert.equal(prevented,3)
}
toggleDash();assert.equal($('hud').className,'minimal');toggleDash();assert(!$('hud').className)
keys.w=true;for(let i=0;i<60;i++)step(1/60)
assert(count>0&&mower.position.z<homeZ)
assert(done.slice(1).every(n=>!n))
keys={};speed=0;let first=count
finishPlot();refield();assert.equal(count,first)
nextPatch();assert(waypoint&&area(...waypoint)===0)
setClimate(1)
for(let i=0;i<4000;i++)step(.06)
assert.equal(first,count);assert.equal(0,mow());persist()
assert(!saveFail)
console.log('Driving keys, HUD, permanent cut after 240 seconds, active area and nearest patch passed',count)
// Spend part of the starting cash before reloading this profile.
assert(buy(1,'cash'));assert.equal(cash,2000-priceCash(0,1,0))
`)
const previousSaves=[]
eval(code+`
assert.equal(up[1],1);assert.equal(cash,2000-priceCash(0,1,0))
console.log('New player cash and saved purchase passed')
assert.equal(count,done[0]);assert(count>0);assert.equal(0,mow())
assert.equal(saved.stage,0);assert.deepEqual(saved.owned,owned)
state('play')
`)
const layoutNames=new Set()
let formerWinner
const tab={}
global.sessionStorage={getItem:k=>tab[k]??null,removeItem:k=>delete tab[k],setItem:(k,v)=>tab[k]=String(v)}
const autoCode=code.replace('function playEngine(fresh=false){','function playEngine(fresh=false){return;')
for(let destinationIndex=6;destinationIndex<=13;destinationIndex++)eval(autoCode+`
if(destinationIndex===6)state('play')
else{
 assert.equal(mode,'play');assert.equal(stage,destinationIndex);assert.equal(tour,stage-6)
 assert(!won);assert.equal(count,0);assert(zoneSize[stage]>100000)
 assert.equal($('nextField').textContent,yards[stage])
 assert(clearPose(mower.position.x,mower.position.z,yaw))
 assert.equal(up[1],1);assert(owned.includes(6))
 layoutNames.add(layout.plinths[0][4])
 for(const [x,z] of prizes)assert(landOpen(x,z)&&clearPose(x,z,0,footprint(6,0,false)))
 showMap()
}
for(let s=destinationIndex===6?0:stage;s<=destinationIndex;s++){
 assert.equal(stage,s)
 assert(!won)
 assert(done.slice(s+1).every(n=>n===0))
 nextPatch();assert(waypoint&&area(...waypoint)===s)
 // Stop one cell below the cutoff, then let the deck cross it in an actual simulation step.
 const threshold=Math.ceil(zoneSize[s]*95/100)
 assert.equal(cutTarget(s),threshold)
 for(let i=0;i<mask.length && done[s]<threshold-1;i++){
  if(parcels[i]!==s||mask[i]!==255)continue
  cutCell(i);bits[i>>3]|=1<<(i&7);done[s]++;count++
 }
 const before=cash,stars=earned
 finishPlot();hud()
 assert.equal(stage,s);assert(!won);assert.equal(cash,before);assert.equal(earned,stars)
 assert.equal(percent(s),94);assert.equal($('goal').textContent,'1 m² left')
 if(s===0){
  persist()
  const campaign=JSON.parse(mem.cr2campaign1),cut=Buffer.from(campaign.bits,'base64')
  let n=done[s],id=0
  for(const percentCut of [95,97,99]){
   for(;n<Math.ceil(zoneSize[s]*percentCut/100);id++){
    if(parcels[id]!==s||mask[id]!==255)continue
    cut[id>>3]|=1<<(id&7);n++
   }
   // A returning player with an empty wallet also keeps their saved balance.
   previousSaves.push([percentCut,{...campaign,cash:percentCut===95?0:campaign.cash,bits:cut.toString('base64')}])
  }
 }
 nextPatch()
 mower.position.set(waypoint[0],0,waypoint[1])
 step(.016)
 assert.equal(done[s],zoneSize[s])
 assert(done.slice(s+1).every(n=>n===0))
 finishPlot() // a second check must never pay twice
 assert.equal(cash,before+plots[s][5]);assert.equal(earned,stars+2)
 if(s>=6&&s<lastStage){
  assert(switchingField);assert.equal(mode,'transfer')
  const next=JSON.parse(mem.cr2campaign1)
  assert.equal(next.stage,s+1);assert(!next.bits);assert(!next.won)
  assert.equal(next.earned,earned);assert.equal(next.cash,cash);assert.equal(next.cargo,cargo)
  if(s===6)formerWinner={...next,stage:6,won:true,owned:[0],bits:Buffer.from(bits).toString('base64')}
  onpagehide();persist();assert.equal(JSON.parse(mem.cr2campaign1).stage,s+1)
  console.log('Departing',yards[s],zoneSize[s],'cells')
  continue
 }
 assert.equal(stage,min(lastStage,s+1))
 assert.equal(won,s===lastStage)
 assert.equal(JSON.parse(mem.cr2campaign1).stage,stage)
 assert.equal(JSON.parse(mem.cr2campaign1).won,won)
 console.log('Cleared',yards[s],zoneSize[s],'cells')
}
if(stage===lastStage){assert.equal(mode,'done');assert.equal(total,count);persist()}
`)
eval(code+`
assert.equal(total,count);assert.equal(stage,lastStage);assert(won)
assert.equal(mow(),0)
let balanceBefore=cash,levelBefore=round
state('play');refield()
const restart=JSON.parse(mem.cr2campaign1)
assert.equal(restart.stage,0);assert(!restart.won);assert(!restart.bits)
assert.equal(restart.cash,balanceBefore);assert.equal(restart.round,levelBefore+1)
`)
assert.equal(layoutNames.size,7)
eval(autoCode+`
assert.equal(stage,0);assert(!tour);assert.equal(count,0);assert.equal(mode,'play')
`)
mem.cr2campaign1=JSON.stringify(formerWinner)
eval(code+`
assert.equal(stage,7);assert(!won);assert.equal(count,0);assert.equal(mode,'home')
assert.equal(cash,formerWinner.cash);assert.equal(earned,formerWinner.earned)
assert.equal(up[1],1);assert.deepEqual(owned,[0,6]);assert.equal(JSON.parse(mem.cr2campaign1).stage,7)
state('play');cargo=0;cash=300000
for(const id of [6,7,8,9]){
 openDealer();preview=id;showOffer();let cost=models[id].cost,before=cash
 assert(purchase());assert.equal(cash,before-cost);assert.equal(unit,id);assert.equal(up,kits[id])
 assert.equal(extraWheels[id].length,id===9?6:4);assert(kits[id].every(x=>x===0))
 state('play');mower.position.set(0,0,10);yaw=0;keys={w:true}
 let previous=count
 for(let t=0;t<50;t++)step(.016)
 assert(count>previous);assert.equal(wings.length,walking(id)?0:2);assert(clearPose(mower.position.x,mower.position.z,yaw))
 if(walking(id)){
  poseWalker(false);assert(gait.amount>.5);assert(speed<=maxSp());assert(!toggleWidth())
  assert(keeper.joints['Boot.R'].getWorldPosition(new THREE.Vector3()).distanceTo(keeper.joints['Boot.L'].getWorldPosition(new THREE.Vector3()))>.25)
 }else assert(toggleWidth())
 cargo=0
}
console.log('Saved champion migration and four new machines passed')
console.log('Victory reload and voluntary new campaign passed')
`)

// An older save may be anywhere in the former manual cleanup range.
for(const [percentCut,prior] of previousSaves){
 mem.cr2campaign1=JSON.stringify(prior)
 eval(code+`
 assert.equal(stage,1);assert.equal(done[0],zoneSize[0]);assert.equal(done[1],0)
 assert.equal(cash,prior.cash+600);assert.equal(earned,prior.earned+2);assert.equal(cargo,prior.cargo)
 assert.equal($('nextField').textContent,'Apple Row')
 `)
 const advanced=JSON.parse(mem.cr2campaign1)
 assert.equal(advanced.stage,1);assert.equal(advanced.cash,prior.cash+600)
 console.log('Automatically advanced saved village at',percentCut+'%')
}

// Run the same built game in a new document for each field switch.
require('./free-play.js')(code,mem)
