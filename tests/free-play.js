const assert=require('assert')
module.exports=function testFreePlay(source,mem){
 const tab={}
 global.sessionStorage={
  setItem:(k,v)=>tab[k]=String(v),getItem:k=>tab[k]??null,removeItem:k=>delete tab[k]
 }
 // Audio is exercised in the packaged builds. The headless DOM has no Web Audio device.
 const code=source.replace('function playEngine(fresh=false){','function playEngine(fresh=false){return;')
 const campaignBefore=mem.cr2campaign1
 let referenceScenery,allTurf,mowedCells,prizeIndex
 eval(code+`
  assert(!freePlay);assert.equal(mode,'home')
  referenceScenery=JSON.stringify([obstacles,buildings,depots,prizes,barriers])
  allTurf=total
  $('freeDoor').onclick();assert.equal(mode,'setup')
  let lowerLayout=fieldLayout(0)
  for(let pct=1;pct<=100;pct++){
   const upperLayout=fieldLayout(pct)
   for(let key of Object.keys(valley)){
    if(!Array.isArray(valley[key]))continue
    assert.equal(upperLayout[key].length,Math.round(valley[key].length*pct/100))
    assert(lowerLayout[key].every(o=>upperLayout[key].includes(o)))
   }
   lowerLayout=upperLayout
  }
  $('preset0').onclick();assert.equal($('assetValue').textContent,'0%')
  $('launchField').onclick()
 `)
 assert.equal(tab.cr2launch,'0')
 eval(code+`
  assert(freePlay);assert.equal(mode,'play');assert.equal(density,0);assert.equal(owned.length,6)
  assert.equal(stage,lastStage);assert.equal(total,N*Z);assert.equal(count,0)
  assert(mask.every(v=>v===255));assert(!hasRiver&&!water.visible&&!cordon)
  for(const a of [obstacles,barriers,buildings,prizes,depots,sites,world.children,decor.children,obstacleMeshes])assert(!a.length)
  assert.equal(blossoms.count,0)
  for(let [x,z] of [[15,0],[0,19],[-15,13],[-13,23],[124,-108]]){
   assert(clearPose(x,z,0));mower.position.set(x,0,z);assert(mow()>0)
  }
  const oldMoney=cash
  collectGrass(capacity()*36)
  assert(cash>oldMoney);assert.equal(cargo,0);tradeHud()
  state('pause');assert(!$('editField').hidden)
  for(const id of sections){
   $('tab-'+id).onclick()
   assert(sections.every(p=>$(p).hidden===(p!==id)))
  }
  mowedCells=count
  $('refresh').onclick();$('noReset').onclick();assert.equal(count,mowedCells)
  $('editField').onclick();$('assetRange').oninput({target:{value:'37'}});enterField()
 `)
 assert.equal(tab.cr2launch,'37')
 eval(code+`
  assert.equal(density,37);assert(!hasRiver);assert.equal(cash,2000+capacity())
  assert(count>0&&count<=mowedCells);assert(obstacles.length>0);assert(obstacles.length<valley.obstacles.length)
  assert.equal(decor.children.length,obstacles.length)
  for(const [x,z] of obstacles)assert(!clearPose(x,z,0))
  prizeIndex=prizeIDs[0];collected.add(prizeIndex)
  mower.position.set(16,0,0);assert(clearPose(16,0,0))
  state('pause');openSetup();$('preset100').onclick();enterField()
 `)
 eval(code+`
  assert(freePlay&&hasRiver&&water.visible);assert.equal(density,100)
  assert.equal(JSON.stringify([obstacles,buildings,depots,prizes,barriers]),referenceScenery)
  assert.equal(total,allTurf);assert(collected.has(prizeIndex))
  assert(clearPose(mower.position.x,mower.position.z,yaw));assert(!clearPose(16,0,0))
  const oldTotal=done[stage];done[stage]=zoneSize[stage];finishPlot()
  assert(!won);assert.equal(mode,'play');done[stage]=oldTotal
  state('pause');$('refresh').onclick();$('yesReset').onclick()
  assert.equal(count,0);assert.equal(collected.size,0);assert.equal(total,allTurf)
  state('pause');$('leave').onclick()
 `)
 assert.equal(tab.cr2launch,undefined);assert.equal(mem.cr2campaign1,campaignBefore)
 assert.equal(JSON.parse(mem.cr2free1).density,100)
 eval(code+`
  assert(!freePlay);assert.equal(mode,'home');assert.equal(stage,JSON.parse(campaignBefore).stage)
  $('freeDoor').onclick();assert.equal($('assetRange').value,100)
  $('cancelField').onclick();assert.equal(mode,'home')
 `)
 console.log('Free Play layouts, mowing, markets, save isolation, settings and reset passed')
}
