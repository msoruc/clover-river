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
   assert.equal(freeHit(pct),pct/20)
   for(let key of Object.keys(valley)){
    if(!Array.isArray(valley[key]))continue
    assert.equal(upperLayout[key].length,Math.round(valley[key].length*pct/100))
    assert(lowerLayout[key].every(o=>upperLayout[key].includes(o)))
   }
   lowerLayout=upperLayout
  }
  $('preset50').onclick();assert.equal($('damageRate').textContent,'2.5% damage per hit')
  $('preset100').onclick();assert.equal($('damageRate').textContent,'5% damage per hit')
  $('preset0').onclick();assert.equal($('damageRate').textContent,'0% damage per hit')
  assert.equal($('assetValue').textContent,'0%')
  $('launchField').onclick()
 `)
 assert.equal(tab.cr2launch,'0')
 eval(code+`
  assert(freePlay);assert.equal(mode,'play');assert.equal(density,0);assert.equal(owned.length,10)
  assert.equal(stage,lastStage);assert.equal(total,N*Z);assert.equal(count,0)
  assert(mask.every(v=>v===255));assert(!hasRiver&&!water.visible&&!cordon)
  for(const a of [obstacles,barriers,buildings,prizes,depots,sites,world.children,decor.children,obstacleMeshes])assert(!a.length)
  assert.equal(blossoms.count,0)
  impact(10);wearParts(200,40000,15);assert.deepStrictEqual(fleetHealth[unit],[100,100,100])
  assert.equal(repairTotal(),0);assert.equal(serviceFlash,0)
  for(let [x,z] of [[15,0],[0,19],[-15,13],[-13,23],[124,-108]]){
   assert(clearPose(x,z,0));mower.position.set(x,0,z);assert(mow()>0)
  }
  const oldMoney=cash
  collectGrass(capacity()*36)
  assert(cash>oldMoney);assert.equal(cargo,0);tradeHud()
  state('pause');assert(!$('editField').hidden)
  // Model the native details elements in the headless menu.
  const groups=Array.from({length:5},()=>({open:false,scrollIntoView(){this.scrolled=true}}))
  $('credit').querySelectorAll=selector=>{assert.equal(selector,'details');return groups}
  for(const id of sections){
   $('tab-'+id).onclick()
   assert(sections.every(p=>$(p).hidden===(p!==id)))
  }
  groups[2].open=true;groups[2].ontoggle();assert(groups[2].scrolled)
  $('credit').scrollTop=120
  $('tab-worldPanel').onclick();$('tab-credit').onclick()
  assert.equal($('credit').scrollTop,0);assert(groups.every(g=>!g.open))
  mowedCells=count
  $('refresh').onclick();$('noReset').onclick();assert.equal(count,mowedCells)
  $('editField').onclick();$('assetRange').oninput({target:{value:'37'}});enterField()
 `)
 assert.equal(tab.cr2launch,'37')
 eval(code+`
  assert.equal(density,37);assert(!hasRiver);assert.equal(cash,2000+capacity())
  assert(count>0&&count<=mowedCells);assert(obstacles.length>0);assert(obstacles.length<valley.obstacles.length)
  assert.equal(decor.children.length,obstacles.length)
  impact(2);wearParts(10,900,4);conditionHud()
  assert.equal(grade(),98.15);assert.equal($('healthPct').textContent,'98.15%')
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
  assert.equal(grade(),98.15)
  fleetHealth[unit].fill(100)
  assert(clearPose(20,9,0));mower.position.set(20,0,9);yaw=0;speed=3
  moveSafe(0,2);assert.equal(grade(),95)
  elapsed+=3;speed=10;moveSafe(0,1);assert.equal(grade(),95)
  speed=-2;moveSafe(0,-1);assert.equal(grade(),95);speed=9;moveSafe(0,2);assert.equal(grade(),90)
  state('workshop');selectEquipment(3);assert(repair(-1));assert.equal(grade(),100);state('play')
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
  state('play');fleetHealth[unit].fill(100);impact(3);assert.equal(hp(1),100)
  impact(10);assert.equal(hp(1),95);assert.equal(hp(0),96.8)
  wearParts(10,40,1);assert(hp(1)<95)
 `)
 console.log('Free Play layouts, mowing, markets, save isolation, settings and reset passed')
}
