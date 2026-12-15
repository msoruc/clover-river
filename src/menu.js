// Both the launcher and the in-game editor preview the same catalog used by physics.
let switchingField=false
const sections=['worldPanel','soundPanel','help','credit']
function menuSection(section){
 for(const id of sections){
  $(id).hidden=id!==section
  $('tab-'+id).setAttribute('aria-pressed',String(id===section))
 }
 if(section==='credit'){
  const pane=$('credit')
  pane.scrollTop=0
  for(const group of pane.querySelectorAll('details')){
   group.open=false
   group.ontoggle=()=>{
    if(group.open)group.scrollIntoView({block:'start',inline:'nearest'})
   }
  }
 }
}
for(const id of sections)$('tab-'+id).onclick=()=>menuSection(id)

function renderMenu(s){
 const end=s==='done',options=s==='options'
 $('weather').value=climate;$('graphics').value=quality;$('cycle').value=cycle
 $('caption').textContent=freePlay?'Free Play   /   '+density+'% assets':'Campaign   /   Stage '+(stage+1)+' of '+plots.length
 $('result').textContent=options?'Settings':end?'Campaign cleared':'Paused'
 $('placeName').textContent=freePlay?(density?'Open valley':'Grass only'):yards[stage]
 $('fieldTime').textContent=labelTime()
 $('machineName').textContent=model().name
 $('cutReadout').textContent=percent(stage)+'% cut'
 $('menuFill').style.width=percent(stage)+'%'
 $('detail').textContent=freePlay?(density?freeHit(density)+'% damage per hit. ':'No damage. ') +(depots.length?'Visit a market to sell grass.':'Sell anywhere with E. Full loads sell automatically.'):
  won?'All fourteen stages cleared. A new campaign keeps your fleet and earnings.':
  'Cut '+clearPercent+'% to advance. Press G to find the nearest patch of uncut grass.'
 $('again').textContent=options?'Back to menu':end?'Explore the fair':'Resume'
 $('leave').hidden=options
 $('refresh').hidden=(!won&&!freePlay)||options
 $('refresh').textContent=freePlay?'Reset grass':'New campaign'
 $('editField').hidden=!freePlay
 $('dawn').hidden=end||options||time>=7&&time<18
 $('pauseShop').hidden=options||end
 $('menuSave').textContent=saveFail?'Save unavailable':freePlay?'Free Play save':'Campaign save'
 $('saveLight').style.background=saveFail?'#ffa576':'#b8ea78'
 closeReset();menuSection('worldPanel')
}
function closeReset(){
 $('confirmReset').hidden=true;$('standardActions').hidden=false
}
$('refresh').onclick=()=>{
 $('askReset').textContent=freePlay?'Regrow all grass and replace the stars? Your mowers and money stay with you.':'Start a new campaign with your current equipment and earnings?'
 $('yesReset').textContent=freePlay?'Reset grass':'Start campaign'
 $('standardActions').hidden=true;$('confirmReset').hidden=false
 $('noReset').focus()
}
$('noReset').onclick=closeReset
$('yesReset').onclick=()=>{closeReset();refield()}
$('pauseShop').onclick=()=>state('workshop')

function previewLayout(pct){
 const plan=fieldLayout(pct)
 const c=$('fieldPreview').getContext('2d')
 c.setTransform(2,0,0,2,2*W,2*H)
 c.fillStyle='#92bd68';c.fillRect(-W,-H,W*2,H*2)
 // Contours locate the six permanent hills, independent of object density.
 for(const [x,z,,r] of valleyPeaks){
  for(let k=5;k>=1;k--){
   c.fillStyle='#fdf1a425';c.strokeStyle='#325f382d';c.lineWidth=1
   c.beginPath();c.ellipse(x,z,r*k*.28,r*k*.24,x,0,2*pi);c.fill();c.stroke()
  }
 }
 if(plan.river){
  c.fillStyle='#edd398';c.fillRect(-2.35,-H,4.7,2*H)
  c.fillStyle='#449ba9';c.fillRect(-W,-6,2*W,12)
  c.fillStyle='#f2cf89'
  for(let x of bridges)c.fillRect(x-7,-6,14,12)
 }
 const plants=plan.obstacles.concat(plan.orchard)
 for(let [x,z,,kind] of plants){
  c.fillStyle=kind==='rock'?'#646a55':kind==='fir'?'#194e40':'#297048'
  c.beginPath();c.arc(x,z,kind==='rock'?2.1:2.8,0,2*pi);c.fill()
 }
 const places=[...plan.cottages,...plan.windmill,...plan.hay,...plan.towers,...plan.flags,...plan.beacons]
 c.fillStyle='#a34b2f'
 for(let [x,z] of places)c.fillRect(x-3,z-3,6,6)
 for(let [x,z] of plan.depots){
  c.fillStyle='#193f30';c.fillRect(x-5,z-10,10,10)
  c.fillStyle='#ffd75f';c.fillRect(x-3,z-8,6,6)
 }
 for(let [x,z] of plan.prizes){c.fillStyle='#ffeb73';c.fillRect(x-2,z-2,4,4)}
 $('assetValue').textContent=pct+'%'
 $('assetRange').value=pct
 $('assetRange').style.backgroundSize=pct+'% 100%'
 $('assetTitle').textContent=pct===0?'Grass only':pct===100?'Full valley':plan.river?'River valley':'Open meadows'
 $('damageRate').textContent=freeHit(pct)+'% damage per hit'
 $('assetCounts').textContent=plants.length+' trees & rocks   ·   '+places.length+' landmarks   ·   '+plan.depots.length+' markets'
 $('riverNote').textContent=plan.river?'River, road and bridges included':'Continuous grass across the valley'
 for(const p of [0,25,50,75,100])$('preset'+p).setAttribute('aria-pressed',String(p===pct))
}
function openSetup(){
 const prior=freePlay?saved:get('free1',null)
 state('setup')
 $('launchField').textContent=freePlay?'Apply & resume':prior?'Continue Free Play':'Start Free Play'
 $('fieldNote').textContent=prior||freePlay?'Changing the layout keeps your cut grass. Your campaign stays separate.':'All ten mowers are ready to drive. This field saves separately from your campaign.'
 previewLayout(freePlay?density:prior?.density??50)
}
function cancelSetup(){state(freePlay?'pause':'home')}
function enterField(){
 const pct=Number($('assetRange').value)
 if(freePlay&&pct===density){state('pause');begin();return}
 switchField(pct)
}
function switchField(pct){
 if(switchingField)return
 if(freePlay)persist()
 if(saveFail){message('Save unavailable. Free some storage before switching.');return}
 // Rebuild static terrain and GPU buffers from scratch. The old scene cannot write the other save.
 if(pct!==null){
  try{sessionStorage.setItem('cr2launch',String(pct))}
  catch{$('fieldNote').textContent='Allow browser storage to start Free Play.';return}
 }
 switchingField=true;keys={}
 $('loadingField').textContent=pct===null?'Returning to the main menu…':'Preparing your field…'
 $('loadingField').hidden=false
 requestAnimationFrame(()=>requestAnimationFrame(()=>window.location.reload()))
}
$('freeDoor').onclick=$('editField').onclick=openSetup
$('cancelField').onclick=cancelSetup
$('launchField').onclick=enterField
$('assetRange').oninput=e=>previewLayout(+e.target.value)
for(const p of [0,25,50,75,100])$('preset'+p).onclick=()=>previewLayout(p)
