const THREE=require('../vendor/three.js'),assert=require('assert')
const ctx=new Proxy({},{get:(t,p)=>p==='createImageData'?((w,h)=>({data:new Uint8ClampedArray(w*h*4)})):(p==='createRadialGradient'||p==='createLinearGradient')?()=>({addColorStop(){}}):()=>{}}),el={getContext:()=>ctx,style:{},replaceChildren(){},appendChild(){}}
let dom={}
Object.assign(global,{window:global,requestAnimationFrame(){},THREE,document:{getElementById:x=>dom[x]??={...el},createElement:()=>({...el}),body:{prepend(){}}},innerWidth:1120,innerHeight:700,devicePixelRatio:1})
let code=require('fs').readFileSync(__dirname+'/../dist/game.js','utf8')
code=code.replace(/new T.WebGLRenderer\(.*\)/,'{shadowMap:{},setPixelRatio(){},setSize(){},setRenderTarget(){},render(){}}').replace("requestAnimationFrame(frame)\n","")
const mem={};global.localStorage={setItem:(k,v)=>mem[k]=v,getItem:k=>mem[k]||null}
eval(code+`
assert.deepStrictEqual(owned,[0]);assert.equal(cash,0);assert.equal(unit,0);assert.equal(cargo,0)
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
finishEdges();refield();assert.equal(count,first)
nextPatch();assert(waypoint&&area(...waypoint)===0)
setClimate(1)
for(let i=0;i<4000;i++)step(.06)
assert.equal(first,count);assert.equal(0,mow());persist()
assert(!saveFail)
console.log('Driving keys, HUD, permanent cut after 240 seconds, active area and nearest patch passed',count)
`)
eval(code+`
assert.equal(count,done[0]);assert(count>0);assert.equal(0,mow())
assert.equal(saved.stage,0);assert.deepEqual(saved.owned,owned)
state('play')
for(let s=0;s<=lastStage;s++){
 assert.equal(stage,s)
 assert(!won)
 assert(done.slice(s+1).every(n=>n===0))
 nextPatch();assert(waypoint&&area(...waypoint)===s)
 // Seed the cut mask up to the last few percent to exercise the real finishing and unlock paths.
 for(let i=0;i<mask.length && done[s]<zoneSize[s]*.971;i++){
  if(parcels[i]!==stage||mask[i]!==255)continue
  cutCell(i);bits[i>>3]|=1<<(i&7);done[s]++;count++
 }
 assert(canTrim())
 assert.equal(percent(s),97)
 let before=cash,stars=earned
 finishEdges()
 assert.equal(done[s],zoneSize[s]);step(.016)
 assert.equal(cash,before+plots[s][5]);assert.equal(earned,stars+2)
 assert.equal(stage,min(lastStage,s+1))
 assert.equal(won,s===lastStage)
 assert.equal(JSON.parse(mem.cr2campaign1).stage,stage)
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
