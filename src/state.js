const W=168,H=144,R=6,N=2*W*R,Z=2*H*R,bridges=[-135,-80,-36,0,36,80,135]
// Stages 1–7 expand the original valley. Stages 8–14 each load a new landscape.
const plots=[
 [21,9,42,'Clover Village','Cottages and a village green',600],
 [43,7,60,'Apple Row','Orchard lanes and apple crates',1400],
 [59,-40,68,'Mill Crossing','Waterfront lawns across three bridges',2800],
 [82,-76,76,'Hayfield Downs','Wide pastures between haystacks',4800],
 [112,-100,100,'Cedar Ridge','Pine woods and a lookout tower',7200],
 [140,-122,122,'Alpine Pass','Six high summits and rocky slopes',11000],
 [168,-144,144,'Beacon Coast','Clifftop beacons and the outer meadows',16500],
 [36,-44,44,'Cup Final','Stripe the pitch between the grandstands',5200],
 [55,-54,54,'Blossom Court','Follow the lantern path through the flowering grove',8200],
 [73,-68,68,'Painted Canyon','Work the terraces beneath the red mesas',12500],
 [93,-80,80,'Sunwheel Prairie','Sweep the turbine rows and solar arrays',17500],
 [116,-97,97,'Kestrel Airfield','Trim the runway and the hangar aprons',23500],
 [142,-118,118,'Kingfisher Keep','Cross the moat to the stone circles',31200],
 [168,-144,144,'Lantern Fair','Cut the carnival green under the big wheel',43000]
]
const yards=plots.map(v=>v[3]),lastStage=plots.length-1
function area(x,z){
 if(tour||freePlay)return stage
 x=abs(x)
 for(let i=0;i<6;i++)if(x<=plots[i][0]&&z>=plots[i][1]&&z<=plots[i][2])return i
 return 6
}
const parcels=new Uint8Array(N*Z)
const buildings=[],cottages=[[-15,13,0],[15,13,0],[-16,37,pi],[16,37,pi]]
const homeX=-6.6,homeZ=31
const landOpen=(x,z)=>abs(x)<=plots[stage][0]&&z>=plots[stage][1]&&z<=plots[stage][2]
const markerAt=(x,z)=>new T.Vector3(x,altitude(x,z)+.7,z)
let cordon=null,rotors=[],stageMessage=0
function markPlot(){
 if(cordon){scene.remove(cordon);cordon.geometry.dispose();cordon.material.dispose();cordon=null}
 if(freePlay||stage===6||stage===lastStage)return
 const [w,n,s]=plots[stage],line=group(scene)
 const seg=(x,z,u,v)=>{
  let l=Math.ceil(hypot(x-u,z-v)/2.7)
  for(let i=0;i<l;i++){
   const a=markerAt(x+(u-x)*i/l,z+(v-z)*i/l),b=markerAt(x+(u-x)*(i+1)/l,z+(v-z)*(i+1)/l)
   let pole=cyl(line,0x6b5032,a.x,a.y-.39,a.z,.045,.95)
   cyl(line,0xfbf3c1,a.x,a.y+.12,a.z,.05,.14)
   let band=box(line,0xffc955,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,.028,.065,a.distanceTo(b))
   band.lookAt(b)
  }
 }
 seg(-w,n,w,n);seg(w,n,w,s);seg(w,s,-w,s);seg(-w,s,-w,n)
 cordon=bake(line);cordon.castShadow=false;scene.add(cordon);scene.remove(line)
}
function nearbyStageEdge(x,z){
 const [w,n,s]=plots[stage]
 return stage<lastStage&&min(w-abs(x),z-n,s-z)<.22
}
const clearPercent=95
const cutTarget=j=>freePlay?zoneSize[j]:Math.ceil(zoneSize[j]*clearPercent/100)

function finishPlot(){
 if(switchingField||freePlay||won||!zoneSize[stage]||done[stage]<cutTarget(stage))return
 const old=stage,bonus=plots[old][5]
 // Mulch the last patches, even under snow. Only grass cut by the player fills the hopper.
 // Update the same mask, map and save bits used by normal mowing before changing stages.
 const [w,n,s]=plots[old]
 pen.fillStyle='#afe16c'
 for(let j=(n+H)*R;j<(s+H)*R;j++){
  for(let i=(W-w)*R;i<(W+w)*R;i++){
   const id=j*N+i
   if(parcels[id]!==old||mask[id]!==255)continue
   cutCell(id);bits[id>>3]|=1<<(id&7);pen.fillRect(i,j,1,1)
   done[old]++;count++
  }
 }
 gridTex.needsUpdate=turfMap.needsUpdate=true
 cash+=bonus;earned+=2;speed=0;keys={};waypoint=null
 if(old>=6&&old<lastStage){
  if(!travelTo(old+1)){cash-=bonus;earned-=2;dirty=true}
  return
 }
 if(old===lastStage)won=true
 else stage++
 markPlot();persist();nextMap=0;hud()
 if(mode==='home')titles()
 if(won){state('done');return}
 arrival(old)
}
function arrival(old){
 const bonus=plots[old][5]
 $('stageOver').textContent='STAGE '+(old+1)+' CLEARED   ·   +'+money(bonus)+'   ·   +2 ★'
 $('nextField').textContent=yards[stage]
 $('nextTask').textContent=plots[stage][4]+'   ·   '+Math.ceil(cutTarget(stage)/36).toLocaleString('en-US')+' m² to clear'
 $('stageCard').hidden=false;stageMessage=5.2
}
function nextPatch(){
 if(won)return
 const p=mower.position
 let best=Infinity,loc=null
 for(let id=0;id<mask.length;id++){
  if(mask[id]<11||parcels[id]!==stage)continue
  const x=(id%N+.5)/R-W,z=(Math.floor(id/N)+.5)/R-H,d=(x-p.x)**2+(z-p.z)**2
  if(d<best){best=d;loc=[x,z]}
 }
 if(!loc&&freePlay){message('All grass cut. Reset the grass from the pause menu.');return}
 if(loc){waypoint=loc;persist();if(mode==='atlas')begin();message('Follow the arrow to uncut grass')}
}
$('findGrass').onclick=nextPatch

const legacy=__IMPORT__
const saveKey=freePlay?'free1':'campaign1'
// A tour stop owns its own grass, weather surface, prizes and waypoint.
function destination(profile,index){
 const {bits,snow,weather,...keep}=profile
 return {...keep,stage:index,x:index?0:homeX,z:index?38:homeZ,yaw:0,found:[],pin:null,won:false}
}
const priorCampaign=get(saveKey,null)
const graduated=!freePlay&&priorCampaign?.stage===6&&priorCampaign.won
const saved=graduated?destination(priorCampaign,7):priorCampaign
const thresholds=[10,35,65,90],zoneSize=Array(plots.length).fill(0),done=zoneSize.slice()
if(!saved)for(const [k,value] of Object.entries(legacy.audioPrefs||{}))if(get(k,null)===null)put(k,value)
const models=[
 ['Clover Classic',0,1100,6.7,1.425,2.05,'Ride-on','Vintage Simplicity 3414 S with a compact deck.',0xb34823],
 ['Swift Z',9500,1700,10.6,1.78,2.8,'Riding mower','Scanned riding mower with a quick-turn front deck.',0xa1211e],
 ['Fieldmaster',34500,3600,9.4,2.59,1.88,'Utility tractor','John Deere 8360R with hinged cutting wings.',0x36694a],
 ['Summit X8',68000,6400,13.2,3.56,1.75,'Commercial','John Deere 9RX with four crawler tracks.',0x39651f],
 ['Brook EV',23500,2380,10.2,2.05,2.48,'Robotic mower','PrimoP robotic mower with a low profile.',0x487375],
 ['Titan R12',127000,8600,12.6,4.05,1.62,'Forage harvester','John Deere CTS with a wide grass pickup reel.',0x366c26],
 ['Clover Push',0,95,1.45,.4,1.48,'Push mower','A light, hand-pushed petrol rotary for narrow gaps.',0xe0532a],
 ['Dewline Twin',5800,340,2.05,.68,1.63,'Power assist','Twin battery packs and a powered rear axle for longer walks.',0x108e91],
 ['Hornet ZR',48200,4100,12.8,2.74,3.03,'Zero turn','Low-slung lap-bar rider with a tubular roll bar.',0xe1a11f],
 ['Atlas Six',178000,12200,13.5,4.96,1.56,'Six-wheel drive','Six driven wheels and a wide folding front implement.',0x185a96]
].map(([name,cost,tank,base,r,turn,type,desc,color])=>({name,cost,tank,base,r,turn,type,desc,color}))
// Free Play starts with stock machines. Only appearance and display preferences carry across.
if(freePlay&&!saved){
 const story=get('campaign1',legacy)
 Object.assign(legacy,{owned:models.map((_,i)=>i),unit:story.unit,operator:story.operator,
   finishes:story.finishes,quality:story.quality,cycle:story.cycle})
}
let cash=saved?.cash??legacy.cash,cargo=saved?.cargo??legacy.cargo,owned=saved?.owned||legacy.owned.slice(),unit=saved?.unit??legacy.unit,quality=saved?.quality??legacy.quality,preview=unit
const walking=id=>id===6||id===7
if(freePlay)owned=models.map((_,i)=>i)
else if(!owned.includes(6))owned.push(6)
const kits=models.map((m,i)=>Array.from({length:15},(_,j)=>(saved||legacy).kits?.[i]?.[j]||0))
const finishes=models.map((_,i)=>(saved||legacy).finishes?.[i]??-1)
let up=kits[unit],spent=saved?.spent??legacy.spent??0
const bounds=[3,3,3,3,3,2,2,3,3,3,3,1,1,1,1]
const specific=[
 [['Edge guard','Extra edge reach',.3,'m'],['Fine mulch','Sale premium',14,'%']],
 [['Quick steering','Turn rate',22,'%'],['Sprint gearbox','Boost speed',10,'km/h']],
 [['Silage press','Extra density',35,'%'],['High-lift blades','Clipping yield',22,'%']],
 [['Wing extensions','Extra width',1.35,'m'],['Remote transfer','Sale range',20,'m']],
 [['Regenerative drive','Boost charge',80,'%'],['Pulse collector','Star reach',5,'m']],
 [['Twin augers','Clipping yield',32,'%'],['Bale processor','Sale premium',25,'%']],
 [['Grass combs','Extra width',.1,'m'],['Fine mulch','Sale premium',16,'%']],
 [['Eco drive','Boost charge',48,'%'],['Twin bag','Extra capacity',35,'%']],
 [['Pivot hubs','Turn rate',12,'%'],['Vacuum assist','Clipping yield',17,'%']],
 [['High dump','Extra capacity',28,'%'],['Transfer boom','Sale range',24,'m']]
]
const priceStars=(i,n)=>i>=11?[4,6,3,2][i-11]:i===5||i===6?[6,11][n]:[3,5,9][n]
const priceCash=(id,i,n)=>i>=11?[2800,4300,1900,1250][i-11]:Math.round((i===5||i===6?[4300,9800][n]:[1350,3250,7600][n])*(1+Math.sqrt(models[id].cost/36000))/10)*10
const model=()=>models[unit],litres=()=>Math.floor(cargo/36),money=n=>'$'+Math.floor(n).toLocaleString('en-US')
const width=(id,k=kits[id])=>models[id].r*2+k[0]*(walking(id)?.1:.84)+(id===6?.1*k[5]:id===0?.6*k[5]:id===3?1.35*k[5]:0)
const capacity=(id=unit,k=kits[id])=>Math.round(models[id].tank*(1+k[4]*.32+(id===2?k[5]*.35:id===7?k[6]*.35:id===9?k[5]*.28:0)))
const ratedSpeed=(id,n=kits[id][1])=>models[id].base+n*(walking(id)?.09:1.55)
const deck=()=>width(unit)/2,maxSp=()=>ratedSpeed(unit),reach=()=>1.75+up[2]*1.8+(unit===4?up[6]*5:0)
const traction=()=>1-.22*up[7],brakeForce=()=>23+up[8]*8,chargeFactor=()=>1+.45*up[9]+(unit===7?.48*up[5]:0),headlamp=()=>17+up[10]*6
const payout=()=>Math.floor(litres()*(1+(unit===0?.14*up[6]:unit===5?.25*up[6]:unit===6?.16*up[6]:0)))
const saleRadius=()=>5.8+(unit===3?up[6]*20:unit===9?up[6]*24:0)
const boostAdd=()=>walking(unit)?.46:3.65+(unit===1?up[6]*10/3.6:0)
const grip=()=>model().turn*(1+(unit===1?.22*up[5]:unit===8?.12*up[5]:0))
function upgrades(){
 const rows=[['Cutting deck',n=>width(unit,[n,...up.slice(1)]).toFixed(1)+' m'],['Engine',n=>Math.round(ratedSpeed(unit,n)*3.6)+' km/h'],['Star magnet',n=>(1.75+n*1.8+(unit===4?5*up[6]:0)).toFixed(1)+' m'],['Turbo tank',n=>(4+2*n)+' s'],['Hopper',n=>capacity(unit,up.map((a,i)=>i===4?n:a))+' L']]
 if(walking(unit)){rows[1][0]=unit===6?'Walking pace':'Drive assist';rows[3][0]='Stamina'}
 if(unit===4)rows[1][0]='Drive motor'
 for(let [name,effect,inc,suffix] of specific[unit])rows.push([name,n=>'+'+Number((n*inc).toFixed(2))+' '+suffix,effect])
 rows.push(['Hill traction',n=>Math.round(n*22)+'%','Climb penalty cut'],['Brake discs',n=>(walking(unit)?5+n:23+8*n)+' m/s²','Braking'],['Boost recovery',n=>'+'+(45*n)+'%','Recharge'],['Work lights',n=>(17+n*6)+' m','Night range'])
 rows.push(['Fog lights',n=>n?'Auto in fog':'Off'],['LED light bar',n=>n?'Wide +6 m':'Standard'],['Reverse lights',n=>n?'Auto in reverse':'Off'],['Amber beacon',n=>n?'Rotating':'Off'])
 return rows
}
let mode='home',clock=0,time=saved?.time??legacy.time,cycle=saved?.cycle||legacy.cycle,elapsed=saved?.elapsed??legacy.elapsed,view=0,speed=0,yaw=saved?.yaw??legacy.yaw,camYaw=yaw,keys={},count=0,total=0,prizeList=[],timer=0,energy=100,boosting=false,overheated=false,rise=0,night=0,level=2
let stage=freePlay?lastStage:clamp(saved?.stage??0,0,lastStage)
const tour=!freePlay&&stage>=7?stage-6:0
let collected=new Set(saved?.found||legacy.found),earned=saved?.earned??legacy.earned,round=saved?.round||legacy.round,won=saved?.won??legacy.won??false,waypoint=saved?saved.pin:(legacy.pin||null)
const points=()=>earned,balance=()=>earned-spent
let saveAt=elapsed,dirty=false,saveFail=false
function travelTo(index){
 persist(index)
 if(saveFail)return false
 switchingField=true;keys={};mode='transfer'
 try{sessionStorage.setItem('cr2arrival',String(index))}catch{}
 $('loadingField').textContent='Stage '+(index+1)+'   /   '+yards[index]
 $('loadingField').hidden=false
 requestAnimationFrame(()=>requestAnimationFrame(()=>window.location.reload()))
 return true
}
function persist(next=null){
 if(switchingField||typeof mower==='undefined')return
 const p=mower.position
 try{
 const parts=[]
 for(let i=0;i<bits.length;i+=8192)parts.push(String.fromCharCode(...bits.subarray(i,i+8192)))
 const profile={mapV:3,density:freePlay?density:undefined,stage,compact:tightState,operator:operatorSave(),snow:saveSnow(),weather:saveWeather(),condition:fleetHealth,cash,cargo,owned,unit,quality,kits,spent,finishes,climate,bits:btoa(parts.join('')),x:p.x,z:p.z,yaw,elapsed,time,cycle,up,earned,found:[...collected],round,won,pin:waypoint}
 localStorage.setItem('cr2'+saveKey,JSON.stringify(next===null?profile:destination(profile,next)))
 saveAt=elapsed;dirty=false;saveFail=false
 }catch{if(!saveFail)message('Save unavailable • Keep the game open');saveFail=true}
}
const atBridge=x=>bridges.some(u=>abs(x-u)<7.14)
function depotDist(d){return hypot(mower.position.x-d[0],mower.position.z-d[1])}
function nearest(){return depots.filter(([x,z])=>landOpen(x,z)).reduce((best,o)=>depotDist(o)<depotDist(best)?o:best,depots[0])}
function labelTime(){
 let v=Math.floor(time*60)%1440
 return (Math.floor(v/60)%12||12)+':'+String(v%60).padStart(2,'0')+(v>=720?' PM':' AM')
}
