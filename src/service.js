// Each machine keeps its own three part conditions. Old saves start freshly serviced.
const systems=['Drive','Cutting deck','Boost system']
const fleetHealth=models.map((m,id)=>systems.map((_,j)=>{
 let n=(saved||legacy).condition?.[id]?.[j]
 return Number.isFinite(n)?clamp(n,0,100):100
}))
const hp=(i,id=unit)=>fleetHealth[id][i]
const grade=(id=unit)=>freePlay?showHp(Math.min(...fleetHealth[id])):Math.ceil(Math.min(...fleetHealth[id]))
const freeHit=pct=>pct/20
const showHp=n=>freePlay?Math.round(n*100)/100:n===0?0:n<99.999?clamp(Math.ceil(n),1,100):100
const conditionColor=n=>n<26?'#ff9080':n<55?'#ffcb76':'#c9ed8a'
const priceRepair=(j,id=unit)=>Math.ceil((100-showHp(hp(j,id)))*[3.4,2.6,1.8][j]*(1+Math.sqrt(models[id].cost/26000)))
const repairTotal=()=>priceRepair(0)+priceRepair(1)+priceRepair(2)
const limping=()=>hp(0)<45||hp(1)<35||hp(2)<30
let lastImpact=-10,serviceFlash=0
function conditionHud(){
 let val=showHp(Math.min(...fleetHealth[unit]))
 $('healthPct').textContent=val+'%'
 $('healthFill').style.width=val+'%';$('healthFill').style.background=conditionColor(val)
 $('healthPct').style.color=conditionColor(val)
 $('maintLabel').textContent=hp(1)===0?'Deck stopped':limping()?'Service due':'Condition'
}
function damage(j,loss){
 let before=hp(j)
 if(before<=0||loss<=0)return
 fleetHealth[unit][j]=max(0,freePlay?Math.round((before-loss)*100)/100:before-loss)
 if(before>=30&&hp(j)<30||hp(j)===0){
  message(systems[j]+(hp(j)===0?' failed':' needs service')+'   ·   H   Repair')
  dirty=true
 }
}
function impact(v){
 if(mode!=='play'||v<=0)return
 if(!freePlay&&(v<3.9||elapsed-lastImpact<1.65))return
 const severity=freePlay?freeHit(density):min(5,clamp((v-3.65)*1.53,1,25)*.65)
 if(!severity)return
 lastImpact=elapsed
 if(freePlay){
  // Keep the lowest part (the displayed condition) in step with the chosen rate.
  for(let j=0;j<3;j++)damage(j,severity)
 }else{
  damage(0,severity*.64);damage(1,severity);damage(2,severity*.43)
 }
 dirty=true;serviceFlash=.27
 if(audio&&buffers.bump){
  const src=audio.createBufferSource()
  src.buffer=buffers.bump;src.playbackRate.value=1.04-severity*.005
  src.connect(bus(engineGain,.29+severity*.024));src.start()
 }
 message((hp(1)<=0?'Deck stopped':freePlay?'Impact   ·   −'+severity+'%   ·   Condition '+grade()+'%':('Impact   ·   Deck '+showHp(hp(1))+'%'))+'   ·   H   Repair')
}
function wearParts(d,n,dt){
 if(freePlay)return
 if(d>.0001){
  damage(0,d*(boosting?.0055:.0024))
  if(boosting)damage(2,dt*.21)
 }
 if(n>0)damage(1,n*.000112/Math.sqrt(width(unit)/3))
}
function enterService(){
 state('workshop');selectEquipment(3)
}
function servicePanel(note){
 $('serviceRows').replaceChildren()
 for(let j=0;j<3;j++){
  let n=hp(j),cost=priceRepair(j),v=showHp(n)
  let line=document.createElement('div');line.className='serviceRow'
  let effects=[n<45?'Reduced driving speed':'Powers the wheels',n===0?'Cutting stopped':n<35?'Reduced grass yield':'Cuts and collects grass',n<10?'Boost unavailable':n<30?'Slower recharge':'Powers the turbo']
  line.innerHTML='<div><div class="flex between"><b>'+systems[j]+'</b><b style="color:'+conditionColor(n)+'">'+v+'%</b></div><div class="track"><div style="width:'+v+'%;background:'+conditionColor(n)+'"></div></div><small>'+effects[j]+'</small></div>'
  let b=document.createElement('button');b.disabled=cost===0||cash<cost;b.className='repair'
  b.textContent=cost?'Repair  '+money(cost):'Ready'
  b.onclick=()=>repair(j);line.appendChild(b);$('serviceRows').appendChild(line)
 }
 let total=repairTotal()
 $('allParts').textContent=total?'Repair all  ·  '+money(total):'Fully serviced'
 $('allParts').disabled=!total||total>cash
 $('patchKit').hidden=!fleetHealth[unit].some((v,j)=>v<30&&priceRepair(j)>cash)
 $('gearHint').textContent=note||(!$('patchKit').hidden?'A free patch restores critical parts to 30% so you can keep earning.':total>cash?'Sell clippings at a market to pay for repairs.':freePlay?(density?'Each collision costs '+freeHit(density)+'% condition. Driving and mowing cause no wear.':'No damage or wear on grass-only fields.'):'Hard hits cause damage. Driving, cutting and boosting wear parts over time.')
}
function repair(j){
 if(mode!=='workshop'||equipmentTab!==3||!owned.includes(unit))return false
 const parts=j===-1?[0,1,2]:Number.isInteger(j)&&j>=0&&j<3?[j]:[]
 const price=parts.reduce((v,i)=>v+priceRepair(i),0)
 if(!price||cash<price)return false
 cash-=price;parts.forEach(i=>fleetHealth[unit][i]=100)
 persist();chime(742);workshop((j===-1?'Full service':systems[j]+' repaired')+'   ·   Paid '+money(price))
 return true
}
function patchMachine(){
 if(mode!=='workshop'||equipmentTab!==3||!owned.includes(unit))return false
 let patched=false
 fleetHealth[unit].forEach((v,j)=>{if(v<30&&priceRepair(j)>cash){fleetHealth[unit][j]=30;patched=true}})
 if(!patched)return false
 persist();workshop('Field patch fitted. Sell grass to finish repairs.');return true
}
$('shopService').onclick=()=>selectEquipment(3)
$('checkup').onclick=enterService
$('allParts').onclick=()=>repair(-1)
$('patchKit').onclick=patchMachine
