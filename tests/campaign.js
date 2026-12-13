const THREE=require('../vendor/three.js'),assert=require('assert')
const ctx=new Proxy({},{get:(t,p)=>p==='createImageData'?((w,h)=>({data:new Uint8ClampedArray(w*h*4)})):(p==='createRadialGradient'||p==='createLinearGradient')?()=>({addColorStop(){}}):()=>{}}),el={getContext:()=>ctx,style:{},setAttribute(k,v){this[k]=v},focus(){},replaceChildren(){},appendChild(){}}
let dom={}
Object.assign(global,{window:global,requestAnimationFrame(){},THREE,document:{getElementById:x=>dom[x]??={...el},createElement:()=>({...el}),body:{prepend(){}}},innerWidth:1120,innerHeight:700,devicePixelRatio:1})
let code=require('fs').readFileSync(__dirname+'/../dist/game.js','utf8')
code=code.replace(/new T.WebGLRenderer\(.*\)/,'{shadowMap:{},setPixelRatio(){},setSize(){},setRenderTarget(){},render(){}}').replace("requestAnimationFrame(frame)\n","")
const mem={};global.localStorage={setItem:(k,v)=>mem[k]=v,getItem:k=>mem[k]||null}
eval(code+`
assert.deepStrictEqual(owned,[0]);assert.equal(cash,2000);assert.equal(unit,0);assert.equal(cargo,0)
assert($('starsTotal').innerHTML.includes('$2,000'))
assert.equal(stage,0)
assert.equal(count,0)
assert(!clearPose(24,30,0))
assert(clearPose(homeX,homeZ,0))
assert.equal(zoneSize.length,7)
assert(zoneSize.every((v,i)=>v>0&&(!i||v>zoneSize[i-1])))
assert.equal(new Set(yards).size,7)
assert.equal(new Set(motors.map(m=>m.sample)).size,6)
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
for(let s=0;s<=lastStage;s++){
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
 assert.equal(stage,min(lastStage,s+1))
 assert.equal(won,s===lastStage)
 assert.equal(JSON.parse(mem.cr2campaign1).stage,stage)
 assert.equal(JSON.parse(mem.cr2campaign1).won,won)
 console.log('Cleared',yards[s],zoneSize[s],'cells')
}
assert.equal(mode,'done');assert.equal(total,count);persist()
`)
eval(code+`
assert.equal(total,count);assert.equal(stage,lastStage);assert(won)
assert.equal(mow(),0)
let balanceBefore=cash,levelBefore=round
state('play');refield()
assert.equal(stage,0);assert(!won);assert.equal(count,0)
assert.equal(cash,balanceBefore);assert.equal(round,levelBefore+1)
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
