const $=id=>document.getElementById(id),T=THREE,pi=Math.PI,{sin,cos,abs,min,max,hypot}=Math,clamp=(v,a,b)=>max(a,min(b,v))
let seed=1,rand=()=>((seed=seed*16807%2147483647)/2147483647)
const renderer=new T.WebGLRenderer({antialias:!window.touchField,powerPreference:'high-performance'})
document.body.prepend(renderer.domElement)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const camera=new T.PerspectiveCamera(56,1,.1,320),scene=new T.Scene()
function size(){renderer.setPixelRatio(min(devicePixelRatio,window.faster?min(1,Math.sqrt(1050000/(innerWidth*innerHeight))):min(1.21,Math.sqrt(1840000/(innerWidth*innerHeight)))));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
onresize=size;size()
scene.background=new T.Color(0x86d6fc);scene.fog=new T.FogExp2(0xbce9fb,.017)
const hemi=new T.HemisphereLight();scene.add(hemi)
let sun=new T.DirectionalLight(0xfff0ce,2.07);sun.position.set(-18,32,13);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:1,far:100});sun.shadow.bias=-.00018;sun.shadow.normalBias=.021;scene.add(sun)
const group=(p,x=0,y=0,z=0)=>{let g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
const cube=new T.BoxGeometry(),orb=new T.IcosahedronGeometry(1,1),tube=new T.CylinderGeometry(1,1,1,16),cone=new T.ConeGeometry(1,1,10),mat=new Map()
function mesh(p,geo,f,x,y,z,w,h,d){
 if(!mat.has(f))mat.set(f,new T.MeshStandardMaterial({color:f,roughness:.83,flatShading:false}))
 let o=new T.Mesh(geo,mat.get(f));o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);o.castShadow=o.receiveShadow=true;return o
}
function box(p,f,...a){return mesh(p,cube,f,...a)}
function ball(p,f,...a){return mesh(p,orb,f,...a)}
function cyl(p,f,x,y,z,r,h){return mesh(p,tube,f,x,y,z,r,h,r)}
function peak(p,f,x,y,z,r,h){return mesh(p,cone,f,x,y,z,r,h,r)}
function rod(p,f,a,b,r){
 let A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),m=A.add(B).multiplyScalar(.5)
 let o=cyl(p,f,m.x,m.y,m.z,r,v.length());o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o
}

// A scene switch reloads the offline document. Consume the request once, in this tab only.
function takeFieldRequest(){
 try{
  const text=sessionStorage.getItem('cr2launch')
  sessionStorage.removeItem('cr2launch')
  if(text!==null&&/^\d{1,3}$/.test(text)&&Number(text)<=100)return Number(text)
 }catch{}
 return null
}
const requestedField=takeFieldRequest(),freePlay=requestedField!==null
const density=freePlay?requestedField:100
const get=(k,d)=>{try{const s=localStorage.getItem('cr2'+k);return s===null?d:JSON.parse(s)}catch{return d}},put=(k,v)=>{try{localStorage.setItem('cr2'+k,JSON.stringify(v))}catch{}}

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

const legacy={"mapV":3,"stage":0,"found":[],"cash":2000,"cargo":0,"unit":0,"owned":[0],"quality":1,"elapsed":0,"time":9.6,"cycle":480,"climate":0,"earned":0,"spent":0,"round":1,"x":-6.6,"z":31,"yaw":0,"won":false,"finishes":[-1,-1,-1,-1,-1,-1]}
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
let cash=saved?.cash??legacy.cash,cargo=saved?.cargo??legacy.cargo,owned=saved?.owned||legacy.owned.slice(),unit=saved?.unit??legacy.unit,quality=saved?.quality??(window.touchField?0:legacy.quality),preview=unit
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

// Coordinates here drive the scenery, exclusion mask, collision boxes and map.
// Separate seeds prevent a prop change from moving a saved pickup.
const gondolas=[]
function destinationLayout(){
 const [w,,d]=plots[stage],obstacles=[],prizes=[],plinths=[],peaks=[]
 const depots=[[13,38]]
 const place=(name,x,z,a,b)=>plinths.push([x,z,a,b,name])
 const pair=[-1,1]
 if(tour>1)depots.push([-w+15,-d+23])
 if(tour>3)depots.push([w-16,-d+24],[-w+16,d-14])
 if(tour>5)depots.push([w-20,d-16],[-42,-32],[45,-38])
 switch(tour){
 case 1:
  for(let s of pair){
   for(let z of [-24,0,24])place('stand',31*s,z,4,10)
   for(let x of pair)place('light',24*x,36*s,.5,.5)
  }
  place('score',0,-38,7,1)
  break
 case 2:
  for(let x of [-30,30])place('shrine',x,x===30?-25:21,5,5)
  for(let z of [-31,-10,11])for(let x of pair)place('gate',x*7,z,.6,.65)
  for(let x of [-45,-17,17,45])for(let z of [-43,-23,-3,17,37])
   if((x!==-45||z>-15)&&(x!==17||z!==37))obstacles.push([x,z,1.16,'oak'])
  peaks.push([23,12,5,15,'Petal Hill'])
  break
 case 3:
  for(let [x,z,r] of [[-34,-32,9],[39,-45,7],[51,18,8],[-48,31,6],[23,-2,4],[-21,2,5]])
   place('mesa',x,z,r,r)
  peaks.push([-12,-52,9,20,'Ochre Rim'],[28,43,11,21,'Sienna Spur'])
  break
 case 4:
  for(let x of [-63,-24,24,63])for(let z of [-36,6,48])place('turbine',x,z,1.5,1.5)
  for(let z of [-58,-18,28,66])for(let x of [-43,43])place('solar',x,z,10,3)
  break
 case 5:
  for(let s of pair){
   for(let z of [-57,-15,27,69])place('hangar',s*65,z,13,12)
   for(let z of [-44,0,44])place('plane',s*32,z,8,6)
   place('tower',s*32,s*79,4,4)
  }
  break
 case 6:
  for(let [x,z] of [[0,-61],[91,51],[-85,58]])place('keep',x,z,12,9)
  for(let center of [-72,72])for(let j=0;j<9;j++)place('stone',center+22*sin(j*.698),-55+22*cos(j*.698),1.3,1.4)
  peaks.push([-30,72,20,32,'Stag Ridge'],[48,78,16,32,'Cairn Top'],[14,-96,14,25,'Abbey Hill'])
  break
 case 7:
  for(let [x,z] of [[0,-8],[99,72],[-99,72],[0,-98]])place('wheel',x,z,13,5)
  for(let x of [-124,-58,58,124])for(let z of [-85,0,97])place('tent',x,z,9,9)
  for(let z of [-55,45,112])for(let x of [-32,32,-85,85])place('booth',x,z,5,2)
  break
 }
 let prev=seed
 function scatter(list,n,margin){
  seed=619+tour*7951+margin
  for(let tries=0;list.length<n&&tries<3000;tries++){
   let x=(2*rand()-1)*(w-5),z=(2*rand()-1)*(d-5)
   if(abs(x)<(tour===5?18:8)||tour===6&&abs(z)<14||
    depots.some(([a,b])=>hypot(x-a,z-b+4)<13)||
    plinths.some(([a,b,u,v])=>abs(x-a)<u+5&&abs(z-b)<v+5)||
    obstacles.some(([a,b])=>hypot(x-a,z-b)<8)||
    prizes.some(([a,b])=>hypot(x-a,z-b)<12))continue
   list.push(list===prizes?[x,z]:[x,z,1.12+rand()*.45,tour===3?'cactus':tour===6?'fir':rand()<.24?'rock':'oak'])
  }
 }
 scatter(obstacles,[0,0,19,41,21,0,75,59][tour],8)
 scatter(prizes,5+tour*4,12)
 seed=prev
 return {obstacles,orchard:[],prizes,peaks,depots,river:tour===6,plinths}
}
function buildDestination(site){
 const pair=[-1,1],red=0xc53e29,slate=0x223343,gold=0xf6af39
 for(const [x,z,w,d,kind] of layout.plinths){
  const g=site(x,z,w,d),side=Math.sign(x),beam=(...p)=>box(g,...p)
  const tower=(...p)=>cyl(g,...p)
  if(kind==='stand'){
   for(let i=0;i<7;i++){
    beam(0x687477,side*(i-3),i*.36,0,1,.8+i*.72,20)
    for(let t=-10;t<=10;t++)if(t)beam((i+t)%3?0x235ba2:cream,side*(i-3),i*.72+.65,t*.91,.76,.48,.78)
   }
   for(let k of pair){
    beam(slate,side*3.5,4,k*9,.31,9,.32)
    rod(g,slate,[side*3.5,5.9,k*9],[-side*3.2,8.4,k*9],.094)
    beam(cream,-side*3.7,.99,k*9.8,.12,.12,1)
   }
   for(let j=-4;j<=4;j++)beam(slate,0,8.02,j*2,9.3,.19,.095).rotation.z=-side*.1
   beam(slate,-side*4.65,8.7,0,.21,.53,20)
   for(let j=-4;j<=4;j++)beam(cream,-side*4.76,8.67,j*2,.045,.21,1.61)
   beam(0xe3e2dd,0,8.3,0,9.5,.43,20).rotation.z=-side*.1
   beam(red,-side*3.63,.45,0,.18,.9,20)
  }else if(kind==='light'){
   tower(slate,0,8,0,.23,16)
   beam(slate,0,16,0,4,2,.43)
   for(let i=-2;i<=2;i++)for(let k of pair)beam(cream,i*.74,16+k*.44,-Math.sign(z)*.24,.62,.72,.08)
   halo(glows,x,16,z-Math.sign(z),12,.9,0xe6faff)
  }else if(kind==='score'){
   for(let k of pair)beam(slate,5*k,3,0,.47,6,.7)
   beam(slate,0,7,0,14,6,.74)
   for(let k of pair){
    for(let t of pair){beam(gold,3.5*k+t,7,.4,.33,3.9,.1);beam(gold,3.5*k,7+t*1.8,.4,2,.32,.1)}
    beam(cream,0,7+k*.6,.4,.42,.42,.1)
   }
  }else if(kind==='shrine'){
   for(let n=0;n<3;n++){
    let y=n*4.25,r=4.6-n*.78
    beam(cream,0,y+1.9,0,r*1.63,4.1,r*1.63)
    for(let a of pair)for(let b of pair){
     tower(red,a*r*.8,y+2,b*r*.8,.29,4.2)
     beam(wood,a*r*.46,y+2,b*r*.82,1.3,2,.16)
    }
    for(let j=0;j<8;j++){
     let l=r*(1.15-j*.067)
     beam(j===0?red:slate,0,y+3.52+j*.17,0,2*l,.23,2*l)
    }
   }
   peak(g,gold,0,14.2,0,.54,2.7)
  }else if(kind==='gate'){
   tower(red,0,3.6,0,.4,7.2);tower(slate,0,.72,0,.5,1.44)
   beam(red,-side*3.5,5.4,0,8.7,.45,.55)
   beam(slate,-side*3,7.2,0,9.98,.44,1.12).rotation.z=side*.07
   beam(red,-side*3.5,6.83,0,9.27,.48,.77)
   ball(g,gold,0,3,.93,.54,.71,.54);halo(glows,x,3,z+1.35,4,.84)
  }else if(kind==='mesa'){
   for(let j=0;j<12;j++){
    let size=w*(1-j*.037)
    mesh(g,new T.CylinderGeometry(.96,1,1,9),[0xa94f32,0xbc603d,0xda935e,0x963d28][j%4],
     .09*w*sin(j*.5),w*(j*.221+.085),.073*w*cos(j*.5),size,.25*w,size).rotation.y=.12*sin(j)
   }
  }else if(kind==='turbine'){
   mesh(g,new T.CylinderGeometry(.49,1.23,29,18),cream,0,14.5,0,1,1,1)
   beam(cream,0,29,0,2.1,2,4)
   const hub=group(scene,x,29,z+2.45)
   for(let a=0;a<3;a++){
    const b=group(hub);b.rotation.z=a*2*pi/3
    mesh(b,new T.CylinderGeometry(.12,.8,15,8),cream,0,7.55,0,1,1,.33).rotation.z=.04
    box(b,red,-.56,14,0,.36,.81,.2)
   }
   ball(hub,cream,0,0,0,1.1,1.1,1.44)
   bake(hub);rotors.push(hub);g.userData.wheel=hub
  }else if(kind==='solar'){
   for(let i=-4;i<=4;i++){
    tower(slate,i*2.1,1.6,0,.116,3.2)
    let panel=group(g,i*2.1,2.42,0);panel.rotation.x=.46
    box(panel,0xbec7d1,0,0,0,2.1,.12,6)
    for(let k=-2;k<=2;k++)box(panel,0x163557,0,.08,k*1.17,2.02,.08,1.12)
   }
  }else if(kind==='hangar'){
   beam(0xabb8b9,0,4,0,25,8,23)
   for(let k of pair)beam(slate,0,9.42,k*6,26,.45,12.8).rotation.x=k*.24
   for(let i=-10;i<=10;i++)beam(i%3?0x506576:0x344655,-12.55*side,3.6,i,.24,7.2,.91)
   beam(red,-12.6*side,7.6,0,.27,.55,23)
  }else if(kind==='plane'){
   ball(g,cream,0,1.54,0,.96,.96,5.94)
   ball(g,0x344757,0,2.09,-1,.82,.93,1.79)
   beam(red,0,1.55,-.58,15.93,.19,2.42);beam(cream,0,1.65,4.25,5.4,.17,1.17)
   beam(red,0,2.35,4.55,.24,2.65,1.7).rotation.x=.36
   for(let j of pair){
    beam(slate,j*1.26,.64,-1,.15,1.2,.15);ball(g,slate,j*1.26,.37,-1,.17,.39,.39)
    beam(slate,0,1.49+j*.72,-5.95,.17,1.45,.13)
   }
  }else if(kind==='tower'||kind==='keep'){
   let fort=kind==='keep',r=fort?8:3
   beam(fort?0x817864:cream,0,7,0,r*2,14,r*1.6)
   if(!fort){
    beam(slate,0,15,0,8,3,8);beam(red,0,16.6,0,8.42,.42,8.42)
    for(let j=-2;j<=2;j++)for(let k of pair)beam(0x72a2b1,k*4,15,j*1.52,.13,2.25,1.32)
    tower(slate,0,19,0,.11,5)
   }else{
    for(let a of pair)for(let b of pair){
     tower(0x908877,a*8,8,b*5,3.16,16)
     tower(0x564e46,a*8,15.8,b*5,3.45,.59)
     for(let j=0;j<10;j++)beam(0xb0a08b,a*8+3*cos(j*.628),16.6,b*5+3*sin(j*.628),1,1.25,1)
     for(let j=0;j<3;j++)beam(slate,a*8,4+4*j,b*8.15,.44,2,.12)
    }
    beam(wood,0,3,6.42,4,6,.2);tower(wood,0,17,0,.13,8);beam(red,1.87,20,0,3.78,1.97,.1)
   }
  }else if(kind==='stone'){
   beam(0x676559,0,2.77,0,2.51,6,2.26).rotation.z=.076*sin(x)
   beam(0x94917d,0,5.88,0,2.77,.55,2.54)
  }else if(kind==='wheel'){
   for(let k of pair)for(let t of pair)rod(g,slate,[k*7,0,t*4],[0,16,t*1.7],.41)
   const hub=group(scene,x,16,z)
   for(let j of pair)mesh(hub,new T.TorusGeometry(12,.24,6,64),cream,0,0,j,1,1,1)
   for(let i=0;i<16;i++){
    let a=i*pi/8,u=12*sin(a),v=12*cos(a)
    rod(hub,gold,[0,0,0],[u,v,0],.12)
   }
   bake(hub);hub.userData.rate=.135;rotors.push(hub);g.userData.wheel=hub
   for(let i=0;i<16;i++){
    let a=i*pi/8,c=group(hub,12*sin(a),12*cos(a),0)
    box(c,[red,gold,0x35acba,0x8f4f89][i%4],0,-1,0,2.4,1.8,2.7)
    box(c,cream,0,.83,0,2.7,.26,3)
    for(let s of pair)box(c,slate,1.01*s,.25,0,.1,1.33,.17)
    bake(c);gondolas.push(c)
   }
  }else if(kind==='tent'){
   tower(cream,0,2.5,0,8,5)
   for(let i=0;i<24;i++){
    let a=i*pi/12
    mesh(g,new T.ConeGeometry(9,10,3,1,true,a,pi/12),i%2?red:cream,0,10,0,1,1,1)
    if(i%2)beam(red,7.94*sin(a),2.5,7.94*cos(a),1.5,5,.39).rotation.y=a
   }
   tower(gold,0,15,0,.12,5);beam(gold,1.4,17,0,2.85,1.3,.11)
  }else{
   beam(0x26929a,0,1,0,10,2,4)
   for(let k of pair)beam(wood,k*4.5,2.5,0,.22,5,.22)
   for(let i=-5;i<=5;i++)beam(i%2?red:cream,i*.92,5,0,.92,.48,4.35)
   for(let i=-3;i<=3;i++)ball(g,i%2?red:gold,i,2.53,0,.5,.57,.5)
   halo(glows,x,4,z+1,6,.89)
  }
 }
}

// Generate the original valley once, before filtering. Every density uses the same
// coordinates, including the exclusion zones for orchards, markets and pickups.
function valleyPlan(){
 const oldSeed=seed
 const prizes=[[-36,-13],[-14,-32],[-49,-41],[-8,-11],[12,-17],[36,-33],[49,-10],[19,-43],[-36,10],[-48,40],[-17,30],[-10,12],[11,18],[49,22],[35,41],[7,42],[-89,-21],[-104,-65],[-65,-84],[-31,-67],[-69,-39],[20,-60],[49,-80],[100,-79],[84,-35],[68,-16],[-19,87],[-92,14],[-60,31],[-88,80],[-40,64],[70,14],[53,67],[8,89],[99,39],[83,82],[-131,-105],[124,-108],[-120,105],[130,103],[26,100],[-41,-80],[-144,-54],[86,-117],[140,-58],[-143,61],[73,114],[141,49]]
 const obstacles=[[-49,-15,1.6],[-23,-21,1.3],[-14,-10,1.42],[-44,-30,1.51],[-23,-39,1.6],[-8,-39,1.1],
 [14,-29,1.56],[24,-29,1.56],[44,-29,1.56],[14,-10,1.56],[24,-10,1.56],[44,-10,1.56],[36,-20,1.18],[48,-40,1.55],
 [-46,12,1.21],[-25,14,1.35],[-47,26,1.58],[-26,28,1.56],[-13,23,1.28],[-38,36,1.26],[-8,40,1.44],
 [10,10,1.4],[23,17,1.3],[38,13,1.49],[15,31,1.25],[33,30,1.45],[46,37,1.57],[24,41,1.3]]
 const depots=[[0,19],[8,-15],[-75,-49],[74,-51],[-75,47],[74,51],[-131,-43],[122,-43],[-124,45],[125,43]]

 seed=763
 for(let s of [-1,1])for(let j of [-1,1]){
 for(let i=0;i<14;i++){
 let x,z
 for(let attempt=0;attempt<90;attempt++){
 x=s*(7+rand()*99);z=j*(12+rand()*78)
 if((abs(x)>59||abs(z)>51)&&!depots.some(([u,v])=>hypot(x-u,z-v)<15)&&!prizes.some(([u,v])=>hypot(x-u,z-v)<5)&&!obstacles.some(([u,v])=>hypot(x-u,z-v)<8))break
 }
 obstacles.push([x,z,1.27+rand()*.49])
 }
 }
 // The outer four districts have denser wooded gullies and open summits.
 for(let [i,o] of obstacles.entries())o.push(i%9===3?'rock':o[1]<0||i%3===2?'fir':'oak')
 for(let i=0;i<156;i++)for(let n=0;n<150;n++){
  let x=rand()*322-161,z=rand()*274-137,r=1.18+rand()*.59
  if(abs(x)<114&&abs(z)<98||abs(z)<12||abs(x)<6||depots.some(([a,b])=>hypot(x-a,z-b+4)<15)||prizes.some(([a,b])=>hypot(x-a,z-b)<6)||obstacles.some(([a,b])=>hypot(x-a,z-b)<8))continue
  obstacles.push([x,z,r,i%5===1?'rock':z<0||i%4===2?'fir':'oak']);break
 }
 const horizonSeed=seed
 seed=oldSeed
 const orchard=[]
 for(let x of [-36,-27,27,36])for(let z of [17,29,41,53]){
  if(!obstacles.some(o=>hypot(o[0]-x,o[1]-z)<5))orchard.push([x,z,1.04,'oak'])
 }
 return {horizonSeed,obstacles,prizes,depots,orchard,cottages,
  windmill:[[-32,-25]],hay:[[-67,21],[65,-28],[-40,-64],[49,73],[12,-62]],
  towers:[[97,63],[-92,-61]],flags:[[-130,-104],[125,105],[121,-108],[-122,105]],
  beacons:[[151,71],[-155,-44],[-53,132]]}
}
const valley=valleyPlan(),horizonSeed=valley.horizonSeed
// Stable spatial ranking gives a spread of objects even at very low densities.
// Restore original ordering so the full layout and campaign saves stay identical.
function fieldRank([x,z]){
 let h=Math.imul(Math.round(x*100),73856093)^Math.imul(Math.round(z*100),19349663)
 h=Math.imul(h^(h>>>16),0x45d9f3b)
 return (h^(h>>>16))>>>0
}
function fieldLayout(pct){
 const layout={river:pct>=50}
 for(const [name,list] of Object.entries(valley)){
  if(!Array.isArray(list))continue
  const amount=Math.round(list.length*pct/100)
  const priority=o=>name==='depots'&&o===list[0]?-1:fieldRank(o)
  const chosen=new Set([...list].sort((a,b)=>priority(a)-priority(b)).slice(0,amount))
  layout[name]=list.filter(o=>chosen.has(o))
 }
 return layout
}
const layout=tour?destinationLayout():fieldLayout(density),{river:hasRiver,depots,prizes}=layout
const obstacles=layout.obstacles.concat(layout.orchard)
// Pickup IDs must survive density changes.
const prizeIDs=prizes.map((o,i)=>tour?i:valley.prizes.indexOf(o))

const paints=[['Cherry',0xdf2420,0xff4630,0],['Lagoon',0x05a3b4,0x44f3e4,0],['Marigold',0xfca71a,0xffda56,0],['Wildberry',0x8e38c9,0xd66bff,3],['Midnight',0x202440,0x525e8f,6],['Lucky clover',0x079458,0x61e58c,9]]
let paint=finishes[unit]
paints.push(
 ['Alpine white',0xd8e1e4,0xffffff,0],['Obsidian',0x141719,0x45474a,0],['Tangerine',0xe75a17,0xffb334,0],['Pacific',0x174dce,0x69aeff,0],
 ['Sage',0x65765b,0xaec5a9,0],['Rose',0xc64277,0xff92bc,0],['Mineral',0x707c85,0xe3e9eb,4],['Pistachio',0x9ebd21,0xe3f265,5],
 ['Arctic blue',0x77c3ef,0xc2eeff,7],['Merlot',0x801e31,0xd74854,8],['Champagne',0xc5a472,0xffecc9,10],['Copper',0xaf582a,0xf1a26d,12],
 ['Iris',0x6650bc,0xb199ff,15],['Moss',0x344f31,0x698959,18],['Sandstone',0xa79275,0xe6c699,22],['Petrol',0x034d55,0x37948e,25],
 ['Candy red',0x9e001a,0xff535b,30],['Electric lime',0xb1ee1c,0xf0ff89,35],['Glacier mint',0x60d8b3,0xc6faed,40],
 ['Lemon',0xeacc18,0xfffca4,0],['Graphite',0x3c444e,0x8b939f,10],['Coral',0xfb7153,0xffc6ad,18],['Royal',0x273198,0x455dff,28])

const sky=new T.Mesh(new T.SphereGeometry(248,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{cloud:{value:0},drift:{value:0},hi:{value:new T.Color()},lo:{value:new T.Color()},axis:{value:new T.Vector3()},darkness:{value:0}},
vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform vec3 hi,lo,axis;uniform float darkness,drift,cloud;varying vec3 v;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}
float cNoise(vec2 p){
 vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
}
float clouds(vec2 p){
 float cloud=0.;float strength=.56;mat2 m=mat2(1.63,1.17,-1.17,1.63);
 for(int i=0;i<5;i++){cloud+=cNoise(p)*strength;strength*=.49;p=m*p+vec2(7.,13.);}
 return cloud;
}
void main(){
 vec3 a=normalize(v);
 vec3 color=mix(lo,hi,smoothstep(-.025,.47,a.y));
 float d=distance(a,axis),m=distance(a,-axis);
 color+=(1.-cloud)*vec3(1.,.58,.23)*(.48*exp(-6.*d)+.9*exp(-17.*d)+1.35*(1.-smoothstep(.051,.054,d)));
 vec2 uv=vec2(atan(a.z,a.x),asin(a.y))*71.;
 float st=hash(floor(uv));
 color+=(1.-cloud)*vec3(.76,.88,1.)*darkness*(smoothstep(.954,1.,st)*(1.-smoothstep(.012,.13,length(fract(uv)-.5)))+.27*exp(-10.*m)+1.15*(1.-smoothstep(.057,.06,m)));
 if(a.y>.022){
 vec2 coord=a.xz/(a.y+.075)*1.15+vec2(drift*.007,drift*.003);
 float v=clouds(coord);
 float cloudsVisible=smoothstep(.5,.73,v)*smoothstep(.02,.22,a.y);
 float rim=(1.-smoothstep(.51,.72,v))*exp(-1.98*d);
 float glow=.66+.31*smoothstep(.51,.88,v)+rim*.45;
 vec3 cloudsCol=mix(mix(vec3(.91,.95,1.),lo,.38)*glow,vec3(.1,.125,.22)*glow,darkness);
 cloudsCol+=vec3(.55,.34,.21)*rim*(1.-darkness);
 color=mix(color,cloudsCol,cloudsVisible*.88);color=mix(color,mix(lo,hi,smoothstep(.02,.4,a.y))*(.5+.76*v),cloud*smoothstep(.02,.16,a.y));
 }
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
}`}))
scene.add(sky);scene.add(sun.target)
const tones=[
 [0,0x101d45,0x505e95,0x94baff,0x87a8ff,0x817eb2,1.32,1.23,.012],
 [4.9,0x151940,0x675592,0x91b7ff,0xa0abfc,0x8d80a5,1.1,1,.014],
 [6.2,0xb488ac,0xffab6d,0xffb184,0xffddca,0xd6acbd,2.3,1.39,.016],
 [8.2,0x609bc9,0xcaeeff,0xffefcd,0xfffafa,0xf6dbb9,2.75,1.64,.012],
 [13,0x548ec2,0xc9f1ff,0xfff8e0,0xf0faff,0xe6c495,2.69,1.78,.011],
 [16.2,0x6499be,0xffedcd,0xffe4aa,0xfff5dd,0xeabcbc,2.8,1.63,.012],
 [17.9,0xbe6591,0xffb453,0xffb15d,0xffe6e4,0xebbbbe,3.15,1.38,.016],
 [19.3,0x352756,0xaf6f9e,0xb4bbff,0xbabafa,0xb994b4,1.28,1.1,.013],
 [20.7,0x101d45,0x505e95,0x94baff,0x87a8ff,0x817eb2,1.32,1.23,.012],
 [24,0x101d45,0x505e95,0x94baff,0x87a8ff,0x817eb2,1.32,1.23,.012]
]
const tempColor=new T.Color()
function lighting(){
 let i=1;while(i<tones.length-1&&time>tones[i][0])i++
 let a=tones[i-1],b=tones[i],t=(time-a[0])/(b[0]-a[0]);t=t*t*(3-2*t)
 let u=sky.material.uniforms;u.drift.value=clock
 ;[u.hi.value,u.lo.value,sun.color,hemi.color,hemi.groundColor].forEach((o,j)=>o.set(a[j+1]).lerp(tempColor.set(b[j+1]),t))
 const val=j=>a[j]+(b[j]-a[j])*t
 scene.fog.color.copy(u.lo.value);scene.fog.density=val(8)*.71;sun.intensity=val(6);hemi.intensity=val(7)
 const theta=(time-6)*pi/12,p=mower.position,daylight=sin(theta)
 night=clamp((.13-daylight)*3,0,1);u.darkness.value=night
 u.axis.value.set(cos(theta),daylight,-.38).normalize()
 sun.target.position.copy(p);sun.position.set(cos(theta)*(1-2*night),.43+abs(daylight)*.78,-.55).normalize().multiplyScalar(43).add(p)
 light.distance=headlamp();light.intensity=night*(88+up[10]*46);lampMat.emissiveIntensity=.12+night*2.4
 glows.visible=night>.05;bugs.visible=night>.28;butterflies.visible=night<.7
 if(glows.visible)for(let s of glows.children)s.material.opacity=night*.87
}

function glowTexture(){
 let c=document.createElement('canvas');c.width=c.height=128
 let q=c.getContext('2d'),r=q.createRadialGradient(64,64,0,64,64,64)
 r.addColorStop(0,'#fff');r.addColorStop(.22,'#ffffff99');r.addColorStop(.52,'#ffffff39');r.addColorStop(1,'#ffffff00');q.fillStyle=r;q.fillRect(0,0,128,128)
 return new T.CanvasTexture(c)
}
const flare=glowTexture()
function halo(p,x,y,z,r,opacity=.37,col=0xffbf4b){
 let g=new T.Sprite(new T.SpriteMaterial({map:flare,depthWrite:false,transparent:true,color:col,opacity,blending:T.AdditiveBlending}));g.position.set(x,y,z);g.scale.set(r,r,1);p.add(g);return g
}
function shade(p,x,y,z,w,h,op){
 let m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:flare,color:0x13230a,transparent:true,opacity:op,depthWrite:false}))
 m.rotation.x=-pi/2;m.position.set(x,y,z);p.add(m);return m
}
// Compact rounded solid geometry, reused across painted panels.
function rounded(p,f,x,y,z,w,h,d,r=.055){
 const geo=new T.BoxGeometry(w,h,d,5,5,5),a=geo.attributes.position,n=geo.attributes.normal,v=new T.Vector3(),q=v.clone(),bounds=new T.Vector3(w/2-r,h/2-r,d/2-r)
 for(let i=0;i<a.count;i++){
  v.fromBufferAttribute(a,i);q.copy(v).clamp(bounds.clone().negate(),bounds)
  v.sub(q).normalize();n.setXYZ(i,v.x,v.y,v.z);q.addScaledVector(v,r);a.setXYZ(i,q.x,q.y,q.z)
 }
 return mesh(p,geo,f,x,y,z,1,1,1)
}
function bake(root,gloss=.84){
 root.updateMatrixWorld(true)
 const inv=root.matrixWorld.clone().invert(),pos=[],cols=[],norm=[],v=new T.Vector3(),mx=new T.Matrix4(),nm=new T.Matrix3()
 root.traverse(o=>{
  if(!o.isMesh)return
  mx.multiplyMatrices(inv,o.matrixWorld);nm.getNormalMatrix(mx)
  let g=o.geometry,a=g.attributes.position,c=o.material.color
  for(let i=0;i<(g.index?g.index.count:a.count);i++){
   let j=g.index?g.index.getX(i):i
   v.fromBufferAttribute(a,j).applyMatrix4(mx);pos.push(v.x,v.y,v.z);cols.push(c.r,c.g,c.b)
   if(g===orb)v.fromBufferAttribute(a,j);else v.fromBufferAttribute(g.attributes.normal,j)
   v.applyNormalMatrix(nm);norm.push(v.x,v.y,v.z)
  }
 })
 root.clear()
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
 let m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:gloss}));root.add(m);m.castShadow=m.receiveShadow=true
 return m
}

const cream=0xfff2cf,wood=0x955938,dark=0x24303c,leaf=0x429b51

const valleyPeaks=[[-131,-105,23,32,'Pine Crown'],[124,-108,20,29,'Windward Tor'],[-120,105,21,34,'Amber Rise'],[130,103,25,35,'Cloudrest'],[26,100,13,23,'Shepherd Hill'],[-41,-80,10,26,'West Ridge']]
const peaks=tour?layout.peaks:valleyPeaks
const smoothStep=(lo,hi,n)=>{let t=clamp((n-lo)/(hi-lo),0,1);return t*t*(3-2*t)}
const hx=W*4+1,hz=H*4+1,elevation=new Float32Array(hx*hz),heights=new Uint8Array(hx*hz*4)
function hill(x,z){
 if(tour===1||tour===5)return 0
 let h=2.9+1.43*sin(x*.073+cos(z*.055))+.78*sin(z*.111+x*.054)+.43*sin(z*.137-x*.153)+1.09*cos(x*.066-z*.102)
 if(tour===2)h=1.5+1.28*cos(x*.18)*sin(z*.112)
 if(tour===3)h=1+4*(1+sin(x*.12+sin(z*.09)))+2*sin(z*.09)
 if(tour===4)h=3+2.3*cos(z*.145)+.7*sin(x*.099)
 if(tour===7)h=.62+.55*cos(z*.108)*sin(x*.24)
 for(let [a,b,r,s] of peaks)h+=r*Math.exp(-((x-a)**2+(z-b)**2)/(s*s))
 // Keep markets on level pads and the approaches to bridges smooth.
 let keep=(hasRiver?smoothStep(9,42,abs(z)):1)*smoothStep(0,27,min(W-abs(x),H-abs(z)))
 for(let [a,b] of depots)keep*=smoothStep(8,29,hypot(x-a,z-b+3))
 if(tour)for(const [x0,z0,w,d] of layout.plinths)keep*=smoothStep(2,18,max(abs(x-x0)-w,abs(z-z0)-d))
 return max(.02,h)*keep
}
for(let j=0,i=0;j<hz;j++)for(let k=0;k<hx;k++,i++){
 let f=Math.round(hill(k*.5-W,j*.5-H)*1500)
 elevation[i]=f/1500;heights[i*4]=f>>8;heights[i*4+1]=f&255;heights[i*4+3]=255
}
// Bound steep gradients on the back side of a ridge, then soften the crest.
for(let sign of [1,-1]){
 for(let k=1;k<hz-1;k++)for(let l=1;l<hx-1;l++){
  let j=sign===1?k:hz-1-k,i=sign===1?l:hx-1-l,off=i+j*hx,r=off-sign*hx
  elevation[off]=min(elevation[off],.28+elevation[r],.28+elevation[off-sign],.396+min(elevation[r-1],elevation[r+1]))
 }
}
let blurred=new Float32Array(elevation.length)
for(let pass=0;pass<3;pass++){
 for(let j=4;j<hz-4;j++)for(let i=4;i<hx-4;i++){
  let m=j*hx+i,sum=0
  for(let d=-4;d<=4;d++)sum+=elevation[m+d]
  blurred[m]=sum/9
 }
 for(let j=4;j<hz-4;j++)for(let i=4;i<hx-4;i++){
  let m=j*hx+i,sum=0
  for(let d=-4;d<=4;d++)sum+=blurred[m+d*hx]
  elevation[m]=sum/9
 }
}
for(let i=0;i<elevation.length;i++){
 let f=Math.round(elevation[i]*1500)
 heights[4*i]=f>>8;heights[4*i+1]=f&255
}
const elevTex=new T.DataTexture(heights,hx,hz,T.RGBAFormat)
elevTex.minFilter=elevTex.magFilter=T.LinearFilter;elevTex.needsUpdate=true
function altitude(x,z){
 let sx=clamp((W+x)*2,0,hx-1.00001),sz=clamp((H+z)*2,0,hz-1.00001),i=Math.floor(sx),j=Math.floor(sz),p=i+j*hx
 let a=sx-i,b=sz-j
 return (1-b)*((1-a)*elevation[p]+a*elevation[p+1])+b*((1-a)*elevation[p+hx]+a*elevation[p+hx+1])
}
function slope(x,z){return new T.Vector3(altitude(x-.65,z)-altitude(x+.65,z),1.3,altitude(x,z-.65)-altitude(x,z+.65)).normalize()}
const axisUp=new T.Vector3(0,1,0),lean=new T.Quaternion(),heading=new T.Quaternion()
function seatMower(a){
 let p=mower.position
 p.y=altitude(p.x,p.z)+(hasRiver&&abs(p.z)<6.4?.035:.015)
 if(bankCells.size&&!['home','options','locker','garage','workshop','dealer'].includes(mode)){
  let s=sin(a),c=cos(a),lift=0
  for(let u of [-.66,.66])for(let v of [-.74,.74])lift+=bankHeight(p.x+c*u+s*v,p.z-s*u+c*v)
  p.y+=min(1.56,lift*.195)
 }
 let n=slope(p.x,p.z)
 mower.quaternion.copy(lean.setFromUnitVectors(axisUp,n)).multiply(heading.setFromAxisAngle(axisUp,a))
}
function incline(x,z,a){return (altitude(x-sin(a),z-cos(a))-altitude(x+sin(a),z+cos(a)))/2}
const foliageWind={value:0},breeze=foliageWind,gust={value:1}
const catalog=window.fieldFiles.land
const texCatalog={"bladeTex": "media/bladeTex-ef202eeb8f8f.jpg", "leafy": "media/leafy-cfa40bc9d941.jpg", "lawn": "media/lawn-a79cc5ed65af.jpg", "lawnN": "media/lawnN-7000e2ccd479.jpg", "highland": "media/highland-57b8041bfe0d.jpg", "steel": "media/steel-c6b6739eac2c.jpg", "steelRough": "media/steelRough-756308485ce7.jpg", "metalNormal": "media/metalNormal-994f851a84d5.jpg", "light": "media/light-00916308cdfc.jpg", "bark": "media/bark-920fa0bed0c9.jpg", "barkN": "media/barkN-0d5e691e8ad8.jpg", "stone": "media/stone-8ff1965aa166.jpg", "stoneN": "media/stoneN-57cb2210951a.jpg", "oakleaf": "media/oakleaf-261e7d7a5ac7.jpg", "oakcut": "media/oakcut-4f143e2dda8a.png", "firleaf": "media/firleaf-8c0833a10e4f.jpg", "fircut": "media/fircut-3f399629337e.png", "bladeAlpha": "media/bladeAlpha-e58b3052aad2.png"},maps={},shapes={},textureJobs=[]
function tex(name,srgb=false){
 if(maps[name])return maps[name]
 let map
 if(typeof Image==='undefined')map=new T.Texture()
 else textureJobs.push(new Promise((done,fail)=>{
  map=new T.TextureLoader().load(texCatalog[name],done,undefined,()=>fail(new Error('Unreadable texture '+name)))
 }))
 maps[name]=map;map.wrapS=map.wrapT=T.RepeatWrapping;map.flipY=false;map.anisotropy=3
 if(srgb)map.colorSpace=T.SRGBColorSpace
 return map
}
function readArray(s,kind=Float32Array){
 const data=atob(s),b=new Uint8Array(data.length)
 for(let i=0;i<b.length;i++)b[i]=data.charCodeAt(i)
 return new kind(b.buffer)
}
function shape3(name){
 if(shapes[name])return shapes[name]
 const data=catalog[name],g=new T.BufferGeometry()
 for(let [i,k,l] of [[0,'position',3],[1,'normal',3],[2,'uv',2]])g.setAttribute(k,new T.BufferAttribute(readArray(data[i]),l))
 g.setIndex(new T.BufferAttribute(readArray(data[3],Uint16Array),1))
 return shapes[name]=g
}
const understory=tex('leafy',true)
const groundTex=tex('lawn',true),wildTex=tex('highland',true),metalSurface=tex('steel'),metalNormal=tex('metalNormal'),steelRough=tex('steelRough')
const env=tex('light',true);env.mapping=T.EquirectangularReflectionMapping;env.flipY=true
const obstacleMeshes=[]

// TreeGen Studio 2.14.0, adapted from ProcThreeTree src/wind.js and
// src/skin-motion.js. Copyright (c) 2026 SamG-Coder and contributors.
// MIT license in CREDITS.txt. Shared GPU motion for the Poly Haven meshes.
const treeWind={
 tgTime:{value:0},tgStrength:{value:0},tgBreeze:{value:new T.Vector2(1,0)},
 tgFlutter:{value:1},tgSnow:{value:0},
 tgHits:{value:Array.from({length:4},()=>new T.Vector4(0,0,0,0))}
}

// Pack the same bend weights on all levels of detail before sharing vertices.
// A fir's trunk and needles have different vertical offsets in the source scans.
function weightTree(g,pine,part){
 const p=g.attributes.position,flex=new Uint8Array(2*p.count)
 const height=pine?13.5:4.52,spread=pine?2.85:1.95
 for(let i=0;i<p.count;i++){
  let y=p.getY(i)
  if(pine)y=part==='crown'?y*1.32-5.45:part==='trunk'?y*1.25-4.05:y
  p.setY(i,y)
  const t=clamp((y-.35)/height,0,1)
  const limb=clamp((hypot(p.getX(i),p.getZ(i))-.21)/spread,0,1)
  flex[i*2]=Math.round(255*t*t)
  flex[i*2+1]=Math.round(255*limb*smoothStep(.7,2.4,y))
 }
 g.setAttribute('tgBend',new T.BufferAttribute(flex,2,true))
}

function treeShader(material,leaves){
 const original=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'-treegen-'+leaves
 material.onBeforeCompile=function(shader,renderer){
  original.call(this,shader,renderer)
  Object.assign(shader.uniforms,treeWind)
  shader.vertexShader=`
   uniform vec2 tgBreeze;
   uniform float tgTime,tgStrength,tgFlutter,tgSnow;
   uniform vec4 tgHits[4];
   attribute vec2 tgBend;
   ${leaves?'attribute vec4 tgLeaf;':''}
  `+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec2 tgRoot=modelMatrix[3].xz;
   // Invert the horizontal basis, including scale. Wind stays in world
   // space even though every tree has a different heading and height.
   vec2 tgX=modelMatrix[0].xz,tgZ=modelMatrix[2].xz;
   mat2 tgLocal=mat2(tgZ.y,-tgX.y,-tgZ.x,tgX.x)/(tgX.x*tgZ.y-tgX.y*tgZ.x);
   vec2 tgWind=normalize(tgLocal*tgBreeze);
   float tgOffset=dot(tgRoot,vec2(.21,.33));
   float tgGust=sin(1.72*tgTime+tgOffset);
   float tgScale=length(tgX);
   float tgSway=tgStrength*tgBend.x*(.084+.112*tgGust+.047*sin(2.45*tgTime+tgOffset));
   vec2 tgMove=tgWind*tgSway*(.6+.4/tgScale);
   float tgBranch=sin(2.91*tgTime+tgOffset+dot(position.xz,vec2(.35,.22)));
   tgMove+=tgWind*tgBend.y*(.022+.058*tgBranch)*tgStrength/tgScale;
   // A collision displaces this crown only. The bottom of the trunk stays fixed.
   vec2 tgShock=vec2(0.);
   for(int i=0;i<4;i++){
    vec2 gap=tgHits[i].xy-tgRoot;
    tgShock+=tgHits[i].zw*(1.-step(.01,dot(gap,gap)));
   }
   tgMove+=tgLocal*tgShock*(tgBend.x+.29*tgBend.y);
   transformed.xz+=tgMove;
   transformed.y+=tgBend.y*(.038*tgBranch*tgStrength-.145*tgSnow);
   transformed.y-=dot(tgMove,tgMove)/max(1.,2.*position.y);
   ${leaves?`
    float tgPhase=6.283185*tgLeaf.y+tgOffset;
    float tgRate=8.+tgLeaf.z*7.;
    float tgT=tgTime*tgRate+tgPhase;
    float tgTip=tgLeaf.x*tgLeaf.x*tgLeaf.w*(.055+.13*tgLeaf.z);
    float tgWave=sin(tgT)+.34*sin(tgTime*tgRate*1.71+2.71*tgPhase);
    tgTip*=tgStrength*tgFlutter+1.8*length(tgShock);
    transformed+=tgTip*(.78+.27*tgGust)*(normal*tgWave+vec3(tgWind.x,.35,tgWind.y)*.48*cos(tgT));
   `:''}
  `)
 }
}
function treeDepth(material,leaves){
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:material.side})
 depth.alphaMap=material.alphaMap;depth.alphaTest=material.alphaTest
 treeShader(material,leaves);treeShader(depth,leaves)
 return depth
}

// Only active contacts take CPU time. Integrate the free response analytically
// from simulation time. Holding the controls against bark cannot keep exciting it.
const treeHits=treeWind.tgHits.value.map(vector=>({vector,tree:null,start:-Infinity}))
const touchingTrees=new Map()
function treeImpact(hit,angularVelocity){
 const [nx,nz,o]=hit
 if(mode!=='play'||(o[3]!=='fir'&&o[3]!=='oak')||touchingTrees.has(o))return
 const p=mower.position
 const vx=-sin(yaw)*speed+angularVelocity*(o[1]-p.z)
 const vz=-cos(yaw)*speed-angularVelocity*(o[0]-p.x)
 const approach=-nx*vx-nz*vz
 if(approach<.33)return
 touchingTrees.set(o,[p.x,p.z,yaw])
 const slot=treeHits.find(h=>h.tree===o)||treeHits.reduce((a,b)=>a.start<b.start?a:b)
 const power=clamp((.09+approach*.068)/o[2],.06,.84)
 slot.tree=o;slot.start=elapsed;slot.hz=o[3]==='fir'?7.6:9.4
 slot.dx=-nx*power;slot.dz=-nz*power;slot.vector.set(o[0],o[1],0,0)
 if(approach>1.05)scatterLeaves(o,slot)
}
function releaseTrees(){
 const p=mower.position
 for(const [o,[x,z,a]] of touchingTrees){
  if(hypot(p.x-x,p.z-z)>.32||abs(yaw-a)>.36)touchingTrees.delete(o)
 }
}
function updateTreeMotion(){
 // Keep weather transitions continuous. Do not multiply elapsed time by a
 // changing wind speed, which would make the whole forest jump on a front.
 const direction=.45+.19*sin(clock*.097)+.11*sin(clock*.36)
 treeWind.tgBreeze.value.set(cos(direction),sin(direction))
 treeWind.tgTime.value=clock
 treeWind.tgSnow.value=snowDepth
 treeWind.tgStrength.value=(.46+1.27*rainfall+.27*flakeRate+.13*cloudiness)*(1-.27*snowDepth)
 treeWind.tgFlutter.value=(quality?.68:.46)*(1-.61*snowDepth)
 for(const h of treeHits){
  if(!h.tree)continue
  const age=elapsed-h.start
  if(age>=2||age<0){h.tree=null;h.vector.set(0,0,0,0);continue}
  const response=Math.exp(-3.24*age)*sin(h.hz*age)
  h.vector.z=h.dx*response;h.vector.w=h.dz*response
 }
 updateFallingLeaves()
}

// A single, bounded draw call for loose leaves, petals or snow. Sample real
// canopy points rather than spawning a particle burst at the mower.
const canopyTrees=new Map(),leafFall=[],leafPose=new T.Object3D()
let leafBatch=null
function scatterLeaves(o,h){
 const tree=canopyTrees.get(o)
 if(!tree)return
 if(!leafBatch){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([0,0,-1,-.52,0,0,0,.2,0,.52,0,0,0,0,1],3))
  geo.setIndex([0,1,2,0,2,3,1,4,2,2,4,3]);geo.computeVertexNormals()
  leafBatch=new T.InstancedMesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide}),48)
  leafBatch.frustumCulled=false;leafBatch.count=0;scene.add(leafBatch)
 }
 const pts=tree.children[2].geometry.attributes.position
 const snowy=snowDepth>.22,pine=o[3]==='fir',pink=!pine&&tour===2
 const amount=min(16,Math.round(4+17*hypot(h.dx,h.dz)))
 for(let k=0;k<amount;k++){
  const i=4*Math.floor(Math.random()*pts.count/4)
  const origin=new T.Vector3().fromBufferAttribute(pts,i).multiply(tree.scale).applyQuaternion(tree.quaternion).add(tree.position)
  const tint=snowy?0xe9f4ff:pink?0xffbbce:pine?0x527b40:k%2?0x9db634:0x6e9528
  const size=(.062+.047*Math.random())*(snowy||pine||pink?.64:1)
  if(leafFall.length>=48)leafFall.shift()
  leafFall.push({origin,tint:new T.Color(tint),size,phase:Math.random()*2*pi,
   vx:h.dx*2.5,vz:h.dz*2.5,start:elapsed,fall:snowy?3.7:1.4+Math.random()*.88})
 }
}
function updateFallingLeaves(){
 if(!leafBatch)return
 leafBatch.visible=mode==='play'||mode==='pause'
 if(!leafBatch.visible||!leafFall.length)return
 let n=0
 for(const leaf of leafFall){
  const {origin,phase,size,fall,vx,vz}=leaf,t=elapsed-leaf.start
  const drift=1-Math.exp(-t*2.6),sweep=(t-drift/2.6)*treeWind.tgStrength.value
  const x=origin.x+vx*drift*.37+sweep*.8+.27*sin(phase+t*4)*drift
  const z=origin.z+vz*drift*.37+sweep*.4+.24*cos(phase+t*3)*drift
  const y=origin.y-fall*(t-drift/2.6)+.09*drift*sin(phase+t*5)
  if(y<=altitude(x,z)+.08||t>9)continue
  leafPose.position.set(x,y,z);leafPose.rotation.set(t*4+phase,t*2+phase,sin(phase+t*4))
  leafPose.scale.setScalar(size);leafPose.updateMatrix()
  leafBatch.setMatrixAt(n,leafPose.matrix);leafBatch.setColorAt(n,leaf.tint)
  leafFall[n++]=leaf
 }
 leafFall.length=leafBatch.count=n
 if(n){leafBatch.instanceMatrix.needsUpdate=true;leafBatch.instanceColor.needsUpdate=true}
}

let world=group(scene)
const backdrop=box(scene,0x608447,0,-.905,0,620,.45,620)
// Simplified Poly Haven trunk meshes. Rebuild clusters along the original canopy in local space.
function crown(pine){
 let key=pine?'fir':'oak',verts=readArray(catalog[key+'Leaves']),pos=[],col=[],uv=[],normal=[],indices=[],weights=[]
 let g=new T.BufferGeometry(),leafTex=tex(key+'leaf',true),alpha=tex(key+'cut')
 for(let i=0;i<verts.length;i+=3){
  let x=verts[i],y=verts[i+1],z=verts[i+2],a=pine?Math.atan2(x,z)+rand()*1.16-.58:rand()*6.28
  if(pine){
    // Allow broad, drooping lower branches. Fill in the centre between sprays.
    let radius=.88+rand()*.25
    if(i%4===0){x=-x*.78+.49;z=-z*.76;y-=.42}
    x*=radius;z*=radius
   }
   let h=(pine?1.79:.763)*(.7+.52*rand()),w=h*(pine?.94:.642),s=sin(a),c=cos(a)
  let tilt=pine?.86+rand()*1.13:.22+rand()*1.91,t=sin(tilt),u=cos(tilt),light=(.51+.42*rand())*(.48+.64*y/(pine?14:4))*(.82+.13*sin(x*5+y*3)+.14*cos(z*3-x))
  let rect=pine?(i%2?[.308,.384,.633,.801]:[.606,.448,.96,.84]):(i%2?[.003,.008,.427,.856]:[.507,.037,.829,.606])
  let start=pos.length/3
  for(let k=0;k<4;k++){
   let side=k===0||k===3?-1:1,j=k>1?1:0,d=(j-.43)*h
   // TreeGen _WIND layout. One phase and flexibility per spray, base pinned.
   weights.push(255*j,(i*47)%256,(pine?50:113)+(i*13)%100,Math.round(min(h,1)*255))
   pos.push(x+s*d*t+side*w*.5*c,y+d*u,z+c*d*t-side*w*.5*s)
   let up=pine?.61:.737,horiz=Math.sqrt(1-up*up);normal.push(s*horiz,up,c*horiz)
   let l=light*(j?1.88:1.21)*(pine?1.58:1.82)
   col.push(l*(pine?.85:.94),l*1.13,l*(pine?1.32:.87))
   uv.push(rect[side<0?0:2],rect[j?1:3])
  }
  indices.push(start,start+1,start+2,start,start+2,start+3)
 }
 for(let [k,v,l] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['color',col,3]])g.setAttribute(k,new T.Float32BufferAttribute(v,l))
 g.setIndex(indices)
 g.setAttribute('tgLeaf',new T.BufferAttribute(new Uint8Array(weights),4,true))
 weightTree(g,pine,'crown')
 let m=new T.MeshLambertMaterial({map:leafTex,alphaMap:alpha,vertexColors:true,alphaTest:.33,alphaToCoverage:true,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
  s.uniforms.frost=snowActive
  s.fragmentShader='uniform float frost;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   ${!pine&&tour===2?'float petal=smoothstep(.03,.31,diffuseColor.g); diffuseColor.rgb=mix(vec3(.18,.032,.053),vec3(1.,.62,.71),petal)*(.63+.39*vColor.r);':''}
   float gathering=smoothstep(.035,.51,diffuseColor.g+vColor.g*.11);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.77,.83)*(.57+.32*min(vColor.g,1.45)),frost*gathering*.84);`).replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
 }
 const canopy=new T.Mesh(lodSet(g,key+'Leaves'),m)
 canopy.customDepthMaterial=treeDepth(m,true)
 return canopy
}
function lodSet(g,key){
 if(g.userData.levels)return g
 let levels=[g]
 for(let [tier,fraction] of [['Mid',.53],['Low',.24]]){
  let next=new T.BufferGeometry()
  for(let [k,a] of Object.entries(g.attributes))next.setAttribute(k,a)
  if(key.endsWith('Leaves')){
   next.setIndex(g.index);next.setDrawRange(0,Math.floor(g.index.count*fraction/6)*6)
  }else next.setIndex(new T.BufferAttribute(readArray(catalog[key+tier],Uint16Array),1))
  levels.push(next)
 }
 for(let v of levels)v.userData.levels=levels
 return g
}
const woodM=new T.MeshStandardMaterial({map:tex('bark',true),normalMap:tex('barkN'),normalScale:new T.Vector2(.62,.62),roughness:.95,side:T.DoubleSide})
const barkDepth=treeDepth(woodM,false)
function arboreal(pine){
 let key=pine?'fir':'oak',p=new T.Group(),trunk=shape3(key+'Trunk'),branch=shape3(key+'Branch')
 for(let a of [trunk,branch]){
  let v=a.attributes.position,t=a.attributes.uv
  for(let i=0;i<v.count;i++)t.setXY(i,(v.getX(i)+v.getZ(i)*.64)*.91,v.getY(i)*.55)
  weightTree(a,pine,a===trunk?'trunk':'limb')
  let obj=new T.Mesh(lodSet(a,key+(a===trunk?"Trunk":"Branch")),woodM);obj.customDepthMaterial=barkDepth;p.add(obj)
 }
 p.add(crown(pine))
 p.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
 return p
}
const treeForms=[arboreal(false),arboreal(true)]
const stoneM=new T.MeshStandardMaterial({map:tex('stone',true),normalMap:tex('stoneN'),normalScale:new T.Vector2(.68,.68),roughness:.87})
function tree(p,x,z,s=1,pine=false){
 let plant=treeForms[+pine].clone(),base=altitude(x,z)
 let size=pine?.569*s:1.34*s
 plant.scale.set(size*(pine?1.51:1.11),size,size*(pine?1.51:1.11))
 for(const [i,part] of plant.children.entries()){
  part.customDepthMaterial=treeForms[+pine].children[i].customDepthMaterial
 }
 plant.position.set(x,base-.105,z);plant.rotation.y=(x*31+z)*3.14
 p.add(plant);obstacleMeshes.push(plant);return plant
}
function flowerbed(p,obstacle){
 const [x,z,r,kind]=obstacle
 if(kind==='cactus'){
  const g=group(p,x,altitude(x,z),z)
  const stem=(x,y,h,r)=>{
   cyl(g,0x397051,x,y,0,r,h);ball(g,0x53895e,x,y+h*.5,0,r,r,r)
   for(let j=0;j<8;j++)cyl(g,0x699453,x+r*.95*sin(j*.785),y,r*.95*cos(j*.785),.017,h)
  }
  stem(0,1.79,3.81,.246)
  for(let s of [-1,1]){
   let b=1.6+.34*s
   rod(g,0x467c52,[0,b,0],[.66*s,b+.2,0],.183);stem(.66*s,b+.76,1.34,.185)
   ball(g,0xd84e43,.66*s,b+1.64,0,.135,.1,.15)
  }
  bake(g)
 }else if(kind==='rock'){
  let stone=new T.Mesh(lodSet(shape3('rock'),'rock'),stoneM)
  stone.position.set(x,altitude(x,z)+r*.27,z);stone.scale.set(r*.84,r*.58,r*.95)
  stone.rotation.y=x*7.55;stone.castShadow=stone.receiveShadow=true;p.add(stone);obstacleMeshes.push(stone)
 }else canopyTrees.set(obstacle,tree(p,x,z,r*(.84+.19*sin(x*5+z)),kind==='fir'))
}
function forestLod(){
 let p=mower.position
 for(let o of obstacleMeshes){
  let d=o.position.distanceToSquared(p)
  o.visible=d<(quality?132:94)**2
  if(o.visible){
   let tier=d<(quality?24:16)**2?0:d<(quality?52:34)**2?1:2
   if(o.isMesh){
    o.castShadow=d<930;o.geometry=o.geometry.userData.levels[tier]
   }else for(let part of o.children){
    part.geometry=part.geometry.userData.levels[tier]
    part.castShadow=d<930
   }
  }
 }
}

function fence(x,z,n,a){
 let g=group(world,x,0,z);g.rotation.y=a
 for(let h of [.34,.97])box(g,0xe7c794,0,h,0,n,.16,.12)
 for(let i=0;i<=n*1;i++){
 let x=i*1-n*.5
 box(g,cream,x,.62,.08,.46,1.24,.13)
 box(g,cream,x,1.24,.08,.247,.247,.13).rotation.z=.785
 if(i%8===0){box(g,cream,x,.77,0,.32,1.54,.32);box(g,wood,x,1.55,0,.4,.11,.4)}
 }
}

let house=group(world,-36,0,-150)
box(house,0x72bcc2,0,2.2,0,12,4.4,6)
for(let i=0;i<15;i++)box(house,0x599faa,0,.2+i*.28,3,12,.032,.05)
for(let j of [-1,1]){
 let roof=box(house,0xad4737,0,5.32,j*1.85,13.1,.34,4.5);roof.rotation.x=j*.51
 box(house,cream,0,4.18,j*3.74,13.18,.3,.2)
 for(let i=-6;i<=6;i++)box(house,0xc95840,i,5.49,j*1.85,.075,.08,4.46).rotation.x=j*.51
 let x=3.65*j
 box(house,cream,x,2.3,3.1,2.42,2.23,.19);box(house,0x315274,x,2.3,3.21,2.13,1.98,.08)
 for(let k of [-1,1])box(house,0x235c66,x+k*1.48,2.3,3.16,.48,2.26,.15)
 box(house,cream,x,2.3,3.28,.1,2,.08);box(house,cream,x,2.3,3.28,2.2,.1,.08)
 box(house,wood,x,1.14,3.34,2.6,.41,.62)
 for(let i=0;i<12;i++)ball(house,[0xff7774,0xf9ca30,0xffeee1][i%3],x+rand()*2.2-1.1,1.47+rand()*.17,3.42,.18,.18,.18)
}
box(house,cream,0,1.58,3.14,2.18,3.16,.22);box(house,0xffaa34,0,1.5,3.29,1.85,3,.18)
ball(house,wood,.65,1.4,3.44,.1,.1,.1);box(house,0x9a5038,4.24,5.89,-.6,1,3,1)

// Porch, flower border, windmill and garden lanterns
for(let j of [-1,1]){
 box(house,cream,j*1.45,1.65,4,.14,3.3,.14)
 box(house,wood,j*1.45,3.32,4,.24,.18,.22)
 for(let i=0;i<4;i++)box(house,cream,j*3.6,2.95-i*.45,3.27,2.16,.025,.07)
}
box(house,0x397d78,0,3.58,3.6,3.66,.18,1.97).rotation.x=.2
box(house,cream,0,3.39,4.58,3.72,.15,.14)
for(let i=0;i<12;i++)box(house,0x58a8a1,-1.65+i*.3,3.68,3.58,.04,.06,1.94).rotation.x=.2
for(let i=0;i<4;i++)box(house,wood,0,.08+i*.12,4.54-i*.25,3.65,.18,.38)
const mill=group(world,13,0,-149)
mesh(mill,new T.CylinderGeometry(1.45,2.43,8,20),cream,0,4,0,1,1,1);peak(mill,0xde5940,0,9.1,0,2.15,2.6)
for(let i=0;i<4;i++)box(mill,0x2e4754,0,2+i*1.35,2.24-i*.16,.68,.87,.12)
let fan=group(scene,13,7.1,-146.4)
for(let j=0;j<4;j++){
 let arm=group(fan);arm.rotation.z=j*pi*.5
 box(arm,wood,0,2.53,0,.15,5.06,.17)
 box(arm,0xffefb6,.56,3.21,0,.98,3.64,.084)
 for(let i=0;i<6;i++)box(arm,0xcc7741,.56,1.5+i*.69,.06,1.08,.085,.12)
}
ball(fan,0xe2643c,0,0,.13,.51,.51,.38);bake(fan)

// A stage has a visible destination. Buildings and hay bales share the vehicle collision map.
const sites=[]
function landmarks(){
 const site=(x,z,w,d)=>{
  buildings.push([x,z,w,d])
  const g=group(scene,x,altitude(x,z),z)
  sites.push([g,w,d]);return g
 }
 if(tour){buildDestination(site);for(const [g] of sites)bake(g);return}
 for(let [i,[x,z,a]] of cottages.entries()){
  if(!layout.cottages.includes(cottages[i]))continue
  const h=site(x,z,3.33,2.66);h.rotation.y=a
  const wall=[0xf0cda2,0xb97658,0xe3e1bf,0x719698][i],roof=[0x953e30,0x374350,0x4d595e,0x884636][i]
  box(h,wall,0,1.23,0,6.3,4.32,5.04)
  box(h,0x5c554c,0,.32,0,6.44,.48,5.17)
  for(let j of [-1,1]){
   box(h,roof,j*1.77,4.22,0,4.13,.24,5.88).rotation.z=-j*.54
   for(let f of [-1,1])box(h,cream,j*1.77,4.17,f*2.92,4.18,.19,.16).rotation.z=-j*.54
   for(let t=0;t<11;t++)box(h,roof,j*1.77,4.35,t*.54-2.7,4.13,.048,.055).rotation.z=-j*.54
   for(let k of [-1,1]){
    box(h,cream,j*1.91,1.96,k*2.55,1.57,1.75,.12)
    box(h,0x30454c,j*1.91,1.96,k*2.63,1.36,1.54,.065)
    box(h,cream,j*1.91,1.96,k*2.69,.072,1.54,.05)
    box(h,cream,j*1.91,1.96,k*2.69,1.38,.082,.05)
    box(h,0x644531,j*1.91,1.04,k*2.72,1.71,.23,.32)
    for(let r=0;r<8;r++)ball(h,r%3?0x577d2a:0xd44737,j*1.91+(r-3.5)*.18,1.24,k*2.75,.16,.17,.16)
   }
  }
  for(let j=0;j<13;j++)box(h,wall,0,3.44+j*.144,0,6.3-j*.481,.16,5.05)
  box(h,0x7f4631,-1.98,4.59,-1,.72,2.61,.74);box(h,cream,-1.98,5.92,-1,.91,.18,.92)
  box(h,cream,0,1.32,2.58,1.55,2.68,.18)
  box(h,0x274644,0,1.22,2.69,1.29,2.43,.14);ball(h,0xfbb754,.45,1.17,2.81,.07,.07,.07)
 }
 for(let [x,z] of layout.orchard){
  // Slatted crates at the base of the fruit trees.
  const o=group(world,x+.38,altitude(x+.38,z+.33),z+.33)
  buildings.push([x+.38,z+.33,.411,.29])
  for(let j of [-1,1])for(let k=0;k<3;k++){
   box(o,0xb67c40,j*.39,.075+k*.12,0,.052,.103,.56)
   box(o,0xce9958,0,.075+k*.12,j*.264,.78,.103,.045)
  }
  for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++)ball(o,(j+k)%3?0xbc2e1b:0xdc5623,j*.15,.36+.04*cos(j*8+k),k*.14,.082,.092,.082)
 }
 for(let [x,z] of layout.windmill){
 const mill=site(x,z,3.4,3.4)
 cyl(mill,0xf0debb,0,4,0,3.28,9.65);peak(mill,0x8e3e2a,0,10,0,4.08,3.64)
 box(mill,0x302f27,0,1.7,3.18,1.85,3.66,.3)
 const wheel=group(scene,-32,altitude(-32,-25)+7.71,-21.44)
 for(let j=0;j<4;j++){
  let wing=group(wheel);wing.rotation.z=j*pi*.5
  box(wing,wood,0,3.2,0,.21,6.73,.24)
  box(wing,0xf6edd2,.64,4.2,0,1.17,4.86,.115)
  for(let i=0;i<7;i++)box(wing,wood,.61,2+i*.72,.094,1.29,.055,.05)
 }
 cyl(wheel,0x874125,0,0,.13,.55,.87).rotation.x=pi/2;bake(wheel);rotors.push(wheel);mill.userData.wheel=wheel
 }
 for(let [x,z] of layout.hay){
  let g=site(x,z,2.28,1.21)
  for(let i=-1;i<=1;i++){
   let y=i?.96:2.52
   cyl(g,0xe2b753,i*1.06,y,0,1.02,2.27).rotation.x=pi/2
   for(let j of [-1,1])cyl(g,0x987138,i*1.06,y,j*.73,1.047,.069).rotation.x=pi/2
  }
 }
 for(let [x,z] of layout.towers){
  const t=site(x,z,2.32,2.32)
  for(let j of [-2,2])for(let k of [-2,2])box(t,wood,j,4,k,.33,10,.33)
  box(t,0x794432,0,9,0,5.84,1.5,5.84);box(t,0x405456,0,10.4,0,5.34,1.42,5.34)
  peak(t,0x283943,0,12.1,0,4.75,2.27)
 }
 for(let [x,z] of layout.flags){
  const g=site(x,z,.19,.19);cyl(g,0xabb3b6,0,2.76,0,.094,6.24)
  for(let j=0;j<6;j++)box(g,0xee5834,.23+j*.4,5.13+j*.111,.16*sin(j),.44,1.51-j*.255,.056)
 }
 for(let [x,z] of layout.beacons){
  const g=site(x,z,2.8,2.8)
  for(let i=0;i<6;i++)cyl(g,i%2?0xeaddc5:0xc14332,0,1.29+i*2.61,0,2.79-i*.27,2.63)
  cyl(g,0x323940,0,15.77,0,2.22,.42);cyl(g,0xffc951,0,17,0,1.31,2.4)
  peak(g,0x3b4e52,0,18.71,0,2.05,1.84)
  halo(glows,x,altitude(x,z)+17,z,9,.75)
 }
 for(const [g] of sites)bake(g)
}

const marketLights=[],marketBuildings=[]
const glows=group(scene),lampMat=new T.MeshStandardMaterial({color:0xffd373,emissive:0xffb042}),lampGroup=group(scene)
function lamp(x,z){
 cyl(world,wood,x,1,z,.1,2.12);cyl(world,dark,x,2,z,.25,.14)
 cyl(lampGroup,cream,x,2.32,z,.19,.55);peak(world,dark,x,2.74,z,.36,.4);halo(glows,x,2.31,z,3.3,.9)
}
if(density>=25)for(let j of [-1,1]){
 fence((W+.62)*j,0,H*2+1,-j*pi/2);fence(0,(H+.53)*j,W*2+1,j>0?pi:0)
}
function barn(x,z,a,f){
 let h=group(world,x,0,z);h.rotation.y=a
 box(h,f,0,2.8,0,9,5.6,7)
 for(let j of [-1,1]){
  box(h,0x354b63,j*2.4,6.85,0,5.95,.31,8.35).rotation.z=-j*.555
  box(h,cream,j*2.4,6.85,4.2,5.99,.23,.2).rotation.z=-j*.555
  box(h,cream,j*4.45,2.8,3.53,.19,5.58,.21)
  box(h,cream,j*1.98,2.12,3.56,.23,4.26,.28)
  box(h,0x644438,j*.935,2,3.56,1.87,4,.2)
  for(let k of [-1,1])box(h,cream,j*.935,2,3.7,.12,4.26,.12).rotation.z=k*.43
 }
 for(let n=-9;n<=9;n++){let t=max(.02,(9-abs(n))*.293);box(h,f,n*.48,5.6+t*.5,0,.49,t,7)}
 box(h,cream,0,4.17,3.7,4.2,.24,.35);box(h,cream,0,6,3.57,1.66,1.56,.2)
 box(h,0x38516d,0,6,3.7,1.42,1.3,.12)
}
if(!tour&&density>=35)barn(26,149.2,pi,0xca5141)
if(!tour&&density>=75)barn(-173,21,pi/2,0xc16549)
if(tour||density<40)world.remove(house)
if(tour||density<65){world.remove(mill);fan.visible=false}
if(hasRiver){
for(let j of [-1,1]){
 box(world,0xb99863,0,-.18,j*6,336,.37,.3)
 for(let k=-167;k<168;k++){
  if((k*37+11*j+17000)%100>=density)continue
  if(bridges.some(b=>abs(k-b)<8.1))continue
  if(rand()<.58)ball(world,0x98a590,k,.04,j*5.86,.43+rand()*.36,.13+rand()*.25,.41)
  for(let l=0;l<4;l++)peak(world,rand()>.5?0x719c2e:0x87b335,k+rand()*.6,.18,j*(5.6+rand()*.36),.097,.48+rand()*.5).rotation.z=rand()*.46
 }
}
for(let x of bridges){
 for(let i=0;i<32;i++){
  let z=(i-15.5)*.397
  box(world,[0x9c7750,0xa37d58,0xb28b61,0x997658,0xab8861][Math.floor(rand()*5)],x,-.044,z,14.7,.148,.385)
  for(let j of [-1,1])box(world,0x454039,x+6.8*j,.031,z,.079,.009,.079)
 }
 for(let j of [-1,1]){
  box(world,wood,x+j*7.21,.77,0,.16,.16,12.74)
  box(world,wood,x+j*7.21,.42,0,.125,.1,12.74)
  for(let i=-3;i<=3;i++)box(world,wood,x+j*7.21,.45,i*2.13,.26,1.19,.26)
  for(let k of [-1,1])lamp(x+j*7.21,k*6.2)
 }
}
}
if(!tour&&density>=40)for(let x of [-39.65,-32.35]){
 halo(glows,x,2.26,-145.85,5,.58)
 box(glows,0xffbb51,x,2.3,-146.78,2.09,1.92,.037).material=lampMat
}
makeDepots();if(!tour)plantHorizon();landmarks()
if(lampGroup.children.length)bake(lampGroup).material=lampMat
// Keep contiguous objects in local draw groups so whole stretches of river bank can be culled.
{
 let cells=new Map()
 for(let o of [...world.children]){
  let k=Math.floor(o.position.x/40)+':'+Math.floor(o.position.z/40)
  if(!cells.has(k))cells.set(k,group(world))
  cells.get(k).add(o)
 }
 let shared=null
 for(let cell of cells.values()){
  let cluster=bake(cell)
  if(shared){cluster.material.dispose();cluster.material=shared}else shared=cluster.material
  world.add(cluster);world.remove(cell)
 }
}
const balloon=group(scene)
function plantHorizon(){
 seed=horizonSeed
 for(let j of [-1,1])for(let k=0;k<28;k++){
  const treeSize=1.1+rand()*.64
  if((k*11+7*j+28)%28<density*.28)tree(scene,k*12-162,j*154,treeSize,true)
  if((k*13+5*j+28)%28<density*.28)tree(scene,j*178,k*10-137,1.45,true)
 }
}
function ridges(){
 // Bands of irregular crags and high, broken snow lines.
 const pts=[],colors=[],lng=432
 for(let ring=0;ring<2;ring++){
 let lines=[]
 for(let h=0;h<=10;h++){
 let line=[]
 for(let k=0;k<lng;k++){
 let a=2*pi*k/lng,t=h*.1,r=1.08+.28*t+.06*ring+.046*sin(a*19+t*3)+.038*cos(a*7+t*2)
 let s=sin(a),c=cos(a),x=200*s*r,z=176*c*r
 let crown=39+sin(a*7+ring)*5+7*cos(13*a)+4*sin(a*27)+3.8*cos(a*41)+rand()*5+ring*10
 let y=Math.pow(t,1.35)*(crown+2.1*sin(a*41+8*t))*(ring?1.:.65)-3
 let col=new T.Color(tour===3?(ring?0xbb7356:0xa84c32):y>41+sin(a*22)*4?0xdce7ea:ring?0x6a7b87:0x4a625a)
 col.multiplyScalar(.72+.26*rand()+.12*cos(a*40))
 line.push([x,y,z,col])
 }
 lines.push(line)
 }
 for(let j=0;j<10;j++)for(let k=0;k<lng;k++){
 let u=(k+1)%lng,A=lines[j],B=lines[j+1]
 for(let p of [A[k],B[k],A[u],B[k],B[u],A[u]]){pts.push(...p.slice(0,3));colors.push(p[3].r,p[3].g,p[3].b)}
 }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
 let uv=[]
 for(let i=0;i<pts.length;i+=3)uv.push((pts[i]+pts[i+2])*.11,pts[i+1]*.12)
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const rockMat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,map:tex('stone',true)})
 // The distant ring keeps its detail on clear days. In heavy fog the
 // moving front still hides both ridges behind the same horizon colour.
 rockMat.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   vec3 stone=texture2D(map,vMapUv).rgb;
   diffuseColor.rgb*=.62+stone*1.61;`).replace('#include <fog_fragment>',`
   float veil=max(.0025,fogDensity-.0053)*vFogDepth;
   float aerial=1.-.93*exp(-veil*veil);
   gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,aerial);`)
 }
 const mountains=new T.Mesh(geo,rockMat)
 scene.add(mountains)
}
ridges()

function makeDepots(){
 for(let [x,z] of depots){
  let g=group(scene,x,0,z-7.6)
  box(g,0x365747,0,2.05,0,9.75,4.1,5.21)
  for(let j of [-1,1]){
   for(let v=-6;v<=6;v++)box(g,0x3e6556,j*4.89,2.03,v*.408,.076,4.05,.055)
   for(let x of [-4.82,4.82])box(g,0x988971,x,2.04,j*2.616,.181,4.12,.107)
   box(g,0x243634,j*4.924,2.43,0,.064,1.39,2.739)
   for(let q=-1;q<=1;q++)box(g,0x809aa3,j*4.969,2.43,q*.87,.055,1.21,.789)
   for(let q=-1;q<=1;q++)box(g,0x436358,q*2.68,2,-2.638,.157,4,.128)
   box(g,0x293b39,j*2,2.389,-2.682,2.525,1.364,.066)
   for(let q=-1;q<=1;q++)box(g,0x869c98,j*2+q*.77,2.389,-2.731,.683,1.23,.061)
  }
  for(let i=-12;i<=12;i++)box(g,0x557966,i*.39,2.04,2.63,.05,4.07,.08)
  box(g,0x222d32,0,2,2.75,6.9,4,.14)
  for(let k=0;k<12;k++)box(g,0x537677,0,.22+k*.29,2.85,6.52,.262,.12)
  for(let j of [-1,1]){
   box(g,0xb16437,j*4.51,2.1,3,.32,4.3,.31)
   box(g,cream,j*4.51,1.04,3.02,.36,1.03,.35)
   lamp(x+j*4.54,z-4.16)
   box(g,0x83422c,0,4.75,j*1.87,10.82,.29,4.15).rotation.x=j*.31
   for(let i=-5;i<=5;i++)box(g,0xb26247,i,4.91,j*1.87,.08,.08,4.16).rotation.x=j*.31
  }
  box(g,0xffc745,0,4.22,3.84,9.56,1.29,.21)
  let c=document.createElement('canvas');c.width=1024;c.height=128
  let q=c.getContext('2d');q.fillStyle='#182f29';q.fillRect(0,0,1024,128);q.font='900 84px Helvetica';q.fillStyle='#ffe07e';q.textAlign='center';q.fillText('$   GRASS MARKET',512,94)
  let texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace
  let sign=new T.Mesh(new T.PlaneGeometry(9.32,1.12),new T.MeshBasicMaterial({map:texture}));sign.position.set(x,4.22,z-3.63);scene.add(sign)
  let shed=bake(g);marketBuildings.push([g,sign])
  let flood=new T.SpotLight(0xffda93,0,15,.89,.8,1.7)
  flood.position.set(x,5.22,z-3.16);flood.target.position.set(x,0,z-1);marketLights.push(flood)
  const padGlow=halo(glows,x,3.53,z-3.41,3.6,.8,0xffd080)
  box(lampGroup,cream,x,3.52,z-3.4,2.8,.1,.2)
  let slab=box(world,0x837967,x,-.038,z,10,.13,7.06)
  for(let j of [-1,1]){
   box(world,0xffc42e,x+j*4.84,.047,z,.23,.04,7)
   box(world,0xffcf33,x,.047,z+j*3.38,9.74,.04,.23)
   for(let k=-4;k<=4;k++)box(world,0xffce32,x+j*4.24,.047,z+k*.73,.99,.042,.32).rotation.y=-j*.57
  }
  let ring=mesh(world,new T.TorusGeometry(2.22,.08,6,50),0xffd354,x,.091,z,1,1,1);ring.rotation.x=pi/2
  for(let side of [-1,1])box(world,0xffcc32,x+side*.51,.058,z+.08,.24,.052,1.54).rotation.y=side*.73
 }
}

// Render a reflected view of the valley, with a perturbed projected lookup.
const mirror=new T.PerspectiveCamera(),reflectVP=new T.Matrix4(),surface=-.19
const reflection=new T.WebGLRenderTarget(576,336,{depthBuffer:true})
const lakeU={rain:{value:0},haze:{value:0},uTime:{value:0},refl:{value:reflection.texture},project:{value:reflectVP},uSun:{value:new T.Vector3()},uHaze:{value:scene.fog.color},uNight:{value:0},uLight:{value:sun.color},uSky:{value:sky.material.uniforms.hi.value},live:{value:1}}
const noiseCode=`
float hash2(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+1.),f.x),f.y);}
`
const lakeM=new T.ShaderMaterial({uniforms:lakeU,vertexShader:`
 uniform float uTime;uniform mat4 project; varying vec3 wPos;varying vec4 proj;
 void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 float t=uTime;
 p.y+=.027*sin(1.28*p.x+1.7*p.z-t*1.6)+.019*sin(p.x*2.-p.z*3.1-t*1.82)+.011*sin(p.z*5.+p.x+t*1.45);
 wPos=p.xyz;proj=project*p;gl_Position=projectionMatrix*viewMatrix*p;
 }`,
fragmentShader:`uniform float uTime,uNight,live,rain,haze;uniform sampler2D refl;uniform vec3 uSun,uHaze,uLight,uSky;
 varying vec3 wPos;varying vec4 proj;
 ${noiseCode}
 float wave(vec2 p,float t){
 return .35*sin(p.x*1.37-p.y*2.6-t*1.7)+.16*sin(p.y*5.2+p.x*.89+t*1.59)+.12*sin(11.*p.y+3.1*p.x-2.*t)
 +.55*noise2(p*vec2(2.,5.)-vec2(t,.5*t))+.19*noise2(p*vec2(5.,16.)+vec2(-1.23*t,.2*t));
 }
 void main(){
 vec2 p=wPos.xz;float t=uTime;vec3 eye=normalize(cameraPosition-wPos);
 float dst=distance(cameraPosition,wPos),distAtt=1.-smoothstep(8.,55.,dst);
 vec2 delta=vec2(.047,0.);float h=wave(p,t);
 vec2 der=vec2(h-wave(p+delta,t),h-wave(p+delta.yx,t));
 vec2 rp=p*1.9,dp=fract(rp)-.5;
 float age=fract(hash2(floor(rp))+t*1.82);
 float ring=sin(75.*(length(dp)-age*.46))*exp(-abs(length(dp)-age*.46)*23.)*(1.-age)*rain;
 der+=ring*normalize(dp+vec2(.001))*.49;
 vec3 n=normalize(vec3(der.x*.65,1.,der.y*.55));
 float shallow=smoothstep(2.8,6.1,abs(p.y)+.5*noise2(1.8*p));
 float fres=.13+.8*pow(1.-clamp(dot(n,eye),0.,1.),3.);
 vec2 uv=proj.xy/max(.001,proj.w)*.5+.5;
 vec2 offset=vec2(der.x,der.y)*vec2(.134,.156)*(.43+.57*distAtt);
 vec3 r=texture2D(refl,clamp(uv+offset,.003,.997)).rgb;
 vec3 skyR=mix(uHaze,uSky,smoothstep(0.,.68,reflect(-eye,n).y));
 r=mix(skyR,r,live*.93);
 float sand=noise2(p*2.+der)+.26*noise2(p*11.);
 vec3 bed=mix(vec3(.012,.088,.093),vec3(.059,.235,.207),.38*noise2(.43*p)+shallow*.67);
 bed=mix(bed,vec3(.34,.42,.21)*(.72+.4*sand),shallow*.68);
 float caustic=pow(1.-abs(sin(p.x*3.+p.y*4.+2.6*h+sin(p.y*4.-t*.7))),7.);
 bed+=vec3(.11,.16,.1)*caustic*shallow;
 bed*=mix(vec3(1.),vec3(.13,.22,.39),uNight);
 float pier=min(min(abs(abs(p.x)-36.),abs(abs(p.x)-80.)),abs(p.x));
 pier=min(pier,abs(abs(p.x)-135.));float under=1.-smoothstep(6.8,7.68,pier);
 vec3 color=mix(bed,r,clamp(fres+.09,0.,1.));
 float ndh=max(0.,dot(reflect(-normalize(uSun),n),eye));
 float sparkle=pow(ndh,330.)*2.8+pow(ndh,42.)*.31;
 color+=vec3(.19)*abs(ring)+sparkle*(1.-rain)*uLight*(1.-.77*uNight);
 float foam=smoothstep(5.58,6.,abs(p.y)+.15*h+.24*noise2(p*5.+t*.5))*smoothstep(.3,.6,noise2(p*vec2(7.,19.)+der*3.-t));
 color+=foam*vec3(.84,.98,.89)*(.61-uNight*.43);
 color*=1.-.6*under;
 float glint=exp(-abs(pier-7.21)*1.83-abs(abs(p.y)-5.)*.63)*smoothstep(-.09,.24,h);
 color+=vec3(1.,.49,.14)*glint*uNight;
 gl_FragColor=vec4(mix(color,uHaze,1.-exp(-dst*dst*haze*haze)),1.);
 #include <colorspace_fragment>
 }`})
const water=new T.Mesh(new T.PlaneGeometry(365,12.5,455,38),lakeM)
water.visible=hasRiver;water.rotation.x=-pi/2;water.position.y=surface;scene.add(water)
const aim=new T.Vector3(),axisY=new T.Vector3(0,1,0)
let lastWater=-20
function riverPass(){
 if(!hasRiver)return
 lakeU.uTime.value=clock;lakeU.uNight.value=night;lakeU.uSun.value.copy(sun.position).sub(sun.target.position).normalize()
 lakeU.live.value=quality&&abs(camera.position.z)<37&&(camera.position.z*camera.getWorldDirection(aim).z<0||abs(camera.position.z)<13)?1:0
 if(!lakeU.live.value)return
 const moved=abs(camera.position.x-mirror.position.x)+abs(camera.position.z-mirror.position.z)+abs(camera.position.y+mirror.position.y-2*surface)
 if(Math.abs(clock-lastWater)<(moved<.022?.16:.052)&&moved<1.1)return
 lastWater=clock
 mirror.position.copy(camera.position);mirror.position.y=2*surface-camera.position.y
 camera.getWorldDirection(aim);aim.y*=-1;aim.add(mirror.position)
 mirror.up.copy(axisY).applyQuaternion(camera.quaternion);mirror.up.y*=-1;mirror.lookAt(aim)
 mirror.projectionMatrix.copy(camera.projectionMatrix);mirror.updateMatrixWorld(true)
 reflectVP.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
 const temp=[water,field,greenSurface,tireMarks,bugs,butterflies,backdrop,rainGroup,snowfall]
 const flags=temp.map(o=>o.visible);temp.forEach(o=>o.visible=false)
 sky.position.copy(mirror.position);renderer.shadowMap.autoUpdate=false
 renderer.setRenderTarget(reflection);renderer.render(scene,mirror);renderer.setRenderTarget(null)
 sky.position.copy(camera.position);renderer.shadowMap.autoUpdate=true
 temp.forEach((o,i)=>o.visible=flags[i])
}
// Procedural color variation breaks up large surfaces in sun and shade.
function roughen(m,strength){
 m.customProgramCacheKey=()=>String(strength)
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 terrainP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nterrainP=(modelMatrix*vec4(transformed,1.)).xyz;')
  s.fragmentShader=noiseCode+'\nvarying vec3 terrainP;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec2 texCoord=terrainP.xy+terrainP.zy*vec2(.57,-.2)+terrainP.xz*vec2(.25,.7);
  float grit=noise2(texCoord*14.)*.31+noise2(texCoord*2.8)*.38+noise2(texCoord*.7)*.31;
  float grain=noise2(terrainP.xz*vec2(2.2,82.)+vec2(0.,grit*4.));
  grit+=.46*(grain-.5)*(1.-smoothstep(.03,.3,abs(terrainP.y)));
  diffuseColor.rgb*=1.+(grit-.60)*${strength.toFixed(2)};
  diffuseColor.rgb*=mix(.68,1.,smoothstep(0.,1.,terrainP.y));`)
 }
}
if(world.children.length)roughen(world.children[0].material,.61)
const marketLamp=new T.SpotLight(0xffddab,0,16,.88,.67,1.65)
scene.add(marketLamp,marketLamp.target)
function marketLighting(p,dx,dz,L){
 let closest=1e5
 depots.forEach(([x,z],i)=>{
  let dist=hypot(p.x-x,p.z-z)
  if(dist<closest){
   closest=dist;marketLamp.position.copy(marketLights[i].position);marketLamp.target.position.copy(marketLights[i].target.position)
  }
  // Keep the chase camera clear of the shed when turning away.
  const u=x-p.x,v=z-7.6-p.z,t=clamp((u*dx+v*dz)/(L*L),0,1)
  const blocked=t>.04&&abs(u-dx*t)<5.32&&abs(v-dz*t)<3.67
  for(let part of marketBuildings[i])part.visible=!blocked
 })
 marketLamp.intensity=night*104*clamp((42-closest)/12,0,1)
}

const bugs=group(scene),butterflies=group(scene)
for(let i=0;i<Math.round(.54*density);i++)halo(bugs,rand()*24-12,.5+rand()*1.3,rand()*29-14.5,.35,.95,0xffed74)
for(let i=0;i<Math.round(.2*density);i++){
 let b=group(butterflies);b.userData={x:rand()*186-93,z:rand()*150-75}
 for(let s of [-1,1]){
  let wing=group(b);ball(wing,dark,s*.122,0,0,.155,.031,.14);ball(wing,[0xffac16,0xffedef,0x56caff][i%3],s*.122,.014,0,.13,.03,.116)
  ball(wing,cream,s*.10,.012,.11,.083,.022,.082)
  bake(wing).castShadow=false
 }
}
function animateGarden(){
 fan.rotation.z=clock*.33
 if(bugs.visible)bugs.children.forEach((v,i)=>{v.position.y=1+.62*sin(i+clock*.7);v.material.opacity=.65+.35*sin(3*clock+i)})
 if(butterflies.visible)butterflies.children.forEach((b,i)=>{
 let t=clock*.75+2*i;b.position.set(b.userData.x+1.9*cos(t),1.25+.42*sin(2.7*t)+.13*sin(t*8),b.userData.z+1.58*sin(t))
 b.rotation.y=-t;b.children[0].rotation.z=-.3-.82*sin(t*21);b.children[1].rotation.z=-b.children[0].rotation.z
 })
}

const mower=group(scene),body=group(mower),driver=group(mower),rearLights=[],extraWheels=models.map(()=>[])
const light=new T.SpotLight(0xffefcb,100,19,.76,.68,1.45)
light.position.set(0,1.7,-1.96);light.target.position.set(0,0,-7);mower.add(light,light.target)
const iron=0x353838,tyre=0x1d2021,steel=0xabb3b6,black=0x121517,vinyl=0x292c2d
const machineMaterials=[]
function surfaceMesh(obj,kind){
 const m=obj.material,g=obj.geometry,pos=g.attributes.position,n=g.attributes.normal,uv=[]
 const isTire=kind==='rubber',paint=kind==='paint'
 // Project each face in its local dominant plane. Detail remains fixed to spinning parts.
 for(let i=0;i<pos.count;i++){
  let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),u=abs(n.getX(i)),v=abs(n.getY(i)),w=abs(n.getZ(i))
  let q=isTire?2.46:.97
  uv.push((u>w&&u>v?z:x)*q,(v>w&&v>u?z:y)*q)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 m.envMap=env;m.userData.power=isTire?.13:paint?.78:.95;m.envMapIntensity=m.userData.power
 m.metalness=paint?.37:isTire?.055:.65;m.normalMap=metalNormal;m.normalScale.setScalar(isTire?.72:paint?.168:.31)
 m.roughnessMap=steelRough;m.roughness=paint?.57:isTire?1:.76
 machineMaterials.push(m)
 m.onBeforeCompile=s=>{
  s.uniforms.wearMap={value:metalSurface};s.uniforms.wetness=finishWet
  s.fragmentShader='uniform sampler2D wearMap;uniform float wetness;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec3 grime=texture2D(wearMap,vNormalMapUv).rgb;
  diffuseColor.rgb*=clamp(.81+.42*grime.g,.72,1.19)*(1.-wetness*.15);`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  roughnessFactor=clamp(roughnessFactor*(1.-wetness*.44),${isTire?'.57':'.18'},1.);`)
 }
 m.customProgramCacheKey=()=>kind
 return obj
}
const finishWet={value:0}
function enamel(mat){
 mat.metalness=.32
 mat.onBeforeCompile=s=>{
  s.uniforms.shine=finishWet;s.uniforms.horizon=sky.material.uniforms.lo
  s.fragmentShader='uniform float shine;uniform vec3 horizon;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 dir=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
  float fres=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.);
  outgoingLight+=horizon*smoothstep(-.15,.25,dir.y)*(.045+fres*.38)*(1.+shine*.72);
  #include <opaque_fragment>`)
 }
}
// Optimized, attributed vehicle meshes. Each draw group has its own finish and wheel pivot.
const realMachines=Array.from({length:6},(_,i)=>window.fieldFiles["tractor"+i])
const machineData=[],vehicleMaps={}
function machineParts(id){
 if(machineData[id])return machineData[id]
 let [parts,images]=realMachines[id]
 for(const key in images){let name='vehicle'+id+'_'+key;texCatalog[name]=images[key];vehicleMaps[name]=tex(name,true)}
 return machineData[id]=parts.map(([role,key,w,pivot,vertices,colors,faces])=>{
  let v=readArray(vertices,Int16Array),n=v.length/8,g=new T.BufferGeometry()
  let pos=new Float32Array(3*n),norm=new Float32Array(3*n),uv=new Float32Array(2*n)
  for(let i=0;i<n;i++){
   for(let j=0;j<3;j++){pos[3*i+j]=v[8*i+j]/8000;norm[3*i+j]=v[8*i+3+j]/32767}
   uv[2*i]=v[8*i+6]/4096;uv[2*i+1]=v[8*i+7]/4096
  }
  for(let [k,d,l] of [['position',pos,3],['normal',norm,3],['uv',uv,2]])g.setAttribute(k,new T.BufferAttribute(d,l))
  g.setAttribute('color',new T.BufferAttribute(readArray(colors,Uint8Array),3,true))
  g.setIndex(new T.BufferAttribute(readArray(faces,n>65535?Uint32Array:Uint16Array),1))
  g.userData.asset=true
  return [g,role,vehicleMaps['vehicle'+id+'_'+key]||null,w,pivot]
 })
}
function mountMachine(id,color){
 const finish=new T.Color(color),hubs=new Map()
 for(let [geo,role,map,w,pivot] of machineParts(id)){
  let glass=role==='glass',photo=role==='photo',tire=role==='tire',ref=role==='matte'
  let m=new T.MeshStandardMaterial({vertexColors:true,map,side:glass?T.FrontSide:T.DoubleSide,roughness:tire?.86:ref?.51:glass?.135:photo?.62:.39,metalness:glass?.41:tire?.01:photo?.05:.235,envMap:env})
  if(glass)Object.assign(m,{transparent:true,opacity:.46,depthWrite:false})
  if(photo)m.color.setScalar(id===0?1.24:1.02)
  if(id===3&&tire)m.color.setScalar(1.13)
  if(role==='paint')m.color.copy(finish).multiply(new T.Color(1/.028,1/.211,1/.035))
  if(role==='cover')m.color.copy(finish).multiplyScalar(2.1)
  if(role==='field'||photo){
   let active=finishes[id]>=0
   m.customProgramCacheKey=()=>photo?'scan':'bodywork'
   m.onBeforeCompile=s=>{
    s.uniforms.finish={value:finish};s.uniforms.paintOn={value:active?1:0}
    s.fragmentShader='uniform vec3 finish;uniform float paintOn;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 rgb=diffuseColor.rgb;
     float painted=smoothstep(.014,.09,${photo?'rgb.r-max(rgb.g,rgb.b)':'rgb.g-max(rgb.r,rgb.b)'});
     diffuseColor.rgb=mix(rgb,finish*(.18+2.0*max(rgb.g,rgb.r)),painted*paintOn);`)
   }
  }
  m.userData.power=glass?1.45:tire?.14:photo?.19:ref?.54:.62
  machineMaterials.push(m)
  let o=new T.Mesh(geo,m);o.castShadow=!glass;o.receiveShadow=true
  if(w){
   // Share the same pivot across the rim, fasteners and tire, even when
   // they are stored under different materials in the source model.
   if(!hubs.has(w)){
    const hub=group(body,...pivot)
    hubs.set(w,hub)
    addWheel(id,hub,pivot[1]+(id===5?.006:0),abs(w)===(id===5?1:2))
   }
   hubs.get(w).add(o)
  }else body.add(o)
 }
 driver.scale.setScalar([.946,1.089,.774,.78,.8,.776][id]);driver.position.z=[.487,.585,.694,-.084,0,-1][id]
}

// Tyre shoulders, rolling tread and pressed rims cover the contact patches missing from the scans.
let mileage=0,cleats=null,cleatLoop=null
function rollingTyre(id,side,front){
 const vintage=id===0
 let [x,z,r,w]=vintage?(front?[.558,-.994,.312,.224]:[.51,.987,.424,.424]):(front?[.685,-1.197,.352,.316]:[.693,1.095,.478,.455])
 let pivot=group(body,x*side,r-.01,z),g=group(pivot),metal=group(pivot)
 let profile=[[.52,-.42],[.75,-.511],[.886,-.47],[.963,-.369],[.98,-.27],[.981,.27],[.963,.37],[.924,.43],[.863,.49],[.734,.535],[.576,.512],[.516,.469],[.526,.40],[.52,-.42]]
 let section=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a*r,b*w)),44)
 mesh(g,section,0x2d2b28,0,0,0,1,1,1).rotation.z=-side*pi/2
 for(let q=0;q<32;q++)for(let sign of [-1,1]){
  let a=q*pi/16+sign*.022
  let block=box(g,q%4===0?0x373634:0x32312e,w*sign*.221,.98*r*cos(a),.98*r*sin(a),.48*w,r*.058,r*.088)
  block.rotation.x=a;block.rotation.y=sign*.32
 }
 let rim=vintage?0xb1ad91:0xb1a995
 for(let [rad,t,offset,f] of [[.54,.093,.438,rim],[.424,.075,.477,0x756e65],[.306,.055,.532,rim],[.164,.082,.579,0x383634]]){
  cyl(metal,f,side*w*offset,0,0,rad*r,t).rotation.z=pi/2
 }
 for(let i=0;i<5;i++)cyl(metal,steel,side*(w*.532+.03),.235*r*cos(i*1.257),.235*r*sin(i*1.257),.014,.027).rotation.z=pi/2
 surfaceMesh(bake(g,.97),'rubber');surfaceMesh(bake(metal,.51),'metal')
 addWheel(id,pivot,r,front)
}
function trackGear(){
 cleats=new T.InstancedMesh(new T.BoxGeometry(.695,.058,.072),new T.MeshStandardMaterial({color:0x292a28,roughness:.88}),4*32)
 cleats.frustumCulled=false;cleats.receiveShadow=cleats.castShadow=true;body.add(cleats)
 cleatLoop=new T.CatmullRomCurve3([[0,0],[.48,0],[.72,.11],[.8,.3],[.729,.491],[.222,1.16],[0,1.284],[-.222,1.16],[-.729,.491],[-.8,.3],[-.72,.11],[-.48,0]].map(([z,y])=>new T.Vector3(0,y,z)),true)
 cleatLoop.updateArcLengths()
}
const trackMx=new T.Matrix4(),treadPos=new T.Vector3(),along=new T.Vector3()
function scrollTracks(){
 if(!cleats)return
 let dist=cleatLoop.getLength()
 for(let side=0;side<2;side++)for(let i=0;i<32;i++){
  let u=((i/32+trackTravel[side]/dist)%1+1)%1
  let v=cleatLoop.getPointAt(u,treadPos),d=cleatLoop.getTangentAt(u,along)
  trackMx.makeRotationX(-Math.atan2(d.y,d.z))
  for(let j=side;j<4;j+=2)cleats.setMatrixAt(i*4+j,trackMx.setPosition(j%2?.875:-.875,v.y,(j>1?1.293:-1.077)+v.z))
 }
 cleats.instanceMatrix.needsUpdate=true
}
function details(id,p,m,g,k){
 if(id<2){
  for(let side of [-1,1]){
   rollingTyre(id,side,true);rollingTyre(id,side,false)
   let tail=id===1?1.39:1.28
   rounded(m,0x312e28,side*.335,id===1?.964:.88,tail,.217,.078,.074,.023)
   rounded(p,0xaa2613,side*.335,id===1?.969:.885,tail+.032,.182,.055,.038,.014)
   rearLights.push(halo(body,side*.335,id===1?.968:.884,tail+.051,.37,.15,0xff300a))
  }
  for(let [z,y] of (id===1?[[-1.197,.35],[1.095,.472]]:[[-.994,.31],[.987,.408]])){
   cyl(m,0x373a3a,0,y,z,.061,id===1?1.26:.989).rotation.z=pi/2
   for(let j of [-1,1])rod(m,iron,[.275*j,.495,z*.75],[.44*j,y,z],.048)
  }
  rounded(m,iron,0,id===1?.964:.88,id===1?1.353:1.25,.864,.068,.101,.024)
  // Curved backrest fitted against the scan and steel seat runners.
  let y=id===0?1.088:1.515,z=id===0?1.141:1.226
  for(let j=-5;j<=5;j++){
   let v=box(g,0x24231f,j*.062,y,z-j*j*.00335,.068,.351,.112)
   v.rotation.x=.19;v.rotation.y=j*.087
   if(abs(j)===3)rod(m,0x393834,[j*.063,y-.286,z-.162],[j*.063,y+.02,z+.045],.019)
  }
  rounded(g,0x252521,0,y+.172,z+.011,.646,.079,.162,.038)
  if(id===0){
   rod(m,0x434037,[0,.69,-.125],[0,1.326,.101],.026)
   let a=group(g,0,1.325,.1);a.rotation.x=.34
   mesh(a,new T.TorusGeometry(.211,.016,7,36),0x171918,0,0,0,1,1,1).rotation.x=pi/2
   for(let i=0;i<3;i++)rod(a,0x484236,[0,0,0],[.212*sin(i*2.094),0,.212*cos(i*2.094)],.012)
  }
 }
 if(id===2)for(const side of [-1,1]){
  fieldWheel(side,true);fieldWheel(side,false)
 }
 if(id===3)trackGear()
 if(id===2||id===3){
  let z=id===3?-2.214:-1.725
  for(let j=-9;j<=9;j++)box(m,0x36373b,j*.035,.93,z+.071*(j*j/81),.013,.436,.04)

 }
}

let signature='',reels=[]
const wings=[],suspensionPoint=new T.Vector3()
// The middle panel fits between (or in front of) the axles. Reserve the
// swept area of the steered tires. The folding wings keep their full depth.
const centerPanels=[
 [-.625,.5],[-2.52,-1.615],[-.241,.452],[-.211,.45],[-.73,.097],
 null,null,null,[-.72,.02],[-3.03,-2.227]
]
function fit(id){
 preview=id
 let k=kits[id],stamp=id+':'+k.join('')+':'+finishes[id]
 if(stamp===signature)return
 signature=stamp;if(cleats)cleats.dispose();cleats=null
 body.traverse(o=>{if(o.isMesh){if(!o.geometry.userData.asset)o.geometry.dispose();o.material.dispose()}})
 wings.length=0;machineMaterials.length=0;body.clear();rearLights.length=0;extraWheels.forEach(q=>q.length=0);reels.length=0
 let p=group(body),m=group(body),g=group(body)
 let color=paints[finishes[id]]?.[1]??models[id].color
 let harv=id===5
 let Wd=width(id)
 shade(body,0,.027,0,[3.3,3.77,3.9,4.1,3.24,4.4,1.7,2.1,3.8,5][id],[4.8,5.1,5.7,6.1,4.2,6.8,2.5,2.8,4.6,7][id],.93)
 if(id>=6)buildMachine(id,color,p,m,g)
 else{mountMachine(id,color);details(id,p,m,g,k)}
 if(!walking(id))driver.scale.multiplyScalar(1.157)
 rider.turn=rider.look=0
 fitLamps(id,m,k)
 if(id===1||id===5)for(let j of [-1,1]){
  rod(m,iron,[.49*j,.45,-1.33],[.66*j,.31,-1.85],.048)
  rod(m,steel,[.43*j,.79,-1.36],[.65*j,.41,-1.78],.029)
 }
 const dz=deckOffset(id)
 const [nose,tail]=centerPanels[id]??[dz-.615,dz+.615]
 const centerZ=(nose+tail)/2,depth=(tail-nose)/1.23
 const root=coreSpan(id),reach=Wd/2-root,segments=reach>3.25?2:1
 const leftAndRight=[]
 if(!walking(id))for(let side of [-1,1]){
  const pivot=group(body,side*root,.251,dz)
  const link=addHardware(body,'ram',side*(root-.245),.694,centerZ+.07*depth)
  for(let j of [-1,1])addHardware(body,'joint',side*root,.349,centerZ+j*.345*depth)
  let extension=group(pivot)
  wings.push({pivot,side,extension,link,dz,reach,root})
  for(let k=0;k<segments;k++)leftAndRight.push([k?extension:pivot,side,reach/segments,side*(k+.5)*reach/segments,k===segments-1])
 }
 if(!walking(id))for(let [parent,side,span,x,tip] of [[body,0,root*2,0,false],...leftAndRight]){
  const level=side?group(parent,x,-.251,0):group(parent,0,0,centerZ)
  if(!side)level.scale.z=depth
  let cover=group(level),blackout=group(level),gearbox=group(level)
  rounded(blackout,black,0,.176,0,span-.014,.194,1.137,.079)
  rounded(cover,color,0,.294,0,span-.018,.167,1.18,.064)
  rounded(gearbox,iron,0,.23,0,span-.015,.043,1.19,.018)
  let n=max(1,Math.round(span/.96))
  for(let i=0;i<n;i++){
   let cx=span*((i+.5)/n-.5),r=min(.196,span/n*.27)
   cyl(gearbox,iron,cx,.40,0,r,.093)
   cyl(gearbox,steel,cx,.455,0,r*.49,.04)
   for(let j=0;j<6;j++)cyl(gearbox,steel,cx+.76*r*sin(j*pi/3),.45,.76*r*cos(j*pi/3),.013,.023)
  }
  for(let j of [-1,1]){
   box(cover,color,0,.39,j*.301,span*.86,.046,.071)
   box(gearbox,iron,span*.378*j,.347,.49,.061,.071,.197)
   box(cover,0xffb330,j*span*.36,.283,-.598,min(.16,span/5),.061,.021)
   cyl(gearbox,steel,j*span*.364,.42,.30,.023,.027)
  }
  cyl(gearbox,0x515356,0,.165,.552,.084,span*.80).rotation.z=pi/2
  if(tip){
   let x=side*(span*.5-.116)
   cyl(blackout,tyre,x,.159,.615,.158,.178).rotation.z=pi/2
   rod(gearbox,iron,[x,.379,.35],[x,.17,.62],.045)
   box(gearbox,steel,x,.268,0,.047,.115,.955)
   for(let k=0;k<6;k++)cyl(gearbox,steel,x,.382,-.42+k*.147,.018,.027)
   // Striped perimeter marker visible from behind when the mower is folded.
   box(gearbox,black,0,.276,.594,span*.818,.145,.036)
   let strips=max(2,Math.round(span/.194))
   for(let j=0;j<strips;j++)box(cover,j%2?0xf4b52e:0xf7ead7,((j+.5)/strips-.5)*span*.79,.28,.615,span*.53/strips,.105,.016).rotation.z=side*.27
  }
  if(side){
   let v=-side*span*.28
   for(let j of [-1,1])rod(gearbox,iron,[v,.426,j*.311],[0,.464,0],.038)
   cyl(gearbox,steel,0,.47,0,.049,.319).rotation.x=pi/2
  }
  if(harv){
   let reel=group(level,0,.551,-.556)
   rod(reel,steel,[-span*.491,0,0],[span*.491,0,0],.052)
   for(let i=-1;i<=1;i++)cyl(reel,iron,i*span*.46,0,0,.376,.042).rotation.z=pi/2
   for(let j=0;j<7;j++){
    let a=j*2*pi/7
    box(reel,0xe6a426,0,.336*cos(a),.336*sin(a),span*.974,.052,.062).rotation.x=a
   }
   bake(reel,.41);reels.push([reel,side])
  }
  surfaceMesh(bake(cover,.26),'paint');surfaceMesh(bake(gearbox,.46),'metal');surfaceMesh(bake(blackout,.86),'rubber')
 }
 surfaceMesh(bake(p,.26),'paint');surfaceMesh(bake(m,.46),'metal');surfaceMesh(bake(g,.86),'rubber')
}
const rodEnd=new T.Vector3(),ramUp=new T.Vector3(0,1,0)
function animateDeck(menu){
 let t=menu?0:stateOfFold(preview),angle=hingeAngle(t)
 for(let [r,side] of reels)if(!menu&&(!side||t<.025)&&!plowing)r.rotation.x=-clock*6
 for(let {pivot,side,extension,link,dz,reach,root} of wings){
  let pt=suspensionPoint.set(side*(root+reach),0,dz).applyQuaternion(mower.quaternion).add(mower.position)
  let rise=altitude(pt.x,pt.z)-pt.y
  let tilt=clamp(Math.atan2(rise,reach),-.32,.32)*(1-easeJoint(t))
  pivot.rotation.z=side*(angle+tilt)
  if(reach>3.25){
   let retract=easeJoint(clamp((t-.37)/.63,0,1))
   extension.position.set(-side*(reach-2.91)*retract,-.276*easeJoint(clamp(t*2,0,1)),0)
  }
  rodEnd.set(side*min(.486,reach*.44),.204,0).applyQuaternion(pivot.quaternion).add(pivot.position).sub(link.position)
  link.scale.y=rodEnd.length();link.quaternion.setFromUnitVectors(ramUp,rodEnd.normalize())
 }
}
function machineTick(menu){
 walker.visible=walking(preview)&&mode!=='locker'&&(menu||view!==1)
 if(walker.visible)poseWalker(menu)
 driver.visible=driver.visible&&preview!==4&&!walking(preview);driver.position.y=[-.093,.062,.447,.561,0,.534,0,0,.075,.52][preview]+body.position.y
 if(driver.visible)poseRider(preview)
 scrollTracks()
 animateDeck(menu)
 forestLod()
 for(let v of machineMaterials)v.envMapIntensity=(1-.83*night)*(1-.52*cloudiness)*v.userData.power
}

// Rotate about the vehicle's vertical steering axis, then roll around the
// steered axle. With XYZ order the spinning axle also rotates the steering axis.
function addWheel(id,hub,radius,steer){
 hub.rotation.order='YXZ'
 extraWheels[id].push([hub,radius,steer])
}
const trackTravel=[0,0]
function advanceWheels(dx,dz,angle,turn,dt){
 const mid=yaw-angle*.5,forward=-dx*sin(mid)-dz*cos(mid),lateral=dx*cos(mid)-dz*sin(mid)
 if(unit===3){
  trackTravel[0]+=forward-.875*angle
  trackTravel[1]+=forward+.875*angle
 }
 const steering=turn*.30*(speed<-.05?-1:1)*(unit===5?-1:1)
 for(const [hub,radius,steer] of extraWheels[unit]){
  if(steer)hub.rotation.y+=(steering-hub.rotation.y)*(1-Math.exp(-12*dt))
  const {x,z}=hub.position,a=hub.rotation.y
  const distance=(forward+angle*x)*cos(a)-(lateral+angle*z)*sin(a)
  hub.rotation.x=(hub.rotation.x-distance/radius)%(2*pi)
 }
}

// Fieldmaster tires use a closed carcass. Each curved tread bar follows the
// shoulder so the entire rolling surface stays within one radius of the hub.
function fieldWheel(side,front){
 const r=front?.552:.706,w=front?.365:.51
 const hub=group(body,side*(front?.785:.745),r-.014,front?-.846:1.226)
 const rubber=group(hub),metal=group(hub)
 function turn(parent,tint,section){
  const geo=new T.LatheGeometry(section.map(([radius,width])=>new T.Vector2(radius*r,width*w)),64)
  mesh(parent,geo,tint,0,0,0,1,1,1).rotation.z=-side*pi/2
 }
 const wall=[[.486,.401],[.521,.44],[.56,.46],[.58,.47],[.635,.495],[.72,.51],
  [.801,.492],[.869,.46],[.91,.411],[.933,.348],[.94,.274],[.943,.15]]
 turn(rubber,0x262728,[...wall.map(([d,x])=>[d,-x]),[.946,0],...wall.slice().reverse(),[.486,-.401]])
 for(const radius of [.56,.655,.717,.788,.827]){
  const x=radius<.6?.46:radius<.78?.506:radius<.8?.494:.48
  turn(rubber,0x333332,[[radius+.009,x-.013],[radius,x+.009],[radius-.009,x-.011]])
 }
 const tread=[],indices=[]
 const cross=[[-.061,-.033],[-.049,.032],[-.034,.051],[.035,.051],[.05,.034],[.061,-.033]]
 const rows=front?16:19
 for(let j=0;j<rows;j++)for(const flank of [-1,1]){
  const start=tread.length/3,n=cross.length
  // The mirrored shoulder has the opposite winding.
  function face(a,b,c){
   if(flank>0)indices.push(a,c,b)
   else indices.push(a,b,c)
  }
  // Stagger the two rows, with the leading edge of the V at the centre line.
  for(const [i,[x,arc,base]] of [[.016,0,.946],[.19,.105,.942],[.344,.216,.933],[.424,.292,.893],[.48,.346,.812]].entries()){
   for(const [k,[d,h]] of cross.entries()){
    const a=2*pi*j/rows+flank*.033+arc+d
    const radius=(base+h)*r
    tread.push(x*w*flank,radius*cos(a),radius*sin(a))
    if(i){
     const u=start+(i-1)*n+k,v=start+(i-1)*n+(k+1)%n
     face(u,u+n,v);face(v,u+n,v+n)
    }
   }
  }
  for(let k=1;k<n-1;k++){
   const end=start+4*n
   face(start,start+k,start+k+1);face(end,end+k+1,end+k)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(tread,3));geo.setIndex(indices);geo.computeVertexNormals()
 mesh(rubber,geo,0x343535,0,0,0,1,1,1)
 const gold=0xe8ad27
 turn(metal,gold,[[.001,-.25],[.37,-.25],[.462,-.415],[.527,-.447],[.528,.414],[.536,.468],[.53,.491],
  [.503,.49],[.49,.465],[.483,.32],[.453,.268],[.414,.246],[.345,.249],[.279,.31],[.236,.355],[.001,.358]])
 function cap(tint,offset,rad,depth,y=0,z=0,sides=32){
  const g=new T.CylinderGeometry(rad,rad,depth,sides)
  mesh(metal,g,tint,side*w*offset,y,z,1,1,1).rotation.z=pi/2
 }
 cap(0x9d7022,.354,r*.24,.036)
 cap(gold,.391,r*.217,.034)
 cap(0x343536,.449,r*.133,.114)
 cap(0x5c5d58,.447+.058/w,r*.086,.013)
 for(let j=0;j<8;j++){
  const a=j*pi/4,y=cos(a)*r*.179,z=sin(a)*r*.179
  cap(0x574731,.391+.019/w,.029,.012,y,z,14)
  cap(0xb9b7a7,.391+.032/w,.021,.019,y,z,6)
 }
 surfaceMesh(bake(rubber,.92),'rubber')
 surfaceMesh(bake(metal,.43),'metal')
 addWheel(2,hub,r,front)
}

// All dimensions are relative to the chassis. Nose, tail, roof and mount heights differ by vehicle.
const lampMounts=[
 [-1.30,1.00,1.34,.93,-1.03,1.29,.32],
 [-1.69,1.15,1.46,1.08,-1.21,1.59,.36],
 [-1.765,1.27,1.79,1.48,.12,2.60,.43],
 [-2.30,1.38,2.24,1.44,-.71,2.80,.48],
 [-1.32,.72,1.37,.79,-.89,1.08,.38],
 [-1.97,1.27,1.82,1.57,-1.49,2.69,.52],
 [-.31,.37,.63,.46,.12,.66,.236],
 [-.38,.35,.69,.49,.06,.67,.32],
 [-1.17,.78,1.25,.92,.88,2.08,.49],
 [-1.89,1.26,2.12,1.24,.21,2.84,.61]
]
function vehicleSpot(color,range,angle,falloff){
 const s=new T.SpotLight(color,0,range,angle,.68,falloff)
 mower.add(s,s.target);return s
}
const fogPair=[vehicleSpot(0xffb749,13,.83,1.38),vehicleSpot(0xffb749,13,.83,1.38)]
const reverseBeam=vehicleSpot(0xe6f6ff,12,.97,1.5)
let lightMode=get('lamps',false),fogPower=0,mainPower=0
const lenses=[],mistFans=[]
// A thin scattering volume over each low beam, feathered at the edges and the road.
function mistBeam(x,y,z,side){
 const geo=new T.CylinderGeometry(.074,2.38,7.6,24,1,true)
 geo.rotateX(pi/2);geo.translate(0,0,-3.8);geo.scale(1,.31,1)
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,
  uniforms:{level:{value:0}},
  vertexShader:`varying vec3 p,v,n;
  void main(){p=position;vec4 mv=modelViewMatrix*vec4(p,1.);v=-mv.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform float level;varying vec3 p,v,n;
  void main(){
   float t=-p.z/7.6;
   float edge=abs(dot(normalize(v),normalize(n)));
   float a=level*(.24+.76*edge)*(1.-smoothstep(.0,1.,t))*smoothstep(-.6,-.12,p.y);
   gl_FragColor=vec4(1.,.67,.26,a*.28);
  }`
 })
 const obj=new T.Mesh(geo,mat);obj.position.set(x,y,z);obj.rotation.order='YXZ';obj.rotation.set(-.084,-side*.28,0)
 body.add(obj);mistFans.push(obj)
}
function fitLamps(id,m,k){
 lenses.length=0;mistFans.length=0
 const [z,h,tail,rearHeight,roof,top,w]=lampMounts[id]
 function panel(x,y,z,wid,ht,kind,col,dir=-1){
  rounded(m,0x171d21,x,y,z,wid+.052,ht+.052,.117,.027)
  rounded(m,0x696e6d,x,y,z+dir*.052,wid+.012,ht+.012,.031,.014)
  const lens=rounded(body,col,x,y,z+dir*.074,wid,ht,.025,.01)
  lens.material=new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:0,metalness:.18,roughness:.19})
  const glow=halo(body,x,y,z+dir*.109,kind==='bar'?1.43:kind==='fog'?1.16:.8,0,col)
  lenses.push({lens,glow,kind})
 }
 for(let j of [-1,1]){
  panel(j*w*.67,h,z,.207,.101,'main',0xffedc7)
  if(id>=2){
   rod(m,iron,[j*w*.55,rearHeight-.17,tail-.61],[j*w,rearHeight,tail],.046)
   panel(j*w,rearHeight,tail,.201,.074,'tail',0xff280c,1)
  }
  rod(m,black,[j*w*.49,h-.09,z+.25],[j*w*.67,h,z],.035)
  if(k[11]){
   const lh=walking(id)?.31:id===5?1.15:id===4?.49:.666,lx=j*(w+.052)
   rod(m,black,[j*w*.64,lh+.06,z+.23],[lx,lh,z],.046)
   panel(lx,lh,z-.045,.166,.098,'fog',0xffbe48)
   mistBeam(lx,lh,z-.14,j)
   const lamp=fogPair[j>0?1:0]
   lamp.position.set(lx,lh,z-.15);lamp.target.position.set(lx+j*2.23,-.16,z-6.1)
  }
  if(k[12])rod(m,iron,[j*.305,top-.31,roof+.285],[j*.305,top+.06,roof],.038)
  if(k[13]){
   rod(m,iron,[j*w*.8,rearHeight-.14,tail-.24],[j*w,rearHeight+.147,tail],.04)
   panel(j*w,rearHeight+.168,tail,.162,.088,'reverse',0xc9eaff,1)
  }
 }
 if(k[12]){
  panel(0,top+.066,roof,.866,.096,'bar',0xe6f4ff)
  for(let i=-5;i<=5;i++)box(m,black,i*.077,top+.066,roof-.092,.009,.117,.013)
 }
 if(k[14]){
  let x=-.42,y=top+.178,b=roof+.355
  rod(m,iron,[x,top-.25,b],[x,y,b],.04)
  cyl(m,black,x,y,b,.119,.062)
  const lens=cyl(body,0xff900d,x,y+.104,b,.096,.152)
  lens.material=new T.MeshStandardMaterial({color:0xff900d,emissive:0xff7700,roughness:.27})
  const glow=halo(body,x,y+.154,b,1.27,0,0xff9509)
  lenses.push({lens,glow,kind:'beacon'})
 }
 reverseBeam.position.set(0,rearHeight+.18,tail+.1);reverseBeam.target.position.set(0,-.5,tail+5.55)
}
function updateLamps(){
 const k=kits[preview],show=mode==='workshop'&&equipmentTab===4
 const [z,h,,,roof,top]=lampMounts[preview]
 const fog=show?1:smoothStep(.435,.855,mist)
 fogPower=k[11]?fog:0
 mainPower=lightMode||show?1:max(night,.71*rainfall,.68*mist,.33*flakeRate)
 const bar=k[12]*mainPower,reverse=k[13]*(show?1:smoothStep(0,.79,-speed))
 light.position.set(0,k[12]?max(h,top):h+.21,z-.14)
 light.target.position.set(0,-.24,z-(k[12]?10:7))
 light.angle=.66+(k[12]?.27:0);light.distance=17+6*k[10]+k[12]*6
 light.color.set(k[12]?0xe2f0ff:0xffebc2)
 light.intensity=(99+44*k[10]+156*k[12])*mainPower*(1-.33*fogPower)
 for(const s of fogPair)s.intensity=66*fogPower
 for(const f of mistFans){f.visible=fogPower>.005;f.material.uniforms.level.value=fogPower}
 reverseBeam.intensity=119*reverse
 const pulse=.16+.84*Math.pow(.5+.5*cos(clock*6.4),5)
 const levels={main:mainPower,fog:fogPower,bar,tail:keys[' ']?1:.17+.34*mainPower,reverse,beacon:pulse}
 for(let {lens,glow,kind} of lenses){
  const f=levels[kind]
  lens.material.emissiveIntensity=f*(kind==='tail'?1.25:2.7)
  glow.material.opacity=f*(kind==='beacon'?.83:kind==='tail'?.51:.55)
  glow.visible=f>.012
 }
}
function lampHud(){
 const fog=fogPower>.025
 $('lampLabel').textContent=fog?'Fog lights':up[13]&&speed<-.1?'Reverse':lightMode?'Lights on':mainPower>.05?'Auto lights':'Auto'
 $('lampSwitch').className=fog?'fogLit':mainPower>.05?'lampLit':''
}
function cycleLights(){
 if(mode!=='play')return
 lightMode=!lightMode;put('lamps',lightMode);lampHud()
 message((lightMode?'Headlights on':'Automatic headlights')+(up[11]?'  ·  Fog lights automatic':''))
}
$('lampSwitch').onclick=cycleLights

// Driver appearance is shared across vehicles. Clothing is paid for once, separately from paint.
const gear=[
 ['Field jacket',0,0x425c4f,0xe0af53],['Road crew',950,0xe76d19,0xffde57],
 ['Alpine parka',1750,0x265388,0xe5caaa],['Orchard bibs',2400,0xb03827,0x253b52],
 ['Night shift',3800,0x252834,0x91eae4]
]
const swatchColors=[
 [0xf4c599,0xe3a67b,0xc58358,0x985f3e,0x75442d,0x4a2a20],
 [0x231b19,0x49322a,0x884531,0xe3b975,0x858789,0xe4dfd7],
 [0x415442,0x263143,0xb4352e,0xdc8620,0x236183,0x6c4ea4,0x108783,0xb75072,0xe8e1cc,0x1c2022],
 [0x243d53,0x303331,0x746148,0x465b4c,0x6b8494,0x412d30]
]
const styles=['Short crop','Ponytail','Curls','Beard'],hats=['Field cap','Knit beanie','No hat','Safety helmet']
const og=(saved||legacy).operator
const profile=og?.fit||[0,2,1,0,0,0,0,1],wardrobe=og?.wardrobe||[0]
let tryOn=profile.slice(),lockerReturn='home',turnLook=0
const operatorSave=()=>({fit:profile,wardrobe})
const mannequin=group(scene),podium=group(scene)
const standTex=0x273e3c
cyl(podium,standTex,0,.244,0,.95,.48)
cyl(podium,0xc5e4bf,0,.45,0,.957,.014)
cyl(podium,0x536260,0,.495,0,.876,.025)
bake(podium,.67)
mannequin.scale.setScalar(1.18)
function dressScene(){
 let show=mode==='locker'
 // Keep the same lighting layout to avoid a shader recompilation on the first drag.
 mannequin.visible=podium.visible=show;body.visible=!show
 if(show){
  poseLocker()
  sun.position.set(4,5,-5).normalize().multiplyScalar(43).add(mower.position)
  sun.intensity=2.37;hemi.intensity=2.55
  light.intensity=fogPair[0].intensity=fogPair[1].intensity=reverseBeam.intensity=0
 }
}
function openLocker(){
 lockerReturn=mode;tryOn=profile.slice();turnLook=-.27;Object.assign(fitCam,viewState());state('locker')
}
function closeLocker(){if(lockerReturn==='play')beginLockerDrive();else state(lockerReturn)}
function beginLockerDrive(){state('play');playEngine(false);camYaw=yaw}
function endFitting(){tryOn=profile.slice();turnLook=0}
function fitOut(){
 let id=tryOn[0],price=wardrobe.includes(id)?0:gear[id][1]
 if(mode!=='locker'||cash<price)return false
 if(price){cash-=price;wardrobe.push(id)}
 profile.splice(0,8,...tryOn);persist();chime(620);showLocker()
 $('fitHint').textContent='Outfit saved for all your machines.'
 return true
}
function showLocker(){
 let id=tryOn[0],cost=wardrobe.includes(id)?0:gear[id][1]
 $('fitCash').textContent=money(cash)
 $('wearName').textContent=gear[id][0]
 $('outfits').replaceChildren();$('colors').replaceChildren()
 function button(row,name,sel,click){
  let b=document.createElement('button');b.className=sel?'wearSelected':'';b.textContent=name;b.onclick=()=>{click();showLocker()};row.appendChild(b);return b
 }
 gear.forEach(([name,price,color],i)=>{
  let b=button($('outfits'),name,i===id,()=>{tryOn[0]=i;tryOn[3]=[0,3,4,2,1][i]})
  b.innerHTML='<span style="background:#'+color.toString(16).padStart(6,'0')+'"></span>'+name+'<small>'+(profile[0]===i?'Worn':wardrobe.includes(i)?'Owned':money(price))+'</small>'
 })
 ;['Skin','Hair','Jacket','Pants'].forEach((name,row)=>{
  let line=document.createElement('div'),label=document.createElement('strong');label.textContent=name;line.appendChild(label)
  swatchColors[row].forEach((c,i)=>{
   let b=button(line,'',tryOn[row+1]===i,()=>tryOn[row+1]=i)
   b.style.background='#'+c.toString(16).padStart(6,'0');b.title=name+' '+(i+1)
  })
  $('colors').appendChild(line)
 })
 $('hairStyle').textContent=styles[tryOn[5]]+'  ›';$('hatStyle').textContent=hats[tryOn[6]]+'  ›'
 $('shades').textContent=tryOn[7]?'Shades on':'Shades off'
 $('wearIt').disabled=cost>cash;$('wearIt').textContent=cost?'Buy & wear   '+money(cost):'Save look'
 $('fitHint').textContent=cost>cash?'Earn '+money(cost-cash)+' more to buy this outfit.':cost?'One purchase unlocks this outfit for your fleet.':'Choose colors and accessories, then save your look.'
}
$('driverHome').onclick=$('driverWork').onclick=openLocker
$('wearIt').onclick=fitOut;$('fitBack').onclick=closeLocker

for(let [id,j,n] of [['hairStyle',5,styles.length],['hatStyle',6,hats.length],['shades',7,2]])$(id).onclick=()=>{tryOn[j]=(tryOn[j]+1)%n;showLocker()}

// Blender armature in metres, converted to the game's Y-up coordinates.
// Each vertex stores position, normal, dye channel, occlusion tint and two bone influences.
const groundskeeper=window.fieldFiles.keeper
const keeperParts=new Map()
function readGarment(name){
 if(keeperParts.has(name))return keeperParts.get(name)
 const [v,f]=groundskeeper.parts[name]
 const points=readArray(v,DataView)
 const piece={points,count:points.byteLength/16,triangles:readArray(f,Uint16Array)}
 keeperParts.set(name,piece)
 return piece
}
function workwear(set){
 const [outfit,skin,hair,jacket,pants,style,hat,shades]=set
 const palette={...groundskeeper.palette}
 ;[skin,hair,jacket,pants].forEach((choice,i)=>palette[['skin','hair','cloth','denim'][i]]=swatchColors[i][choice])
 const parts=['face','uniform'],vest=outfit===1||outfit===4
 palette.shell=vest?gear[outfit][2]:outfit===3?palette.denim:palette.cloth
 palette.trim=gear[outfit][3]
 if(vest)parts.push('vest')
 if(outfit===2)parts.push('parka')
 if(outfit===3)parts.push('bibs')
 if(shades)parts.push('shades')
 if(hat!==2)parts.push('earmuffs',['cap','beanie',null,'helmet'][hat])
 if(hat===2)parts.push(style===2?'curls':'crop')
 if(style===1||style===3)parts.push(style===1?'tail':'beard')
 const channels=Object.keys(palette)
 const dyes=Object.entries(palette).map(([key,value])=>{
  if(key==='panel')return new T.Color(palette.shell).multiplyScalar(.58)
  return new T.Color(value)
 })
 const pieces=parts.map(readGarment)
 const count=pieces.reduce((n,p)=>p.count+n,0)
 const pos=new Float32Array(3*count),normal=new Int8Array(3*count),color=new Float32Array(3*count)
 const indices=new Uint16Array(pieces.reduce((n,p)=>n+p.triangles.length,0))
 const surface=new Float32Array(2*count)
 const bones=new Uint8Array(4*count),weights=new Uint8Array(4*count)
 let base=0,k=0
 for(const {points:p,triangles,count:n} of pieces){
  for(let i=0;i<n;i++){
   const off=i*16,v=base+i,j=v*3,b=v*4,c=dyes[p.getUint8(off+9)]
   for(let a=0;a<3;a++){
    pos[j+a]=p.getInt16(off+a*2,true)/10000
    normal[j+a]=p.getInt8(off+a+6)
   }
   const dye=channels[p.getUint8(off+9)]
   const finish=['lens','steel','brass','eye','iris'].includes(dye)
   surface[v*2]=finish?.29:dye==='skin'?.68:.86
   surface[v*2+1]=['shell','denim','cloth','panel','hood'].includes(dye)?1:0
   color[j]=c.r*p.getUint8(off+10)/168
   color[j+1]=c.g*p.getUint8(off+11)/168
   color[j+2]=c.b*p.getUint8(off+12)/168
   bones[b]=p.getUint8(off+13);bones[b+1]=p.getUint8(off+14)
   weights[b+1]=p.getUint8(off+15);weights[b]=255-weights[b+1]
  }
  for(const i of triangles)indices[k++]=base+i
  base+=n
 }
 const g=new T.BufferGeometry()
 g.setIndex(new T.BufferAttribute(indices,1))
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setAttribute('normal',new T.BufferAttribute(normal,3,true))
 g.setAttribute('finish',new T.BufferAttribute(surface,2))
 g.setAttribute('color',new T.BufferAttribute(color,3))
 g.setAttribute('skinIndex',new T.BufferAttribute(bones,4))
 g.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true))
 return g
}

// Only one avatar can appear at a time. Keep its bones and joint buffers when
// switching between the locker, a cab and a walk-behind mower.
function createKeeper(){
 const bones=[],rest=[],joints={}
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,envMap:env,envMapIntensity:.18})
 // Sample the cloth in the bind pose. Mipmaps soften the weave at driving distance.
 const weave=new Uint8Array(128*128*4)
 let seed=711
 for(let i=0;i<weave.length;i+=4){
  const x=i/4%128,y=Math.floor(i/512)
  seed=(seed*16807)%2147483647
  weave[i]=weave[i+1]=weave[i+2]=128+32*sin((x+y)*pi*.5)+19*cos(x*pi)+80*(seed/2147483647-.5)
  weave[i+3]=255
 }
 const fabric=new T.DataTexture(weave,128,128)
 fabric.wrapS=fabric.wrapT=T.RepeatWrapping
 fabric.generateMipmaps=true;fabric.minFilter=T.LinearMipmapLinearFilter;fabric.magFilter=T.LinearFilter;fabric.needsUpdate=true
 material.onBeforeCompile=shader=>{
  shader.uniforms.fabric={value:fabric}
  const vary='varying vec4 keeperFinish;\n'
  shader.vertexShader='attribute vec2 finish;\n'+vary+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   keeperFinish=vec4((position.xy+position.zy*vec2(.73,.26))*4.,finish);`)
  shader.fragmentShader='uniform sampler2D fabric;\n'+vary+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    float weave=texture2D(fabric,keeperFinish.xy).r-.502;
    diffuseColor.rgb*=1.+weave*keeperFinish.w*.81;`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=keeperFinish.z;`)
 }
 const mesh=new T.SkinnedMesh(new T.BufferGeometry(),material)
 mesh.name='Groundskeeper';mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false
 for(const [name,parent,x,y,z] of groundskeeper.joints){
  const b=new T.Bone();b.name=name
  rest.push(new T.Vector3(x,y,z))
  b.position.set(x,y,z)
  if(parent>=0)b.position.sub(rest[parent])
  ;(parent<0?mesh:bones[parent]).add(b)
  joints[name]=b;bones.push(b)
 }
 mesh.bind(new T.Skeleton(bones))
 let stamp=''
 function wear(parent,set){
  if(mesh.parent!==parent)parent.add(mesh)
  if(stamp!==set.join(',')){
   mesh.geometry.dispose();mesh.geometry=workwear(set);stamp=set.join(',')
  }
 }
 const qa=new T.Quaternion(),qb=new T.Quaternion(),pos=new T.Vector3(),next=new T.Vector3()
 function sample(name,phase,mix=1){
  const clip=groundskeeper.clips[name],frame=(phase%1)*clip.length
  const i=Math.floor(frame),t=frame-i,a=clip[i],b=clip[(i+1)%clip.length]
  bones[0].position.lerp(pos.fromArray(a).lerp(next.fromArray(b),t),mix)
  for(let j=0;j<bones.length;j++){
   const start=3+j*4
   qa.fromArray(a,start).normalize().slerp(qb.fromArray(b,start).normalize(),t)
   bones[j].quaternion.slerp(qa,mix)
  }
 }
 // Forward kinematics in mesh space keeps the solver independent of camera,
 // ground pitch, and each vehicle's cab scale.
 const points=bones.map(()=>new T.Vector3()),rotations=bones.map(()=>new T.Quaternion())
 function evaluate(){
  for(let j=0;j<bones.length;j++){
   const p=groundskeeper.joints[j][1]
   points[j].copy(bones[j].position);rotations[j].copy(bones[j].quaternion)
   if(p>=0){
    points[j].applyQuaternion(rotations[p]).add(points[p])
    rotations[j].premultiply(rotations[p])
   }
  }
 }
 // Adjust two links without stretching. Match the authored joint bend plane
 // and retain the world-space glove or boot angle at the end of the chain.
 const axis=new T.Vector3(),pole=new T.Vector3(),upper=new T.Vector3(),lower=new T.Vector3()
 const upperQ=new T.Quaternion(),lowerQ=new T.Quaternion()
 function reach(name,target,endAngle){
  const i=bones.indexOf(joints[name]),p=groundskeeper.joints[i][1]
  const a=bones[i+1].position,b=bones[i+2].position
  axis.subVectors(target,points[i])
  const d=clamp(axis.length(),abs(a.length()-b.length())+.0001,a.length()+b.length()-.00001)
  axis.normalize()
  pole.subVectors(points[i+1],points[i])
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  const along=(a.lengthSq()-b.lengthSq()+d*d)/(2*d)
  upper.copy(axis).multiplyScalar(along).addScaledVector(pole,Math.sqrt(max(0,a.lengthSq()-along*along)))
  lower.copy(axis).multiplyScalar(d).sub(upper)
  upperQ.setFromUnitVectors(pos.copy(a).normalize(),upper.normalize())
  lowerQ.setFromUnitVectors(pos.copy(b).normalize(),lower.normalize())
  bones[i].quaternion.copy(qa.copy(rotations[p]).invert()).multiply(upperQ)
  bones[i+1].quaternion.copy(upperQ.invert()).multiply(lowerQ)
  bones[i+2].quaternion.copy(lowerQ.invert()).multiply(endAngle||rotations[i+2])
 }
 return {mesh,bones,joints,points,rotations,sample,wear,evaluate,reach}
}
const keeper=createKeeper()
const walkCenter=1.623,walker=group(mower,0,0,walkCenter)
const gait={phase:0,amount:0,steer:0,side:0,forward:0,grade:0,stride:1}
const rider={turn:0,look:0}
function walkStep(dt,dx,dz,da,grade){
 const sideways=dx*cos(yaw)-dz*sin(yaw)+da*walkCenter
 const forward=-dx*sin(yaw)-dz*cos(yaw),dist=hypot(sideways,forward)
 const blend=1-Math.exp(-dt*14),k=dist>.00001?1/dist:0
 // Lengthen the stride at a fast pace. The planted boot travels backwards
 // by the distance the machine advances, including a turn around its axle.
 gait.stride+=(clamp(.85+dist/dt*.1,.85,1.18)-gait.stride)*blend
 gait.phase=(gait.phase+dist/(1.16*gait.stride))%1
 gait.amount+=(min(1,dist/dt*2.6)-gait.amount)*blend
 gait.side+=(sideways*k-gait.side)*blend;gait.forward+=(forward*k-gait.forward)*blend
 gait.grade+=((speed<0?-grade:grade)-gait.grade)*blend
}
const keeperPoint=new T.Vector3(),keeperTarget=new T.Vector3(),soleAngle=new T.Quaternion()
function bootGround(x,z){
 const p=keeperPoint.set(x,0,z+walkCenter).applyQuaternion(mower.quaternion).add(mower.position)
 return clamp(altitude(p.x,p.z)+.006-p.y,-.16,.16)
}
function poseWalker(menu){
 const a=menu?0:gait.amount,grade=menu?0:clamp(gait.grade,-.3,.3)*a
 keeper.wear(walker,profile)
 keeper.sample('Handle idle',clock/3)
 if(a)keeper.sample('Push stride',gait.phase,a)
 const {Hips,Spine,Head}=keeper.joints
 const floor=menu?0:bootGround(0,0)
 const offsetY=floor-max(0,gait.stride-1)*.137*a
 Hips.position.y+=offsetY
 Spine.rotation.x-=grade*.26
 Head.rotation.y+=gait.side*a*.28
 keeper.evaluate()
 for(const [s,side] of [[-1,'.R'],[1,'.L']]){
  const foot=keeper.bones.indexOf(keeper.joints['Boot'+side])
  const ankle=keeper.points[foot],offset=ankle.z*gait.stride
  const x=s*max(.082,s*(ankle.x-gait.side*offset)),z=gait.forward*offset
  const y=ankle.y-offsetY+(menu?0:bootGround(x,z))
  soleAngle.copy(keeper.rotations[foot])
  soleAngle.x*=gait.forward;soleAngle.normalize()
  keeper.reach('Thigh'+side,keeperTarget.set(x,y,z),soleAngle)
  keeper.reach('Arm'+side,keeperTarget.set(.218*s,1.037+body.position.y,1.083-walkCenter))
 }
}
function rideStep(turn,dt){
 const t=1-Math.exp(-dt*6)
 rider.turn+=(turn-rider.turn)*t
 rider.look+=((speed<-.32?1:0)-rider.look)*t
}
// Radius, centre height, fore/aft position and wheel tilt in each scanned cab.
const steeringRims=[
 [.211,1.325,.10,.34],[.214,1.622,.112,.29],[.173,1.81,.441,.75],
 [.178,1.85,-.27,.72],null,[.168,1.779,-1.137,.26],null,null,null,[.279,1.79,-.32,.54]
]
function poseRider(id){
 keeper.wear(driver,profile)
 keeper.sample('Ride ahead',clock/3)
 if(rider.turn)keeper.sample(rider.turn>0?'Ride left':'Ride right',clock/3,abs(rider.turn))
 keeper.joints.Head.rotation.y+=rider.look*.66
 keeper.evaluate()
 for(const [s,side] of [[-1,'.R'],[1,'.L']]){
  if(id===8){
   // The Hornet has a separate horizontal drive lever on each side.
   keeperTarget.set(.236*s,1.402,-.131)
  }else{
   const [r,y,z,tilt]=steeringRims[id],angle=-rider.turn*.44
   const arc=s*r*sin(angle)
   keeperTarget.set(s*r*cos(angle),y-arc*sin(tilt),z+arc*cos(tilt))
  }
  keeperTarget.y+=body.position.y
  keeper.reach('Arm'+side,keeperTarget.sub(driver.position).divideScalar(driver.scale.x))
  if(id<2)keeper.reach('Thigh'+side,keeperTarget.set(.272*s,id?.529:.51,-.258))
 }
}
function poseLocker(){
 keeper.wear(mannequin,tryOn)
 keeper.sample('Field idle',clock/4)
}

// The four workshop builds use the same metre units as the imported vehicles.
function wheelAssembly(id,side,x,z,r,width,swivel,color){
 const hub=group(body,x*side,r-.009,z),rubber=group(hub),metal=group(hub)
 const axle=(p,c,d,rad,length)=>cyl(p,c,d*side,0,0,rad,length).rotation.z=pi/2
 axle(rubber,tyre,0,r*.96,width)
 for(let i=0;i<26;i++){
  let a=i*pi/13
  for(let s of [-1,1]){
   let tread=group(rubber,s*width*.237,0,0);tread.rotation.x=a
   box(tread,0x292b2a,0,r*.964,0,width*.55,r*.083,r*.117).rotation.y=s*.37
  }
 }
 axle(metal,iron,0,r*.68,width*1.04)
 axle(metal,color,width*.5,r*.58,width*.12)
 axle(metal,steel,width*.54,r*.26,width*.22)
 axle(metal,black,width*.66,r*.189,.017)
 for(let i=0;i<6;i++)cyl(metal,steel,width*.588*side,.396*r*sin(i*pi/3),.396*r*cos(i*pi/3),r*.057,.022).rotation.z=pi/2
 surfaceMesh(bake(rubber),'rubber');surfaceMesh(bake(metal),'metal')
 addWheel(id,hub,r,swivel)
}
function buildMachine(id,color,p,m,g){
 const sides=[-1,1],pin=0xf6bc36
 if(walking(id)){
  const twin=id===7,w=width(id),x=w/2-.061
  // Wheel wells follow the deck upgrade without changing its cutting width.
  for(const [parent,paint,y,h,r] of [[g,tyre,.117,.143,.053],[p,color,.202,.136,.06]]){
   rounded(parent,paint,0,y,-.05,w-.24,h,.731,r)
   rounded(parent,paint,0,y,-.033,w,h-.006,.333,r)
  }
  rounded(g,vinyl,0,.354,.46,.53,.38,.63,.082).rotation.x=-.14
  rounded(p,color,0,.548,.46,.563,.081,.654,.038).rotation.x=-.14
  for(let j=-4;j<=4;j++)box(m,iron,j*.056,.36,.789,.014,.214,.012)
  for(let s of sides){
   wheelAssembly(id,s,x,.32,.178,.095,false,steel)
   wheelAssembly(id,s,x,-.342,.132,.079,false,steel)
   rod(m,iron,[s*x,.169,.32],[s*(x-.113),.169,.32],.024)
   rod(m,iron,[s*x,.123,-.342],[s*(x-.113),.123,-.342],.024)
   rod(m,iron,[s*.24,.178,.25],[s*.29,.27,.25],.032)
   rod(m,steel,[s*.289,.239,.24],[s*.314,1.039,1.083],.021)
   rod(g,tyre,[s*.314,.91,.95],[s*.314,1.039,1.083],.031)
   cyl(m,steel,s*.318,.371,.366,.041,.074).rotation.z=pi/2
   if(twin){
    rounded(g,black,s*.205,.369,-.077,.36,.238,.48,.044)
    rounded(p,color,s*.205,.454,-.077,.34,.11,.49,.04)
    for(let j=0;j<4;j++)box(m,0xaadb44,s*.205+(j-1.5)*.039,.514,-.018,.028,.012,.048)
   }
  }
  rod(g,tyre,[-.327,1.037,1.083],[.327,1.037,1.083],.034)
  rod(p,pin,[-.277,1.074,1.064],[.277,1.074,1.064],.012)
  const cable=new T.CatmullRomCurve3([[-.26,1.04,1.06],[-.34,.63,.76],[-.34,.48,.19],[-.16,.361,0]].map(a=>new T.Vector3(...a)))
  mesh(g,new T.TubeGeometry(cable,22,.008,6),black,0,0,0,1,1,1)
  if(!twin){
   for(let j=0;j<6;j++)cyl(m,j%2?steel:iron,0,.266+.018*j,-.063,.177,.018)
   cyl(p,color,0,.407,-.063,.201,.11)
   cyl(g,black,0,.473,-.063,.151,.035)
   for(let j=0;j<16;j++){
    let a=j*pi/8
    box(m,iron,.11*sin(a),.494,-.063+.11*cos(a),.016,.009,.072).rotation.y=a
   }
   cyl(m,steel,0,.497,-.063,.043,.017)
   rounded(g,tyre,.174,.352,.109,.145,.156,.182,.029);cyl(p,pin,.18,.44,.118,.043,.03)
  }
  gait.steer=gait.amount=gait.grade=gait.phase=gait.side=gait.forward=0
  gait.stride=1
  return
 }
 const atlas=id===9
 driver.scale.setScalar(atlas?.89:.91);driver.position.z=atlas?.06:.226
 const seat=atlas?1.46:1.03,z=atlas?.24:.4
 rounded(m,iron,0,atlas?.72:.51,0,atlas?1.95:1.24,.31,atlas?4.12:2.32,.11)
 rounded(g,vinyl,0,seat-.08,z,.68,.19,.65,.079)
 rounded(g,vinyl,0,seat+.29,z+.32,.684,.79,.172,.081).rotation.x=.12
 for(let j=-3;j<=3;j++)box(g,0x444640,j*.079,seat+.31,z+.229,.023,.5,.022).rotation.x=.12
 if(!atlas){
  rounded(p,color,0,.729,.933,1.19,.41,.699,.112)
  cyl(m,iron,0,.956,.986,.274,.093)
  for(let i=-4;i<=4;i++)box(g,black,i*.05,1.014,.99,.03,.02,.29)
  for(let s of sides){
   wheelAssembly(id,s,.71,.58,.478,.36,false,cream)
   wheelAssembly(id,s,.667,-1.027,.241,.154,true,iron)
   rounded(p,color,s*.723,1,.438,.41,.121,1.11,.058)
   rod(m,iron,[s*.55,.87,.853],[s*.55,2.086,.959],.05)
   rod(m,steel,[s*.51,.481,.03],[s*.423,1.402,-.156],.033)
   rod(g,vinyl,[s*.423,1.402,-.156],[s*.103,1.402,-.11],.041)
   rod(m,iron,[s*.67,.3,-1.07],[s*.49,.56,-.75],.04)
   box(m,steel,s*.31,.635,-.54,.38,.04,.92)
  }
  rod(m,iron,[-.55,2.086,.959],[.55,2.086,.959],.05)
 }else{
  rounded(p,color,0,1.083,1.25,1.94,.87,1.89,.133)
  rounded(p,color,0,1.12,-1.18,1.96,.635,1.49,.128)
  rounded(p,color,0,2.761,.082,2.28,.198,2.15,.084)
  for(let s of sides){
   for(let axle of [-1.49,0,1.49]){
    wheelAssembly(id,s,1.105,axle,.654,.532,axle<0,0xbfc8c9)
    rounded(p,color,s*1.17,1.363,axle,.589,.128,1.44,.051)
   }
   for(let a of sides)rod(m,iron,[s*.97,1.04,a*.862],[s*.969,2.74,a*.88+.074],.053)
   rod(m,steel,[s*.72,.72,-1.38],[s*1.02,.31,-2.57],.079)
   for(let j=0;j<7;j++)box(g,black,s*.982,1.44,1.237+j*.118,.024,.11,.052)
  }
  for(let j=0;j<11;j++)box(m,iron,0,.81+j*.06,2.202,1.52,.031,.051)
  rod(m,iron,[0,1,-.622],[0,1.76,-.326],.051)
  mesh(g,new T.TorusGeometry(.279,.026,8,28),black,0,1.79,-.32,1,1,1).rotation.x=1.03
  cyl(m,iron,-.839,1.98,1.254,.09,1.47)
  cyl(m,steel,-.839,2.29,1.254,.108,.521)
 }
}

// The hydraulic cylinders and pins are exported in local space from Highlands Implements.blend.
const hardware={}
for(const [id,raw] of Object.entries(window.fieldFiles.arms)){
 const pts=readArray(raw,Int16Array),g=new T.BufferGeometry()
 for(let [k,offset,scale] of [['position',0,12000],['normal',3,32767],['color',6,32767]]){
  let a=new Float32Array(pts.length/3)
  for(let i=offset,j=0;i<pts.length;i+=9)for(let n=0;n<3;n++)a[j++]=pts[i+n]/scale
  g.setAttribute(k,new T.BufferAttribute(a,3))
 }
 g.userData.asset=true;hardware[id]=g
}
function addHardware(parent,part,x=0,y=0,z=0){
 let m=new T.MeshStandardMaterial({vertexColors:true,metalness:.30,roughness:.43,envMap:env,envMapIntensity:.42})
 let o=new T.Mesh(hardware[part],m)
 o.castShadow=o.receiveShadow=true;o.position.set(x,y,z);parent.add(o);return o
}
const coreSpan=id=>walking(id)?width(id)*.5:[.81,.935,1.09,1.27,.99,1.485,0,0,1.05,1.55][id]
const tightState=models.map((m,i)=>Boolean((saved||legacy).compact?.[i]))
let jointTravel=tightState[unit]?1:0,travelMachine=unit
const easeJoint=t=>t*t*(3-2*t)
const stateOfFold=id=>id===travelMachine?jointTravel:Number(tightState[id])
const hingeAngle=t=>easeJoint(t)*1.556
function clearanceHalf(id,t=stateOfFold(id)){
 let h=coreSpan(id),l=width(id)*.5-h,a=hingeAngle(t)
 // At 89 degrees the outermost point is the lower roller on the raised wing.
 return h+min(l,l*cos(a)+(.244+(l>3.25?.277:0)*easeJoint(t))*sin(a))
}
function cutHalf(id){
 return stateOfFold(id)>.025?coreSpan(id):width(id)*.5
}
function plowSpan(id,t=stateOfFold(id)){
 return width(id)+.92+(2*(clearanceHalf(id,1)+.025)-width(id)-.92)*easeJoint(t)
}
function resetTravel(){
 travelMachine=unit;jointTravel=Number(tightState[unit])
}
function sameSpotSafe(t,blade=plowing){
 let p=mower.position
 return clearPose(p.x,p.z,yaw,footprint(unit,t,blade))
}
function toggleWidth(){
 if(mode!=='play')return false
 if(walking(unit)){message('Fixed deck · Already compact');return false}
 if(travelMachine!==unit)resetTravel()
 if(tightState[unit]&&!sameSpotSafe(0)){
  message('No room to unfold   ·   Move into the open');return false
 }
 if(plowing&&pushedSnow)leaveBank()
 tightState[unit]=!tightState[unit];dirty=true
 if(audio&&buffers.bump){
  let latch=audio.createBufferSource()
  latch.buffer=buffers.bump;latch.playbackRate.value=tightState[unit]?.79:.94
  latch.connect(bus(engineGain,.24));latch.start()
 }
 widthHud()
 return true
}
function tickTravel(dt){
 if(travelMachine!==unit)resetTravel()
 const target=Number(tightState[unit])
 if(jointTravel===target)return
 // Reserve full width throughout opening. Stop instead of moving a vehicle out of an obstruction.
 if(!target&&!sameSpotSafe(0)){
  tightState[unit]=true;dirty=true;message('Wings held   ·   More space needed');return
 }
 jointTravel=clamp(jointTravel+(target?1:-1)*dt*1.23,0,1)
 if(jointTravel===target)dirty=true
}
function widthHud(){
 $('foldGear').hidden=walking(unit)
 let closed=tightState[unit],moving=jointTravel!==+closed
 $('foldGear').className=closed?'packed':''
 $('foldText').textContent=moving?(closed?'Folding…':'Opening…'):(closed?'Unfold':'Fold in')
 let span=plowing?plowSpan(unit):clearanceHalf(unit)*2
 $('machineSpan').textContent=span.toFixed(1)+' m wide'
 $('foldGear').title='T   '+(closed?'Unfold to full width':'Fold for narrow gaps')
 if(typeof $('foldGear').setAttribute==='function')$('foldGear').setAttribute('aria-pressed',String(closed))
}
$('foldGear').onclick=toggleWidth

// Collider sizes follow the mechanism. The center deck remains usable when the wings lift.
function deckOffset(id){return walking(id)?-.05:id===8?-.59:id===9?-2.43:id===5?-2.08:id===1?-1.92:-.133}
const chassisDepth=id=>[1.45,1.59,1.89,2.21,1.36,2.32,.525,.55,1.32,2.35][id]
function bladeZ(id){return min(-chassisDepth(id),deckOffset(id)-(id===5?.94:.703))-.42}
function footprint(id,t=stateOfFold(id),blade=plowing){
 let w=clearanceHalf(id,t)
 let boxes=[[0,[.74,.84,.984,1.17,.91,1.40,.345,.545,.91,1.41][id],chassisDepth(id)],[deckOffset(id),w,walking(id)?.38:id===5?.79:.697]]
 if(walking(id))boxes.push([1.18,.34,.83])
 if(blade)boxes.push([bladeZ(id)-.112,plowSpan(id,t)*.5,.40])
 return boxes
}
function drivingBoxes(){
 let t=stateOfFold(unit)
 return footprint(unit,t>0&&!tightState[unit]?0:t)
}
// Trunks and rock cores stop the chassis. Spring-loaded outer guards can brush the edges.
const core=o=>o[2]*(o[3]==='rock'?.768:o[3]==='fir'?.218:.184)
let contact=null
const barriers=buildings.slice()
for(let [a,b] of depots){
 barriers.push([a,b-7.6,5.05,2.85],[a+4.54,b-4.16,.19,.19],[a-4.54,b-4.16,.19,.19])
}
let edge=-W
if(hasRiver)for(let a of bridges.concat(W+7)){
 let end=a-7
 barriers.push([(end+edge)*.5,0,(end-edge)*.5,6.46])
 edge=a+7
}
function clearPose(x,z,angle,boxes=drivingBoxes()){
 contact=null
 if(!landOpen(x,z))return false
 const s=sin(angle),c=cos(angle),u=abs(s),v=abs(c)
 for(let [off,w,h] of boxes){
  let outer=off!==0
  let a=x+off*s,b=z+off*c,dx=w*v+h*u,dz=w*u+h*v
  if(abs(a)+dx>W-.08||abs(b)+dz>H-.08)return false
  for(let i=0;i<obstacles.length;i++){
   let o=obstacles[i],X=o[0]-a,Z=o[1]-b,r=core(o)
   if(abs(X)>dx+r||abs(Z)>dz+r)continue
   let ax=X*c-Z*s,az=X*s+Z*c
   let sw=outer?w-min(.41,w*.108):w,sh=outer?h-.121:h
   let l=ax-clamp(ax,-sw,sw),m=az-clamp(az,-sh,sh)
   if(l*l+m*m<r*r){
    let a=1/(hypot(l,m)||1)
    contact=[-(l*c+m*s)*a,(l*s-m*c)*a,o]
    return false
   }
  }
  for(let i=0;i<barriers.length;i++){
   let o=barriers[i],X=o[0]-a,Z=o[1]-b
   if(abs(X)>=dx+o[2]||abs(Z)>=dz+o[3])continue
   if(abs(X*c-Z*s)<w+o[2]*v+o[3]*u&&abs(X*s+Z*c)<h+o[2]*u+o[3]*v)return false
  }
 }
 return true
}
function ensureClear(){
 let p=mower.position,boxes=drivingBoxes()
 if(!clearPose(p.x,p.z,yaw,boxes)){
  speed=0
  search:for(let ring=1;ring<=80;ring++){
   for(let i=0;i<40;i++){
    let x=p.x+sin(i*pi/20)*.25*ring,z=p.z+cos(i*pi/20)*.25*ring
    if(hasRiver&&abs(p.z)>6&&p.z*z<0)continue
    if(clearPose(x,z,yaw,boxes)){p.set(x,0,z);break search}
   }
  }
  if(!clearPose(p.x,p.z,yaw,boxes)){p.set(tour?0:homeX,0,tour?38:homeZ);yaw=camYaw=0}
 }
 seatMower(yaw)
}
// Re-arm after moving clear. A held throttle against one obstacle is a single Free Play hit.
let lastContact=null
function moveSafe(turnAngle,travel,dt=1/60){
 if(touchingTrees.size)releaseTrees()
 const p=mower.position,boxes=drivingBoxes()
 // Bound the arc traced by the tip of the widest deck as well as forward travel.
 let n=max(1,Math.ceil((abs(travel)+abs(turnAngle)*(deck()+3))/.115))
 let blocked=false
 for(let i=0;i<n;i++){
  let a=yaw+turnAngle/n
  if(turnAngle){
   if(clearPose(p.x,p.z,a,boxes))yaw=a
   else if(contact){
    treeImpact(contact,turnAngle/dt)
    // A small outward nudge allows a turn away even if a guard starts against bark.
    let [nx,nz]=contact,adjust=min(.119,abs(turnAngle/n)*(deck()+1)+.001)
    let x=p.x+nx*adjust,z=p.z+nz*adjust
    if(clearPose(x,z,yaw,boxes)&&clearPose(x,z,a,boxes)){p.x=x;p.z=z;yaw=a}
   }
  }
  let dx=-sin(yaw)*travel/n,dz=-cos(yaw)*travel/n
  if(clearPose(p.x+dx,p.z+dz,yaw,boxes)){p.x+=dx;p.z+=dz;continue}
  if(contact){
   treeImpact(contact,turnAngle/dt)
   let [nx,nz]=contact,dot=nx*dx+nz*dz
   let sx=dx-dot*nx,sz=dz-dot*nz
   // Retain tangential velocity on glancing impacts, never translate through an obstacle.
   if(sx*sx+sz*sz>(dx*dx+dz*dz)*.032){
    let ax=p.x+sx*.94+nx*.002,az=p.z+sz*.94+nz*.002
    if(clearPose(ax,az,yaw,boxes)){p.x=ax;p.z=az;continue}
   }
  }
  // Stop at the first point of contact. Reverse remains available.
  let lo=0,hi=1
  for(let j=0;j<7;j++){
   let t=(lo+hi)*.5
   if(clearPose(p.x+dx*t,p.z+dz*t,yaw,boxes))lo=t;else hi=t
  }
  p.x+=lo*dx;p.z+=lo*dz;blocked=true;break
 }
 if(lastContact&&hypot(p.x-lastContact.x,p.z-lastContact.z)>.12)lastContact=null
 if(blocked){
  if(nearbyStageEdge(p.x,p.z)){if(timer<=0)message('Mow '+clearPercent+'% of '+yards[stage]+(tour?' to travel on':' to expand the valley'))}
  else if(!freePlay)impact(abs(speed))
  else if(!lastContact&&travel){
   lastContact={x:p.x,z:p.z}
   impact(abs(speed))
  }
  speed=0
  if(timer<=0&&!walking(unit)&&!tightState[unit])message('T    Fold in for a narrower pass')
 }
 seatMower(yaw)
}

// Both the blades and the terrain sample the same world-space paint. Lines
// stay in place as the player cuts, as grass LOD changes, and under snowfall.
const turfTint=[
 '1.,1.,1.', '.78,1.14,.96', '1.,1.03,1.04', '1.51,.96,.69',
 '1.28,1.12,.78', '.86,1.08,1.05', '.72,.96,1.12', '1.04,1.08,.83'
][tour]
const turfArt=`
vec3 fieldColour(vec3 value,vec2 at){
 vec2 q=abs(at);
 vec3 colour=value*vec3(${turfTint});
 ${tour===1?`
 float outer=max(q.x-21.,q.y-32.);
 float goal=max(q.x-9.,abs(q.y-27.)-5.);
 float ring=abs(length(q)-7.4);
 float mark=min(min(abs(outer),abs(goal)),min(ring,max(q.y,q.x-21.)));
 float stripe=smoothstep(-.09,.09,cos(at.y*.79));
 colour*=.83+.28*stripe;
 colour=mix(colour,vec3(.84,.91,.77),1.-smoothstep(.084,.18,mark));`:tour===5?`
 float stripe=max(abs(q.x-11.)-.15,q.y-87.);
 float centre=max(q.x-.23,abs(mod(at.y+4.,8.)-4.)-2.);
 float threshold=max(abs(mod(q.x,1.6)-.8)-.39,abs(q.y-79.)-5.);
 float mark=min(stripe,max(q.x-10.,min(threshold,centre)));
 colour*=mix(1.,.69,1.-smoothstep(11.2,11.6,q.x));
 colour=mix(colour,vec3(.79,.82,.74),1.-smoothstep(.0,.074,mark));`:''}
 return colour;
}
`

const mini=$('mini'),ctx=mini.getContext('2d'),map=document.createElement('canvas')
map.width=N;map.height=Z
const pen=map.getContext('2d'),bits=new Uint8Array(N*Z/8),mask=new Uint8Array(N*Z)
if(saved?.bits){
 const d=atob(saved.bits)
 for(let i=0;i<bits.length;i++)bits[i]=d.charCodeAt(i)
}
let greenSurface
const field=group(scene),decor=group(scene),petals=new Map(),tiny=new T.Matrix4().makeScale(0,0,0)
const groundColors=[0x367036,0x416635,0x537c31,0x397148,0x356451,0x64823e,0x708741,0x527739,0x215845,0x617935,0x928048,0x407457,0x345d40,0x4a7533],clipped=0xafe16c
const isDone=id=>bits[id>>3] & 1<<(id&7)
const gridTex=new T.DataTexture(mask,N,Z,T.RedFormat);gridTex.needsUpdate=true
const turfMap=new T.CanvasTexture(map);turfMap.colorSpace=T.SRGBColorSpace;turfMap.generateMipmaps=false;turfMap.minFilter=T.LinearFilter
// Only the small patch below the deck changes every frame. Full updates are reserved for loading a campaign or finishing the edges.
let gx0=N,gx1=0,gz0=Z,gz1=0
const crop=new T.DataTexture(null,1,1,T.RedFormat),cropOffset=new T.Vector2(),scratch=new Uint8Array(192*192)
function uploadCrop(){
 if(gx0>gx1)return
 let w=gx1-gx0+1,h=gz1-gz0+1
 if(w*h>scratch.length||!renderer.copyTextureToTexture)gridTex.needsUpdate=true
 else{
  for(let row=0;row<h;row++){
   const start=(gz0+row)*N+gx0
   scratch.set(mask.subarray(start,start+w),row*w)
  }
  crop.image={width:w,height:h,data:scratch.subarray(0,w*h)}
  renderer.copyTextureToTexture(cropOffset.set(gx0,gz0),crop,gridTex)
 }
 gx0=N;gx1=0;gz0=Z;gz1=0
}
function tuft(){
 let c=document.createElement('canvas');c.width=512;c.height=256
 let q=c.getContext('2d')
 for(let i=0;i<4;i++){
  q.save();q.beginPath();q.rect(128*i,0,128,256);q.clip()
  for(let j=0;j<54;j++){
   let x=i*128+14+rand()*100,y=15+rand()*157,dx=(rand()-.49)*63,w=.68+rand()*1.87,v=163+rand()*91
   q.fillStyle='rgb('+v+','+v+','+(v-12)+')'
   q.beginPath();q.moveTo(x-w,257);q.quadraticCurveTo(x+dx*.29-w,y+33,x+dx,y);q.quadraticCurveTo(x+dx*.29+w,y+44,x+w,257);q.fill()
   if(j%5===1){
    q.lineWidth=.64;q.strokeStyle='#ffffef';q.beginPath();q.moveTo(x,251);q.quadraticCurveTo(x+dx*.225,y+33,x+dx,y);q.stroke()
   }
   if(i===1&&j%23===0){
    q.fillStyle='#ffffcd';q.beginPath();q.ellipse(x+dx,y,1.47,10,dx*.014,0,pi*2);q.fill()
   }
  }
  q.restore()
 }
 let tex=new T.CanvasTexture(c);tex.anisotropy=2;return tex
}
let thickLawn,shortLawn,distantLawn
// Match localCover in banks.js, keeping snow fixed to world coordinates as the camera moves.
const driftShader=`
float surfaceDepth(vec2 p,float d){
 if(d<=0.||d>=1.)return d;
 float a=.40*sin(p.x*.42+sin(p.y*.32))+.32*cos(p.y*.58-p.x*.24)+.19*sin(p.x*1.1+p.y*.8);
 return clamp(d+2.1*d*(1.-d)*a,0.,1.);
}
`
const grassM=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:tuft(),alphaTest:.31,alphaToCoverage:true}),wind=breeze
const bladeMix=tex("bladeTex",true),bladeAlpha=tex("bladeAlpha")
grassM.onBeforeCompile=s=>{
 s.uniforms.verdure={value:bladeMix};s.uniforms.outline={value:bladeAlpha}
 s.fragmentShader='uniform sampler2D verdure,outline;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 if(vMapUv.x>1.5){
   vec2 uv=vMapUv-vec2(2.,0.);
   vec3 blade=texture2D(verdure,uv).rgb;
   diffuseColor*=vec4(blade*vec3(1.21,1.31,.94)+vec3(.052,.078,.019),texture2D(outline,uv).g);
 }else{
   #include <map_fragment>
 }`)
 s.uniforms.covered=snowOnTurf;s.uniforms.lanes={value:snowTex};s.uniforms.filled=wetU.filled;s.uniforms.heights={value:elevTex};s.uniforms.breeze=wind;s.uniforms.gust=gust;s.uniforms.mask={value:gridTex}
 s.vertexShader=turfArt+deepWet+driftShader+'uniform float covered;uniform sampler2D lanes;uniform sampler2D heights;uniform float breeze,gust;uniform sampler2D mask;attribute vec2 root;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vec2 loc=root+modelMatrix[3].xz;
 vec2 coord=loc/vec2(336.,288.)+.5;
 float m=texture2D(mask,coord).r;if(m<.99)m*=1.41667;
 vec2 lanesHere=texture2D(lanes,coord).rg;
 float powder=max(lanesHere.g,surfaceDepth(loc,covered)*(1.-lanesHere.r));
 float wave=.19+.51*sin(breeze*1.13+loc.x*.54+loc.y*.26)+sin(1.68*breeze+loc.x*1.23+loc.y*.55)+.36*sin(3.3*breeze+loc.y*2.2);
 float patchV=sin(loc.x*.8+loc.y*.64)+.6*sin(loc.y*1.5)+.55*cos(loc.y*.34-loc.x*.29);
 float flex=position.y*(.44+1.4*position.y);
 transformed.x+=flex*.117*wave*gust;transformed.z+=flex*.064*wave;
 float distant=smoothstep(14.,29.,distance(cameraPosition.xz,loc));
 transformed.y*=smoothstep(.075,1.,m)*(1.-distant)*(1.+patchV*.14);
 transformed.y-=distant*.05;
 float straw=smoothstep(1.05,1.95,patchV+.33*sin(loc.x*4.));
 vColor.rgb*=vec3(.82+.105*patchV,.915+.053*patchV,.95+.042*patchV);
 vColor.rgb=mix(vColor.rgb,vColor.rgb*vec3(1.85,1.21,1.16),straw*.55);
 float blade=clamp(position.y*2.2,0.,1.);
 vColor.rgb+=vec3(.064,.074,.025)*blade*blade;
 vColor.rgb=fieldColour(vColor.rgb,loc)*(.77+.34*blade);
 transformed.y*=1.-smoothstep(.0,.98,powder);
 transformed.y-=.054*smoothstep(.75,1.,powder);
 vColor.rgb=mix(vColor.rgb,vec3(.75,.84,.91)*(.47+.26*blade),powder*.96);
 if(m<.07||powder>.998)transformed=vec3(root.x,-.51,root.y);
 vec2 ec=(coord*vec2(672.,576.)+.5)/vec2(673.,577.);
 vec3 soil=texture2D(heights,ec).rgb;
 float waterlogged=smoothstep(-.027,.028,floodLevel(soil.b))*smoothstep(.01,.22,filled);
 vColor.rgb*=1.-.26*filled;
 transformed.y=transformed.y*(1.-waterlogged)-waterlogged*.112;
 transformed.y+=dot(soil.rg,vec2(65280.,255.))/1500.;`)
 s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
}
let tiles=[],blossoms
function makeGrass(){
 let pos=[],root=[],norm=[],colors=[],uv=[],index=[]
 const palette=[0x739450,0x678340,0x96a95a,0x779945,0x4f773a,0xa7ae60,0x628848,0x829547].map(c=>new T.Color(c))
 for(let i=0;i<48;i++)for(let j=0;j<48;j++){
 let x=(i+.11+rand()*.78)/R,z=(j+.11+rand()*.78)/R,h=.217+rand()*.233,a=rand()*pi,cc=palette[Math.floor(rand()*palette.length)]
 for(let k=0;k<2;k++){
 let t=a+pi*.5*k,dx=cos(t)*.171,dz=sin(t)*.171,off=pos.length/3,atlas=Math.floor(rand()*4)
 for(let l=0;l<4;l++){
 let v=l<2?0:1,u=l===1||l===2?1:0
 pos.push(x+dx*(u*2-1)+v*.028,h*v-.015,z+dz*(u*2-1));root.push(x,z);norm.push(dx*1.4,.96,dz*1.4)
 uv.push((atlas+.006+.988*u)*.25,v)
 let f=v?1.31:.108;colors.push(cc.r*f,cc.g*f,cc.b*f)
 }
 index.push(off,off+1,off+2,off,off+2,off+3)
 }}
 function createTufts(){
 let geo=new T.BufferGeometry()
 for(let [k,d,n] of [['position',pos,3],['root',root,2],['color',colors,3],['normal',norm,3],['uv',uv,2]])geo.setAttribute(k,new T.Float32BufferAttribute(d,n))
 geo.setIndex(index);geo.boundingSphere=new T.Sphere(new T.Vector3(4,12,4),18);return geo
 }
 shortLawn=createTufts()
 // The less dense ring keeps one crossed-plane side. The same roots stay planted when it switches.
 distantLawn=createTufts();distantLawn.setIndex(index.filter((_,j)=>j%12<6))

 // A close layer of curved, textured Bermuda blades, using the permanent cut mask.
 const originals=[3,4,5,6,7,8,13,14].map(n=>shape3("grass"+n))
 for(let i=0;i<512;i++){
  let geo=originals[Math.floor(rand()*originals.length)],x=rand()*8,z=rand()*8,off=pos.length/3
  let h=.264+.227*rand(),width=h*(1+rand()*.86),a=rand()*6.28,s=sin(a),c=cos(a),v=geo.attributes.position
  for(let j=0;j<v.count;j++){
   let dx=width*v.getX(j),dz=width*v.getZ(j),y=v.getY(j)
   pos.push(x+c*dx+s*dz,y*h,z+c*dz-s*dx);norm.push(s*.4,.91,c*.4);root.push(x,z)
   let f=.42+1.01*y;colors.push(f,f,f)
   uv.push(2+geo.attributes.uv.getX(j),geo.attributes.uv.getY(j))
  }
  for(let v of geo.index.array)index.push(off+v)
 }
 thickLawn=createTufts()
 for(let x=-W;x<W;x+=8)for(let z=-H;z<H;z+=8){
 let q=new T.Mesh(shortLawn,grassM);q.position.set(x,0,z);q.boundingSphere=new T.Sphere(new T.Vector3(4,altitude(x+4,z+4),4),6.75);q.receiveShadow=true;tiles.push(q);field.add(q)
 }
 let grd=new T.PlaneGeometry(2*W,2*H,2*W,2*H),attr=grd.attributes.position
 for(let i=0;i<attr.count;i++)attr.setZ(i,altitude(attr.getX(i),-attr.getY(i)))
 grd.computeVertexNormals()
 let lawnNormal=tex('lawnN')
 lawnNormal.repeat.set(72,61.71)
 let material=new T.MeshStandardMaterial({map:turfMap,normalMap:lawnNormal,normalScale:new T.Vector2(.61,.61),roughness:1,alphaTest:.45})
 material.onBeforeCompile=s=>{s.uniforms.covered=snowOnTurf;s.uniforms.lanes={value:snowTex};s.uniforms.sod={value:groundTex};s.uniforms.wild={value:wildTex};s.uniforms.cover={value:gridTex};s.uniforms.under={value:understory};s.uniforms.damp=finishWet
 Object.assign(s.uniforms,wetU)
 s.vertexShader='varying vec3 wetPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 wetPos=(modelMatrix*vec4(position,1.)).xyz;`)
 s.fragmentShader=(turfArt+driftShader+noiseCode+deepWet+rainSurface+'\nuniform float damp,covered;uniform sampler2D lanes,cover,wild,sod,under;\n'+s.fragmentShader).replace('#include <map_fragment>',`#include <map_fragment>
 vec2 uv=vec2(vMapUv.x,1.-vMapUv.y);
 float biomass=texture2D(cover,uv).r;if(biomass<.99)biomass*=1.41667;
 vec2 uvW=uv*vec2(336.,288.)-vec2(168.,144.);
 vec3 lawnDetail=texture2D(sod,uvW*.267).rgb;
 vec3 meadow=texture2D(wild,uvW*.064).rgb;
 float weathered=noise2(uvW*.057);
 vec3 underbrush=texture2D(under,uvW*.354+meadow.rg*.12).rgb;
 vec3 turf=mix(vec3(.14,.235,.059),vec3(.243,.321,.115),weathered);
 turf*=.795+.45*sqrt(underbrush.g)+.09*smoothstep(-.2,.2,sin(uvW.x*1.41+uvW.y*.29+weathered*.51));
 float bladeCover=smoothstep(.01,.97,biomass);
 vec3 tallGrass=mix(vec3(.057,.097,.026),vec3(.143,.189,.062),weathered);
 float detail=clamp(.18+dot(lawnDetail,vec3(1.3,2.24,.78))+.99*meadow.g,.37,1.59);
 float driftPatch=noise2(uvW*.122+vec2(3.42,-.91));
 float hay=smoothstep(.49,.79,driftPatch*.78+weathered*.22);
 tallGrass=mix(tallGrass,vec3(.227,.196,.065),hay*.54);
 tallGrass=mix(tallGrass,meadow*vec3(.88,1.17,.64),.41);
 tallGrass*=.69+.53*noise2(uvW*.49)+.34*sqrt(underbrush.g);
 tallGrass+=underbrush*vec3(.069,.116,.03);

 if(biomass>.001){
 float shadeBand=noise2(uvW*.034+vec2(rainTime*.013,0.));
 float grain=.90+.17*noise2(uvW*7.+meadow.gb);
 diffuseColor.rgb=fieldColour(mix(turf*grain,tallGrass,bladeCover)*detail,uvW);
 diffuseColor.rgb*=.88+.18*smoothstep(.16,.68,shadeBand);
 diffuseColor.rgb*=.88+.32*sqrt(lawnDetail.g);
 }else diffuseColor.rgb*=.69+detail*.4;
 float film=smoothstep(.33,.86,noise2(uvW*.66)+noise2(uvW*4.)*.16)*damp;
 float basin=texture2D(poolMap,(uv*vec2(672.,576.)+.5)/vec2(673.,577.)).b;
 float contour=floodLevel(basin)+.088*(noise2(uvW*4.)-.5)+.035*(noise2(uvW*11.3)-.5);
 diffuseColor.rgb*=1.-.25*damp-.21*film;
 vec2 lanesHere=texture2D(lanes,uv).rg;
 float lane=lanesHere.r;
 float bank=max(lanesHere.g,surfaceDepth(uvW,covered)*(1.-smoothstep(.08,.92,lane+.13*(noise2(uvW*6.)-.5))));
 float puddle=smoothstep(-.013,.009,contour)*smoothstep(.01,.23,filled)*(1.-smoothstep(.02,.17,bank));
 float wetEdge=smoothstep(-.067,-.012,contour)*(1.-puddle)*filled;
 diffuseColor.rgb*=1.-.42*wetEdge;
 vec3 ripple=vec3(0.);
 if(puddle>.0){
  vec3 waves=circles(uvW*1.42,rainTime*1.92)+circles(uvW.yx*2.51+5.73,rainTime*2.67)*.67;
  float windline=.006*sin(uvW.x*5.+uvW.y*8.-rainTime*2.);
  ripple=vec3(waves.xy*.18*showers+vec2(windline,.006*sin(uvW.x*16.+rainTime*3.)),waves.z*showers);
 }
 if(bank>.0001){
  float sparkle=noise2(uvW*22.);
  vec2 drift=vec2(uvW.x*.82+uvW.y*.26,uvW.y*2.77);
  float ripples=noise2(drift+noise2(uvW*.45)*1.4);
  float ridge=smoothstep(.25,.78,ripples);
  vec3 powder=mix(vec3(.565,.689,.805),vec3(.807,.881,.962),.62*noise2(uvW*.72)+.38*ridge);
  powder*=.902+.064*sparkle+.091*weathered;
  powder*=1.-.31*smoothstep(.045,.38,lane);
  diffuseColor.rgb=mix(diffuseColor.rgb,powder,bank);
 }`).replace('#include <normal_fragment_maps>',`vec3 originalN=normal;
 #include <normal_fragment_maps>
 normal=normalize(mix(normal,originalN,.88*bank));
 vec3 waterN=mat3(viewMatrix)*normalize(vec3(ripple.x,1.,ripple.y));
 normal=normalize(mix(normal,waterN,puddle));`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=mix(mix(1.,.32,film),.235,puddle);`).replace('#include <opaque_fragment>',`
 outgoingLight+=vec3(.072,.091,.102)*film*pow(1.-max(0.,dot(normal,normalize(vViewPosition))),1.54);
 if(puddle>.0)outgoingLight=mix(outgoingLight,poolLight(outgoingLight,ripple,.11*showers),puddle);
 #include <opaque_fragment>`)}
 greenSurface=group(scene);greenSurface.rotation.x=-pi/2
 // Share the vertex buffers. Cull off-camera strips and preserve border normals across seams.
 for(let j=0;j<2*H;j+=48)for(let i=0;i<2*W;i+=48){
  let chunk=new T.BufferGeometry()
  for(let [k,a] of Object.entries(grd.attributes))chunk.setAttribute(k,a)
  let idx=[]
  for(let z=j;z<j+48;z++){
   let start=6*(z*2*W+i);idx.push(...grd.index.array.subarray(start,start+288))
  }
  chunk.setIndex(idx)
  chunk.boundingSphere=new T.Sphere(new T.Vector3(i-W+24,H-j-24,9),36.5)
  let lawn=new T.Mesh(chunk,material);lawn.receiveShadow=true;greenSurface.add(lawn)
 }
 for(const obstacle of obstacles){
  let bed=group(decor)
  flowerbed(bed,obstacle)
 }
 let pattern=group(field),petal=new T.IcosahedronGeometry(1,0)
 for(let i=0;i<3;i++){
  let b=group(pattern);b.position.x=i*.132-.125;b.position.z=i*.08
  let h=.43+i*.063
  cyl(b,0x569023,0,h/2,0,.012,h)
  for(let j=0;j<5;j++)mesh(b,petal,i===1?0xffd437:0xfff9df,.063*cos(j*1.257),h,.063*sin(j*1.257),.054,.028,.054)
  mesh(b,petal,0xffa413,0,h+.03,0,.052,.04,.052)
 }
 let f=bake(pattern)
 blossoms=new T.InstancedMesh(f.geometry,f.material,150);field.remove(pattern);field.add(blossoms)
 blossoms.frustumCulled=false
}
function seedField(){
 let im=pen.createImageData(N,Z),d=im.data,blocked=new Uint8Array(N*Z)
 for(let o of obstacles){let [x,z]=o,r=core(o)+.075;for(let j=Math.floor((z+H-r)*R);j<(z+H+r)*R;j++)for(let i=Math.floor((x+W-r)*R);i<(x+W+r)*R;i++)
 if(((i+.5)/R-W-x)**2+((j+.5)/R-H-z)**2<r*r)blocked[j*N+i]=1}
 for(let [x,z,w,h] of buildings){
  for(let j=max(0,Math.floor((z-h-.36+H)*R));j<min(Z,(z+h+.36+H)*R);j++)
   blocked.fill(1,j*N+max(0,Math.floor((x-w-.36+W)*R)),j*N+min(N,Math.ceil((x+w+.36+W)*R)))
 }
 zoneSize.fill(0);done.fill(0);total=count=0
 for(let j=0;j<Z;j++)for(let i=0;i<N;i++){
  let x=(i+.5)/R-W,z=(j+.5)/R-H,id=i+j*N,zone=area(x,z),c=groundColors[zone],ok=!tour||landOpen(x,z)
  if(!ok)c=0x354730
  if(ok&&hasRiver&&abs(z)<6){c=atBridge(x)?0xcb8854:0x36a5c5;ok=false}
  else if(hasRiver&&abs(x)<2.35){c=0xe3bf84;ok=false}
  else if(depots.some(([u,v])=>abs(u-x)<5.1&&z>v-10.5&&z<v+3.6)){c=0xffb632;ok=false}
  else if(blocked[id]){c=0x555635;ok=false}
  if(ok){zoneSize[zone]++;total++;if(isDone(id)){done[zone]++;count++;c=clipped}}
  parcels[id]=zone;mask[id]=ok?(isDone(id)?1:255):0
  let shade=ok&&c!==clipped?.81+.015*altitude(x,z):1
  d[id*4]=(c>>16)*shade;d[id*4+1]=((c>>8)&255)*shade;d[id*4+2]=(c&255)*shade;d[id*4+3]=hasRiver&&abs(z)<6?0:255
 }
 pen.putImageData(im,0,0);gridTex.needsUpdate=turfMap.needsUpdate=true
 petals.clear();blossoms.count=min(Math.round(1.5*density),total-count);let obj=new T.Object3D();seed=133
 for(let i=0;i<blossoms.count;i++){
  let id=0
  do{id=Math.floor(rand()*N*Z)}while(mask[id]!==255||petals.has(id))
  obj.position.set((id%N+.5)/R-W,0,(Math.floor(id/N)+.5)/R-H);obj.position.y=altitude(obj.position.x,obj.position.z)
  obj.rotation.y=rand()*pi;obj.scale.setScalar(.58+.23*rand());obj.updateMatrix()
  blossoms.setMatrixAt(i,obj.matrix);petals.set(id,[i,obj.matrix.clone()])
 }
 blossoms.instanceMatrix.needsUpdate=true
}
const tireMarks=new T.InstancedMesh(new T.PlaneGeometry(.37,.19),new T.MeshBasicMaterial({color:0x375725,opacity:.23,transparent:true,depthWrite:false}),1100)
tireMarks.frustumCulled=false;scene.add(tireMarks);tireMarks.count=0
let lastX=-1e3,lastZ=0,tread=0
function track(x,z){
 if(hypot(x-lastX,z-lastZ)<.21||(hasRiver&&abs(z)<7.1))return
 lastX=x;lastZ=z
 for(let j of [-1,1]){
 let m=new T.Matrix4().makeRotationY(yaw).multiply(new T.Matrix4().makeRotationX(-pi/2))
 let axle=walking(unit)?.34:.87,trackWidth=unit===6?.32:unit===7?.55:.84
 if(walking(unit))m.scale(new T.Vector3(.27,1,1))
 let a=x+axle*sin(yaw)+j*trackWidth*cos(yaw),b=z+axle*cos(yaw)-j*trackWidth*sin(yaw)
 m.premultiply(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(axisUp,slope(a,b))))
 m.setPosition(a,altitude(a,b)+.018,b)
 tireMarks.setMatrixAt(tread++%1100,m)
 }
 tireMarks.count=min(tread,1100);tireMarks.instanceMatrix.needsUpdate=true
}

let flakes=Array.from({length:98},(_,i)=>{let b=box(scene,i%2?0x9aaf54:0x69813b,0,0,0,.023,.013,.105);b.castShadow=false;b.visible=false;return b}),next=0

// Audio is embedded in the release, with decoded buffers shared by test drives and play.
// The deck and engine are separately recorded. Ratios are relative to the source RPM.
const motors=[
 {sample:'vintage',label:'Vintage twin',rpm:.975,mower:.58},
 {sample:'motor',label:'Original mower',rpm:1,mower:1},
 {sample:'deere',label:'Utility diesel',rpm:1,mower:.51},
 {sample:'crawler',label:'Heavy crawler',rpm:.958,mower:.62},
 {sample:'volt',label:'Electric drive',rpm:.97,mower:0},
 {sample:'forage',label:'Harvest diesel',rpm:.945,mower:.46},
 {sample:'push',label:'Push rotary',rpm:1,mower:0,loopIn:2.38},
 {sample:'twin',label:'Twin electric',rpm:1,mower:0},
 {sample:'hornet',label:'Sport twin',rpm:1,mower:.35},
 {sample:'atlas',label:'Six-wheel diesel',rpm:.98,mower:.23}
]
let engineVoice=get('engineVoice','field')
$('engineVoice').value=engineVoice
$('engineVoice').onchange=e=>{
 engineVoice=e.target.value;put('engineVoice',engineVoice);e.target.blur()
 cancelPreview();windDown(engineRack);engineRack=null
 if(mode==='play')playEngine()
}
const clipBank=['motor','grass','rain','river','meadow','night','thunder','bump',...motors.filter(m=>m.sample!=='motor').flatMap(m=>[m.sample+'Idle',m.sample+'Work'])]

const sampleRanges={"motor": [0, 854720, 1, 32000], "grass": [1709440, 102106, 1, 24000], "thunder": [1913652, 110091, 1, 24000], "rain": [2133834, 387538, 2, 24000], "night": [2908910, 629830, 2, 24000], "meadow": [4168570, 935108, 2, 24000], "river": [6038786, 326056, 2, 24000], "bump": [6690898, 15680, 1, 32000], "vintageIdle": [6722258, 277088, 1, 32000], "vintageWork": [7276434, 307968, 1, 32000], "deereIdle": [7892370, 129676, 1, 32000], "deereWork": [8151722, 98800, 1, 32000], "crawlerIdle": [8349322, 302936, 1, 32000], "crawlerWork": [8955194, 326188, 1, 32000], "voltIdle": [9607570, 260180, 1, 32000], "voltWork": [10127930, 280380, 1, 32000], "forageIdle": [10688690, 277328, 1, 32000], "forageWork": [11243346, 261360, 1, 32000], "pushIdle": [11766066, 290880, 1, 32000], "pushWork": [12347826, 205312, 1, 32000], "twinIdle": [12758450, 169600, 1, 32000], "twinWork": [13097650, 188800, 1, 32000], "hornetIdle": [13475250, 169600, 1, 32000], "hornetWork": [13814450, 188800, 1, 32000], "atlasIdle": [14192050, 169600, 1, 32000], "atlasWork": [14531250, 188800, 1, 32000]}
function readPcm(k){
 const [offset,length,channels,rate]=sampleRanges[k]
 const samples=new Int16Array(window.fieldFiles.sound,offset,length)
 let buf=audio.createBuffer(channels,samples.length/channels,rate)
 for(let c=0;c<channels;c++){
  let a=buf.getChannelData(c)
  for(let i=0,j=c;i<a.length;i++,j+=channels)a[i]=samples[j]/32768
 }
 return buf
}
const buffers={}
let audio,mix,musicGain,engineGain,worldGain,rumble,soundPromise,engineStarted=false,cutLoad=0,ignition=0
let muted=get('quiet',0),loudness=get('engineLevel',58),outdoors=get('outdoorLevel',54)
let engineRack=null,worldRack=null,audition=null,previewTicket=0,playTicket=0,stormDue=null,thunderVoice=null,shutdown=null
function bus(out,value=0){
 let node=audio.createGain();node.gain.value=value;node.connect(out);return node
}
function smooth(param,value,t=.08){
 param.setTargetAtTime(value,audio.currentTime,t)
}
function initSound(){
 if(!audio){
  audio=new AudioContext()
  mix=bus(audio.destination);musicGain=bus(mix);engineGain=bus(mix);worldGain=bus(mix)
  syncVolume()
  for(let key of clipBank){
   try{buffers[key]=readPcm(key)}catch(e){console.warn('Unavailable audio track',key,e)}
  }
  rumble=buffers.motor
  if(Object.keys(buffers).length!==clipBank.length)message('Some sounds could not load. Reopen the game to retry.')
  soundPromise=Promise.resolve()
 }
 if(audio.state!=='running')audio.resume().catch(()=>{})
 return soundPromise
}
function syncVolume(){
 $('mix').value=loudness;$('mixLabel').textContent=loudness+'%'
 $('ambience').value=outdoors;$('ambienceLabel').textContent=outdoors+'%'
 $('quiet').textContent=muted?'Unmute':'Mute'
 $('audioFlag').textContent=muted?'Muted':'Sound'
 paintRadio();musicVolume()
 if(!audio)return
 smooth(mix.gain,muted?0:.94,.018)
 smooth(engineGain.gain,loudness*.01,.033)
 smooth(worldGain.gain,outdoors*.01,.036)
}
$('ambience').oninput=e=>{outdoors=+e.target.value;put('outdoorLevel',outdoors);syncVolume()}
function loopTrack(parent,name,start=0,end=0,offset=0){
 let buffer=buffers[name]
 if(!buffer)return null
 let source=audio.createBufferSource(),level=bus(parent)
 source.buffer=buffer;source.loop=true;source.loopStart=start;source.loopEnd=end||buffer.duration
 source.connect(level);source.start(0,offset)
 return {source,level}
}
function modulate(track,gain,pitch=1,lag=.13){
 if(!track)return
 smooth(track.level.gain,gain,lag);smooth(track.source.playbackRate,pitch,lag+.052)
}
function createMachine(id,warm){
 const out=bus(engineGain),tracks={},cfg=motors[id]
 const original=engineVoice==='original'||id===1,quiet=engineVoice==='cab'
 // Clean out handling noise and reduce exhaust hiss without a synthesized pitch layer.
 const tone=audio.createBiquadFilter(),input=audio.createBiquadFilter()
 tone.type='highshelf';tone.frequency.value=quiet?850:2400;tone.gain.value=quiet?-11:-3
 input.type='highpass';input.frequency.value=32;input.Q.value=.7
 input.connect(tone);tone.connect(out)
 if(!original){
  // On the push mower the pull and ignition precede the loop. Only
  // the steady engine repeats, including when left idling in place.
  tracks.idle=loopTrack(input,cfg.sample+'Idle',cfg.loopIn||0)
  tracks.load=loopTrack(input,cfg.sample+'Work')
 }
 if(original||cfg.mower){
  tracks.motor=loopTrack(input,'motor',5.5,15,warm?6:0)
  tracks.cutter=loopTrack(input,'motor',16,23.5,16)
 }
 return {id,out,tracks,cfg,tone,original,quiet,started:audio.currentTime}
}
function windDown(rack){
 if(!rack)return
 let t=audio.currentTime
 rack.out.gain.cancelScheduledValues(t);smooth(rack.out.gain,0,.022)
 for(let v of Object.values(rack.tracks))if(v)v.source.stop(t+.145)
}
function rev(rack,v,cut,boost,run){
 const q=rack.tracks,ev=!rack.original&&(rack.id===4||rack.id===7),driving=rack===engineRack
 const grade=driving?clamp(incline(mower.position.x,mower.position.z,yaw)*Math.sign(speed),0,.5):0
 const drag=driving&&plowing?snowLoad:cut
 // A governed mower stays near working speed. Load causes a small dip on slopes.
 const demand=clamp(v*.83+drag*.13+grade*.3+(boost?.07:0),0,.985)*run
 const idle=Math.sqrt(1-demand),work=Math.sqrt(demand)
 const cab=driving&&view===1&&[2,3,5,9].includes(rack.id)
 const strength=rack.quiet?.65:.83
 smooth(rack.tone.gain,(rack.quiet?-11:-3)-(cab?3:0),.4)
 const blade=rack.original?1:rack.cfg.mower
 const rpm=rack.original?1:rack.cfg.rpm
 const sag=run*(drag*.013+grade*.017)
 if(!rack.original&&rack.cfg.loopIn){
  // A governed walk-behind runs with the blade engaged, even at rest.
  // Cutting and climbing change the colour of the engine more than its RPM.
  const load=clamp(drag*.58+grade*.7+(boost?.12:0),0,1)
  const ready=smoothStep(.95,1.87,audio.currentTime-rack.started)
  const effort=ready*clamp(v*.52+load,0,.96)
  const pitch=1+ready*(.008*v-.018*load)
  modulate(q.idle,strength*.72*Math.sqrt(1-effort),pitch,.13)
  modulate(q.load,strength*.79*Math.sqrt(effort),pitch,.25)
  return
 }
 if(q.motor){
  const original=engineVoice==='original'
  modulate(q.motor,blade*strength*.72*idle,rpm*(1+run*(original?v*.085-.052:v*.027-.019)),.26)
  modulate(q.cutter,blade*strength*(.84+.065*drag)*work,rpm*(original?.956+v*.049-sag+Number(boost)*.035:.983+v*.022-sag),.32)
 }
 if(!rack.original){
  const engine=strength*Math.sqrt(1-blade*blade)
  modulate(q.idle,engine*(ev?.22:.66)*idle,rpm*(ev?.85+.13*v:.985+.029*demand-sag),.31)
  modulate(q.load,engine*(ev?.68:.81)*work,rpm*(ev?.84+.18*v:.979+.027*demand-sag+(boost?.014:0)),.34)
 }
}
function makeWorldAudio(){
 let out=bus(worldGain),tracks={}
 for(let k of ['rain','river','meadow','night'])tracks[k]=loopTrack(out,k)
 let grass=loopTrack(engineGain,'grass')
 let grit=audio.createBiquadFilter();grit.type='lowpass';grit.frequency.value=2340;grit.connect(out)
 let scrape=loopTrack(grit,'grass',0,0,.41),windNoise=loopTrack(grit,'voltIdle',0,0,1.3)
 return {out,tracks,grass,scrape,windNoise}
}
function playEngine(fresh=false){
 const ticket=++playTicket
 initSound().then(()=>{
  if(ticket!==playTicket||mode!=='play')return
  if(shutdown){shutdown.stop();shutdown=null}
  if(!engineRack||engineRack.id!==unit||fresh){
   windDown(engineRack);engineRack=createMachine(unit,false)
   ignition=audio.currentTime;engineStarted=true;cutLoad=0
  }
  if(!worldRack)worldRack=makeWorldAudio()
  smooth(engineRack.out.gain,1,.045)
  smooth(worldRack.out.gain,1,.25)
  soundTick()
 })
}
function soundTick(){
 if(!audio||!engineRack||!worldRack||mode!=='play')return
 let v=clamp(abs(speed)/maxSp(),0,1),cut=clamp(cutLoad,0,1),run=clamp((audio.currentTime-ignition-(engineRack.tracks.motor?.89:.12))/(engineRack.tracks.motor?1.5:.64),0,1)
 rev(engineRack,v,cut,boosting,run)
 modulate(worldRack.grass,.06*cut*(.46+.54*v),.87+.18*v+cut*.066,.051)
 // Wind and wildlife yield to precipitation. River volume follows distance from the bank.
 let w=worldRack.tracks,near=hasRiver?clamp((23-abs(mower.position.z))/17,0,1):0
 near=near*near*(3-2*near)
 modulate(worldRack.scrape,plowing?.41*snowLoad:0,.462+.177*v,.068)
 modulate(worldRack.windNoise,flakeRate*(.105+v*.05),.68+.053*sin(clock*.6),.47)
 let calm=(1-flakeRate*.9)*(1-rainfall*.94)*(1-mist*.55)*(1-near*.42)
 modulate(w.meadow,.207*(1-night)*calm,.985,.95)
 modulate(w.night,.182*night*calm,.973,.98)
 modulate(w.river,.332*near*(1-.43*rainfall),1,.36)
 modulate(w.rain,.44*rainfall,.94+.112*rainfall,.24)
 if(currentWeather()!==5){stormDue=null;return}
 if(stormDue===null)stormDue=elapsed+2.5
 if(elapsed>=stormDue&&rainfall>.52&&buffers.thunder){
  stormDue=elapsed+14+Math.random()*16
  thunderVoice=audio.createBufferSource();thunderVoice.buffer=buffers.thunder
  thunderVoice.playbackRate.value=.93+Math.random()*.19
  thunderVoice.connect(bus(worldRack.out,.56));thunderVoice.start()
 }
}
function stopSound(end){
 playTicket++
 if(!audio)return
 if(engineRack)smooth(engineRack.out.gain,0,.027)
 if(worldRack){smooth(worldRack.out.gain,0,.041);modulate(worldRack.grass,0,1,.024)}
 if(thunderVoice){thunderVoice.stop(audio.currentTime+.18);thunderVoice=null}
 if(end&&rumble&&engineStarted&&engineRack?.tracks.motor){
  shutdown=audio.createBufferSource();shutdown.buffer=rumble;shutdown.connect(engineGain);shutdown.start(0,23.5)
 }
}
function cancelPreview(){
 previewTicket++
 if(audition){clearTimeout(audition.timer);windDown(audition);audition=null;musicVolume()}
 $('listen').textContent='▶  Hear engine'
}
$('listen').onclick=()=>{
 if(audition){cancelPreview();return}
 if(muted||!loudness){message('Enable engine sound in Settings to listen');return}
 let id=preview,ticket=++previewTicket
 $('listen').textContent='Loading…'
 initSound().then(()=>{
  if(ticket!==previewTicket||mode!=='dealer'||preview!==id)return
  audition=createMachine(id,true);smooth(musicGain.gain,0,.085);$('listen').textContent='■  Stop preview'
  const rack=audition,t=audio.currentTime
  smooth(rack.out.gain,1,.05)
  function demo(){
   if(audition!==rack)return
   let n=audio.currentTime-t
   if(n>=(rack.cfg.loopIn&&!rack.original?6.3:3.9)){cancelPreview();return}
   const seconds=n-(rack.cfg.loopIn&&!rack.original?2.4:0)
   const drive=clamp(min((seconds-.56)/1.19,(3.66-seconds)/.84),0,1)
   rev(rack,.055+.86*drive,rack.cfg.loopIn&&!rack.original?.7*drive:0,false,1)
   rack.timer=setTimeout(demo,54)
  }
  demo()
 })
}

// All channels use bundled songs. Only the current song and short title theme are decoded.
const channels=[
 ['88.3','Creekside','Roots & blues','#ffc487'],
 ['94.5','Sunwheel','Funk & groove','#ff9b91'],
 ['101.7','Blue Hour','Jazz lounge','#a9d8ff'],
 ['107.1','Afterlight','Electronic','#d7bcff'],
 ['89.7','Snowline','Piano','#acf0ff'],
 ['96.3','Daybreak','Island pop','#ffda88'],
 ['99.1','Redline','Driving rock','#fca19c'],
 ['104.3','Haywire','Comic tunes','#b7ed86']
]
const tunes=["Porch Blues", "Whiskey on the Mississippi", "Daily Beetle", "Funkorama", "Funk Game Loop", "Local Forecast", "George Street Shuffle", "Night on the Docks - Sax", "Lobby Time", "Digital Lemonade", "Electrodoodle", "Laser Groove", "Winter Chimes", "Gymnopedie No 1", "Touching Moments One - Pulse", "Carefree", "Life of Riley", "Beachfront Celebration", "Motivator", "Riptide", "Take the Lead", "Adventure Meme", "Monkeys Spinning Monkeys", "The Builder", "Wholesome", "Windswept", "Frozen Star"]
let station=clamp(Math.floor(+get('dial',0)||0),0,channels.length-1),radioOn=!!get('tuned',true),radioLevel=get('fmLevel',28),titleLevel=get('titleLevel',37)
let trackAt=channels.map((_,i)=>clamp(Math.floor(get('tracks',[])[i]||0),0,2))
const menuSongs=['theme',24,25,26]
let themeIndex=clamp(Math.floor(+get('menuSong',0)||0),0,menuSongs.length-1)
const isTitle=id=>menuSongs.includes(id)
const themeName=()=>themeIndex?tunes[menuSongs[themeIndex]]:'Dawn on Clover River'
function changeTheme(direction,automatic=false){
 if(playing&&isTitle(playing.id))forgetSong()
 themeOffset=0
 themeIndex=(themeIndex+menuSongs.length+direction)%menuSongs.length
 if(!automatic&&!titleLevel){titleLevel=+get('lastTitle',37)||37;put('titleLevel',titleLevel)}
 put('menuSong',themeIndex);paintRadio();playMusic()
}
$('prevTheme').onclick=()=>changeTheme(-1)
$('nextTheme').onclick=()=>changeTheme(1)
let cue=channels.map(()=>0),themeOffset=0,audioRequest=0,playing=null,requested=null,themePCM=null,tunerOpen=false,inBackground=false,musicError=false
const currentSong=()=>station*3+trackAt[station]
const usingRadio=()=>['play','pause','atlas','done'].includes(mode)
const wanted=()=>inBackground?null:usingRadio()?(radioOn?currentSong():null):menuSongs[themeIndex]
const musicScale=()=>muted||inBackground?0:usingRadio()?radioLevel*.007*(mode==='play'?1:.44):titleLevel*.008*(mode==='dealer'?.26:mode==='home'?1:.70)
function musicVolume(){
 if(!audio||!musicGain)return
 smooth(musicGain.gain,audition?0:musicScale(),.053)
}
function forgetSong(){
 if(!playing)return
 const {src,gain,id,start,offset,duration}=playing
 let cursor=(offset+audio.currentTime-start)%duration
 if(isTitle(id))themeOffset=cursor;else cue[Math.floor(id/3)]=cursor
 playing=null
 src.onended=null
 gain.gain.cancelScheduledValues(audio.currentTime)
 smooth(gain.gain,0,.033);src.stop(audio.currentTime+.18)
}
function advanceTrack(){
 cue[station]=0;trackAt[station]=(trackAt[station]+1)%3;put('tracks',trackAt)
}
async function playMusic(){
 if(typeof AudioContext==='undefined')return
 initSound();musicVolume()
 let id=wanted()
 if(requested===id&&!musicError)return
 let ticket=++audioRequest
 forgetSong();requested=id;musicError=false
 if(id===null)return
 try{
  let pcm=id==='theme'?themePCM:null
  if(!pcm){

   const songs={"theme": "media/theme-e806571a97c4.mp3", "0": "media/track0-4fa51ccef300.mp3", "1": "media/track1-c39178c8bd46.mp3", "2": "media/track2-92b15c6ef93f.mp3", "3": "media/track3-c542c14baaee.mp3", "4": "media/track4-8de8c2f8af2a.mp3", "5": "media/track5-c053722dc615.mp3", "6": "media/track6-ac2e4f49557c.mp3", "7": "media/track7-4921447a35b5.mp3", "8": "media/track8-9d48a924dd97.mp3", "9": "media/track9-6d6db61ef9a1.mp3", "10": "media/track10-48e52bdb19cb.mp3", "11": "media/track11-94153f7d79fb.mp3", "12": "media/track12-6dfe61fa2333.mp3", "13": "media/track13-3ff9bd29a391.mp3", "14": "media/track14-27044286d59f.mp3", "15": "media/track15-05e5429761a2.mp3", "16": "media/track16-b1cd0b75fcbd.mp3", "17": "media/track17-89f601e4ae16.mp3", "18": "media/track18-a9e75b0ab2cc.mp3", "19": "media/track19-1de455b296e9.mp3", "20": "media/track20-57f1de42bbd8.mp3", "21": "media/track21-3a2f30951fd7.mp3", "22": "media/track22-1a57e2e8eb2c.mp3", "23": "media/track23-d347f6f40596.mp3", "24": "media/track24-115ca1cd62a7.mp3", "25": "media/track25-1b0c2340e4d6.mp3", "26": "media/track26-e60b44e0f37e.mp3"}
   const response=await fetch(songs[id],{cache:'force-cache'})
   if(!response.ok)throw Error('Audio unavailable')
   if(ticket!==audioRequest){response.body?.cancel();return}
   const data=await response.arrayBuffer()
   if(ticket!==audioRequest)return
   pcm=await audio.decodeAudioData(data)
   if(id==='theme')themePCM=pcm
  }
  if(ticket!==audioRequest||wanted()!==id)return
  let src=audio.createBufferSource(),gain=bus(musicGain),offset=isTitle(id)?themeOffset:cue[station]
  src.buffer=pcm;src.connect(gain);src.loop=false
  if(offset>pcm.duration-.25)offset=0
  let start=audio.currentTime
  playing={id,src,gain,offset,start,duration:pcm.duration}
  src.onended=()=>{
   if(ticket!==audioRequest)return
   if(isTitle(id)){playing=null;requested=null;changeTheme(1,true);return}
   if(id!==currentSong())return
   playing=null;requested=null;advanceTrack();paintRadio();playMusic()
  }
  src.start(0,offset);smooth(gain.gain,1,.16)
  if(isTitle(id))$('themeButton').textContent=titleLevel?'♪  '+themeName():'♪  Menu music off'
 }catch(e){
  if(ticket!==audioRequest)return
  musicError=true;requested=null
  console.warn('Track could not play',id,e)
  if(isTitle(id))$('themeButton').textContent='♪  Play menu music'
  else $('tuneTitle').textContent='Select a different song'
 }
}
function paintRadio(){
 let [freq,name,genre,tint]=channels[station]
 $('receiver').style.color=radioOn?tint:'#bbccbf'
 $('tuneName').textContent=radioOn?name:'Radio off'
 $('band').textContent=radioOn?freq+' FM':'FM'
 $('tuneTitle').textContent=radioOn?tunes[currentSong()]:'Select a station'
 $('stationList').hidden=!tunerOpen||mode!=='play'
 $('receiver').className='card'+(radioOn&&!muted&&radioLevel?' active':'')
 $('fmPower').title=radioOn?'Switch radio off (K)':'Switch radio on (K)'
 $('fmVolume').value=radioLevel;$('levelRadio').value=radioLevel;$('levelRadioPct').textContent=radioLevel+'%'
 $('levelTitle').value=titleLevel;$('levelTitlePct').textContent=titleLevel+'%'
 $('themeButton').textContent=titleLevel?'♪  '+themeName():'♪  Menu music off'
 if(typeof document.querySelectorAll==='function'){
  $('openList').setAttribute('aria-expanded',String(tunerOpen))
  $('fmPower').setAttribute('aria-pressed',String(radioOn))
  channels.forEach((c,j)=>{$('station'+j).className=j===station&&radioOn?'selected':''})
 }
}
function setStation(n){
 station=(n+channels.length)%channels.length;radioOn=true;tunerOpen=false
 put('dial',station);put('tuned',true);paintRadio();playMusic()
}
function toggleRadio(){
 radioOn=!radioOn;put('tuned',radioOn);tunerOpen=false;paintRadio();playMusic()
}
function skipSong(){
 if(playing&&!isTitle(playing.id))forgetSong()
 radioOn=true;put('tuned',true);advanceTrack();paintRadio();playMusic()
}
function menuAudio(){
 tunerOpen=false;paintRadio();playMusic()
}
$('openList').onclick=()=>{tunerOpen=!tunerOpen;paintRadio()}
$('fmPower').onclick=toggleRadio
$('fmLess').onclick=()=>setStation(station-1)
$('fmMore').onclick=()=>setStation(station+1)
$('skipSong').onclick=skipSong
$('themeButton').onclick=()=>{
 if(audio&&audio.state==='running'&&!musicError&&titleLevel)titleLevel=0
 else titleLevel=+get('lastTitle',37)||37
 put('titleLevel',titleLevel);paintRadio();playMusic()
}
$('stationButtons').innerHTML=channels.map(([freq,name,tag,color],i)=>'<button id="station'+i+'" style="--tint:'+color+'"><b>'+freq+'</b><strong>'+name+'</strong><span>'+tag+'</span></button>').join('')
channels.forEach((_,i)=>$('station'+i).onclick=()=>setStation(i))
$('fmVolume').oninput=$('levelRadio').oninput=e=>{
 radioLevel=+e.target.value;put('fmLevel',radioLevel);paintRadio();musicVolume()
}
$('levelTitle').oninput=e=>{
 titleLevel=+e.target.value;put('titleLevel',titleLevel);if(titleLevel)put('lastTitle',titleLevel)
 paintRadio();musicVolume()
}
if(typeof window.addEventListener==='function'){
 const wake=()=>{
  if(inBackground){inBackground=false;playMusic()}
  if(audio&&audio.state==='suspended')audio.resume().catch(()=>{})
  if(musicError)playMusic()
 }
 window.addEventListener('pointerdown',e=>{
  wake()
  if(tunerOpen&&!$('receiver').contains(e.target)){tunerOpen=false;paintRadio()}
 },true)
 window.addEventListener('keydown',wake,true)
 window.addEventListener('focus',()=>{inBackground=false;playMusic()})
 window.addEventListener('blur',()=>{inBackground=true;playMusic()})
}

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

function chime(n){
 if(!audio||muted)return
 for(let [ratio,vol] of [[1,.082],[2,.023]]){
 let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.frequency.value=n*ratio;o.connect(g);g.connect(mix)
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.54);o.start();o.stop(t+.56)
 }
}

function dropStars(){
 let shape=new T.Shape()
 for(let j=0;j<10;j++){let a=j*pi/5,r=j%2?.35:.68;shape[j?'lineTo':'moveTo'](sin(a)*r,cos(a)*r)}
 let star=new T.ExtrudeGeometry(shape,{depth:.13,bevelThickness:.05,bevelSize:.065,bevelSegments:2})
 let gold=new T.MeshStandardMaterial({color:0xffc924,emissive:0xe69314,emissiveIntensity:.22,metalness:.64,roughness:.29})
 for(let [x,z] of prizes){
 let g=group(scene,x,1,z);prizeList.push(g)
 mesh(g,star,0xffba08,0,0,0,1,1,1).material=gold

 halo(g,0,0,0,3,.48)
 }
}
function nowArea(){return stage}
function percent(j){return tour&&j<stage?100:zoneSize[j]?Math.floor(100*done[j]/zoneSize[j]):0}
function reward(info){
 earned++;dirty=true;energy=min(100,energy+30);chime(704);setTimeout(()=>chime(940),110)
 message(info+'　+1 ★　·　U to upgrade')
}
function mow(){
 if(plowing)return 0
 let q=footprint(unit)[1],sn=sin(yaw),cs=cos(yaw),x=mower.position.x+q[0]*sn,z=mower.position.z+q[0]*cs,half=cutHalf(unit)+.105,reachZ=q[2]+.16,rad=hypot(half,reachZ)+.1,n=0,previous=done.slice()
 pen.fillStyle='#afe16c'
 for(let j=max(0,Math.floor((z+H-rad)*R));j<min(Z,(z+H+rad)*R);j++)
 for(let i=max(0,Math.floor((x+W-rad)*R));i<min(N,(x+W+rad)*R);i++){
  let id=j*N+i,age=mask[id];if(parcels[id]!==stage||age<11||hasSnow()&&buried((j>>1)*sw+(i>>1)))continue
  let u=(i+.5)/R-W,v=(j+.5)/R-H
  if(abs((u-x)*cs-(v-z)*sn)>half||abs((u-x)*sn+(v-z)*cs)>reachZ)continue
  gx0=min(gx0,i);gx1=max(gx1,i);gz0=min(gz0,j);gz1=max(gz1,j)


  cutCell(id);n++
  if(isDone(id))continue
  bits[id>>3]|=1<<(id&7)

  pen.fillRect(i,j,1,1);done[stage]++;count++
 }
 if(!n)return 0
 collectGrass(n)
 for(let j=0;j<yards.length;j++)for(let v of thresholds)if(previous[j]*100<zoneSize[j]*v&&done[j]*100>=zoneSize[j]*v)reward((freePlay?'Free Play':yards[j])+'  '+v+'%')
 for(let k=0;k<min(n,2);k++){
  let b=flakes[next++%flakes.length],v=1+rand()*2.5
  let xx=x+cs*(q[1]-.15),zz=z-sn*(q[1]-.15);b.visible=true;b.position.set(xx,altitude(xx,zz)+.34,zz)
  b.vel=[cos(yaw)*v+sin(yaw),1+rand()*2.4,-sin(yaw)*v+cos(yaw)]
 }
 return n
}
function hud(){
 let j=nowArea(),pct=percent(j)
 $('yard').textContent=freePlay?'Free Play  ·  '+density+'% assets':(j+1)+' / '+plots.length+'   '+yards[j]
 $('val').textContent=pct+'%'
 $('targetPct').textContent=won||freePlay?'':' / '+clearPercent+'%'
 $('fill').style.width=min(100,100*done[j]/cutTarget(j))+'%'
 $('goal').textContent=won||freePlay&&count===total?'Complete':Math.ceil(max(0,cutTarget(j)-done[j])/36).toLocaleString('en-US')+' m² left'
 $('stars').textContent='★ '+balance()
 $('wxLabel').textContent=weatherName();$('watch').textContent=(flakeRate>.04?'❄  ':rainfall>.1?'☂  ':cloudiness>.48?'☁  ':night>.5?'☾  ':'☀  ')+labelTime()
 $('alt').textContent=Math.round(mower.position.y)+' m  ·  '+(Math.round(100*incline(mower.position.x,mower.position.z,yaw)))+'% grade';$('session').textContent='Drive time  '+Math.floor(elapsed/60)+':'+String(Math.floor(elapsed%60)).padStart(2,'0')
 $('km').textContent=Math.round(abs(speed)*3.6);$('power').textContent=boosting?'⚡ TURBO':overheated?'RECHARGING':'⚡ SHIFT'
 $('energy').style.width=energy+'%';$('energy').style.background=boosting?'#ffcb50':'var(--lime)'
 $('compass').hidden=!waypoint
 if(waypoint){
  let dx=waypoint[0]-mower.position.x,dz=waypoint[1]-mower.position.z
  $('meters').textContent=Math.round(hypot(dx,dz))+' m'
  $('point').style.transform='rotate('+(Math.atan2(dx,-dz)+yaw)+'rad)'
 }
 snowHud();lampHud();conditionHud();widthHud();tradeHud();if(clock>=nextMap||nextMap>clock+.107){drawMap(ctx,false);nextMap=clock+.105}
}
let nextMap=0
function drawMap(c,large){
 const [w,n,s]=plots[stage],scale=large?1:min(W/(w+3),2*H/(s-n+6))
 const ratio=large?1/3:scale/6
 c.setTransform(ratio,0,0,ratio,large?0:168-N*ratio/2,large?0:144-(H+(s+n)/2)*R*ratio)
 c.fillStyle='#3caac6';c.fillRect(0,0,N,Z);c.drawImage(map,0,0);if(snowDepth>0){c.save();c.globalAlpha=snowDepth;c.drawImage(snowSheet,0,0,N,Z);c.restore()}
 if(bankCells.size)c.drawImage(bankSheet,0,0,N,Z)
 c.save();c.translate(N/2,Z/2);c.scale(R,R)
 if(hasRiver)for(let x of bridges){c.fillStyle='#e9bc81';c.fillRect(x-7,-6.25,14,12.5)}
 for(let [x,z,r,spread,name] of peaks){
 c.lineWidth=.46;c.strokeStyle='#fff6c466'
 for(let j=1;j<4;j++){c.beginPath();c.arc(x,z,j*spread*.21,0,pi*2);c.stroke()}
 c.fillStyle='#fffbdf';c.beginPath();c.moveTo(x,z-3.4);c.lineTo(x+3,z+1.7);c.lineTo(x-3,z+1.7);c.closePath();c.fill()
 }
 for(let [x,z,r,kind] of obstacles){
 c.fillStyle=kind==='rock'?'#777666':'#164a3c';c.beginPath();c.arc(x,z,r+.18,0,pi*2);c.fill()
 }
 for(let i=0;i<prizes.length;i++){
 if(collected.has(prizeIDs[i])||!landOpen(...prizes[i]))continue
 let [x,z]=prizes[i];c.beginPath()
 for(let j=0;j<10;j++){let a=j*pi/5,r=(j%2?.51:1)*(large?3.1:4.4/scale);c.lineTo(x+sin(a)*r,z-cos(a)*r)}
 c.closePath();c.strokeStyle='#825a12';c.lineWidth=.59;c.stroke();c.fillStyle='#ffdb41';c.fill()
 }
 c.fillStyle='#061d23bc'
 c.fillRect(-W,-H,W*2,n+H);c.fillRect(-W,s,W*2,H-s)
 c.fillRect(-W,n,W-w,s-n);c.fillRect(w,n,W-w,s-n)
 c.lineWidth=(large?.86:1.23)/scale;c.strokeStyle='#ffe385';c.strokeRect(-w,n,w*2,s-n)
 for(let [x,z,a,b] of buildings){c.fillStyle='#844636';c.fillRect(x-a,z-b,2*a,2*b)}
 c.textAlign='center'
 for(let [x,z] of depots){
  if(!landOpen(x,z))continue
  let r=large?4.36:6.5/scale;c.fillStyle='#123c2b';c.beginPath();c.arc(x,z,r,0,pi*2);c.fill();c.lineWidth=.92;c.strokeStyle='#ffe18a';c.stroke();c.fillStyle='#ffdf65';c.font='bold '+r*1.65+'px Helvetica';c.fillText('$',x,z+r*.54)
 }
 let p=mower.position
 if(waypoint){
 let [x,z]=waypoint
 c.strokeStyle='#77faff';c.lineWidth=large?.48:.86;c.beginPath();c.setLineDash([1.1,1.22]);c.moveTo(p.x,p.z);c.lineTo(x,z);c.stroke();c.setLineDash([])
 c.beginPath();c.arc(x,z,2.12,0,7);c.fillStyle='#23e9ff';c.fill();c.strokeStyle='white';c.stroke()
 }
 c.translate(p.x,p.z);c.rotate(-yaw);let f=large?1.15:1.79/scale;c.scale(f,f);c.beginPath();c.moveTo(0,-4.2);c.lineTo(-2.9,3.3);c.lineTo(0,2.1);c.lineTo(2.9,3.3);c.closePath();c.fillStyle='#e53319';c.fill();c.lineWidth=.81;c.strokeStyle='white';c.stroke();c.restore()
}
$('summitPin').hidden=tour&&!peaks.length
$('summitPin').innerHTML='<option value="-1">Route to a hilltop…</option>'+peaks.map(([x,z,h,r,name],i)=>'<option value="'+i+'">'+name+' · '+Math.round(altitude(x,z))+' m</option>').join('')
$('summitPin').onchange=e=>{
 let peak=peaks[Number(e.target.value)]
 if(peak&&!landOpen(...peak)){message('This peak is still locked');return}
 if(peak){waypoint=peak.slice(0,2);persist();showMap();e.target.blur()}
}
function showMap(){
 drawMap($('bigMap').getContext('2d'),true)
 $('mapTitle').textContent=freePlay?'Free Play':'Stage '+(stage+1)+' / '+plots.length
 $('regions').innerHTML=freePlay?'<div class="item">'+density+'% assets　·　'+percent(stage)+'% cut</div>':plots.map(([w,n,s,name,desc],i)=>(i>=7)!==!!tour?'':'<div class="item"><div class="flex between"><b>'+name+'</b><span>'+(i>stage?'Locked':percent(i)+'%')+'</span></div><div class="track"><div style="width:'+percent(i)+'%"></div></div></div>').join('')
 $('pinHelp').textContent=freePlay?'The whole valley is open. Light green shows cut grass. Click to mark a spot.':plots[stage][4]+'. Gold marks the boundary. Light green is cut. '+(won?'Campaign cleared.':'Mow '+clearPercent+'% to advance.')+' Click to mark a spot.'
 $('clearPin').hidden=!waypoint
 $('summitPin').value=String(peaks.findIndex(([x,z])=>waypoint&&waypoint[0]===x&&waypoint[1]===z))
}
function message(t){$('toast').hidden=false;$('toast').textContent=t;timer=2.6}
function titles(){
 $('status').innerHTML='Stage '+(stage+1)+' / '+plots.length+'　·　'+yards[stage]+'<br>'+percent(stage)+'% cleared　·　'+labelTime()
 $('go').textContent=elapsed?'Continue':'Start campaign'
 $('starsTotal').innerHTML='<b>★</b>　'+balance()+'　 ·　'+money(cash)
}
let equipmentTab=0
function selectEquipment(tab){
 equipmentTab=tab;workshop()
}
$('shopParts').onclick=()=>selectEquipment(0)
$('shopUnique').onclick=()=>selectEquipment(1)
$('shopHills').onclick=()=>selectEquipment(2)
$('shopLights').onclick=()=>selectEquipment(4)
function workshop(note){
 ;['shopParts','shopUnique','shopHills','shopService','shopLights'].forEach((id,i)=>$(id).className=i===equipmentTab?'chosen':'')
 $('credits').textContent='★ '+balance()+'    /    '+money(cash)
 $('activeName').textContent=model().name
 $('rows').replaceChildren()
 $('rows').hidden=equipmentTab===3;$('service').hidden=equipmentTab!==3
 $('workIntro').textContent=equipmentTab===4?'Lights for this mower · Drag the model to inspect your fittings.':equipmentTab===3?'Service this machine anywhere using your grass sales.':'Spend stars or cash to upgrade this mower.'
 if(equipmentTab===3){servicePanel(note);return}
 upgrades().forEach(([name,fmt,effect],i)=>{
 if((i<5?0:i<7?1:i<10?2:4)!==equipmentTab)return
 if(i===5||i===7){let h=document.createElement('div');h.className='sectionLabel';h.textContent=i===7?'Traction, braking and recovery':'Exclusive to '+model().name;$('rows').appendChild(h)}
 let n=up[i],maxed=n===bounds[i],row=document.createElement('div');row.className='up flex between'
 row.innerHTML='<div><b>'+name+'<span class="lv">'+'●'.repeat(n)+'○'.repeat(bounds[i]-n)+'</span></b><small>'+(effect?effect+'　':'')+fmt(n)+(maxed?'':' → '+fmt(n+1))+'</small></div>'
 let actions=document.createElement('div');actions.className='flex pay'
 if(maxed)actions.innerHTML='<small>MAX</small>'
 else for(let type of ['star','cash']){
 let b=document.createElement('button'),star=type==='star',cost=star?priceStars(i,n):priceCash(unit,i,n)
 b.textContent=star?'★ '+cost:money(cost);b.disabled=(star?balance():cash)<cost;b.className=type
 b.onclick=()=>buy(i,type);actions.appendChild(b)
 }
 row.appendChild(actions);$('rows').appendChild(row)
 })
 $('gearHint').textContent=note||(equipmentTab===4?'L switches the headlights. Fog lights come on automatically in fog.':equipmentTab===2?'Steep climbs slow you down. Traction reduces the speed loss.':'Earn stars at 10%, 35%, 65% and 90% coverage per stage.')
}
function buy(i,type='star'){
 let n=up[i];if(i<0||i>=bounds.length||!Number.isInteger(i))return false;if(!owned.includes(unit)||n>=bounds[i])return false
 if(type==='cash'){let v=priceCash(unit,i,n);if(cash<v)return false;cash-=v}
 else{let v=priceStars(i,n);if(balance()<v)return false;spent+=v}
 up[i]++;fit(unit);ensureClear();persist();chime(990);workshop(upgrades()[i][0]+' fitted to '+model().name+'.')
 return true
}
let returnTo='home'
function state(s){
 releaseCamera()
 let from=mode
 if(from==='locker'&&s!=='locker')endFitting()
 if(from==='dealer')cancelPreview()
 if((s==='workshop'||s==='garage')&&!['workshop','garage','locker'].includes(from))returnTo=from
 if(from==='play'&&s!=='play'){persist();stopSound(s==='done')}
 if(s==='home'){speed=0;boosting=false;rise=0}
 if((s==='home'||from==='home')&&s!==from)Object.assign(inspectCam,viewState())
 mode=s;document.body.dataset.screen=s;menuAudio();keys={};nextHud=0;nextMap=0;$('toast').hidden=true
 for(let id of ['home','garage','workshop','atlas','locker'])$(id).hidden=s!==id
 $('hud').hidden=s!=='play'
 $('overlay').hidden=!['done','pause','options','setup'].includes(s)
 $('playMenu').hidden=s==='setup';$('freeMenu').hidden=s!=='setup'
 if(s==='home')titles();$('dealer').hidden=s!=='dealer'
 if(s==='dealer')showOffer()
 if(s==='atlas')showMap()
 if(s==='garage')showGarage()
 if(s==='locker')showLocker()
 if(s==='workshop'){
  equipmentTab=up.slice(0,7).every((v,j)=>v===bounds[j])?2:0;workshop();$('return').textContent=returnTo==='play'?'Resume　↵':'Back　↵'
 }
 if(!$('overlay').hidden&&s!=='setup')renderMenu(s)
}
function begin(){
 if(mode==='locker'){closeLocker();return}
 if(mode==='garage'){state('workshop');return}
 if(mode==='setup'){enterField();return}
 if(mode==='options'){state('home');return}
 if(mode==='workshop'&&returnTo!=='play'){state(returnTo);return}
 if(mode==='play')return
 let fresh=mode==='home'||mode==='done'||!engineStarted
 state('play');playEngine(fresh);camYaw=yaw
 if(fresh&&window.touchField)message('Hold the pedals to drive. Drag to look around.')
 else if(fresh)message(snowing?'X   Fit plow    ·    V   Leave a pile    ·    T   Fold in':'G   Find grass　·　Tab   Map　·　I   Hide dashboard　·　P   Pause')
}
function home(){
 if(freePlay){switchField(null);return}
 fit(unit);state('home')
}
function refield(){
 if(!won&&!freePlay)return
 if(tour){round++;if(!travelTo(0))round--;return}
 stage=freePlay?lastStage:0;round++;won=false;collected.clear();bits.fill(0);seedField();markPlot();mower.position.set(homeX,0,homeZ);yaw=camYaw=0;ensureClear();tread=0;tireMarks.count=0;waypoint=null
 persist();begin();message(freePlay?'Free Play   ·   Fresh grass':'Season '+round+'   ·   Fresh lawns and stars')
}

function toggleDash(){
 const panel=$('hud')
 panel.className=panel.className==='minimal'?'':'minimal'
 message(panel.className?'I   Show dashboard':'I   Hide dashboard')
}

let marketReturn='home'
function cutCell(id){
 mask[id]=1
 if(petals.has(id)){blossoms.setMatrixAt(petals.get(id)[0],tiny);blossoms.instanceMatrix.needsUpdate=true}
}
function collectGrass(n){
 let limit=capacity()*36
 if(cargo>=limit)return
 cargo=min(limit,cargo+Math.round(n*(hp(1)<35?.75:1)*(1+(unit===2?.22*up[6]:unit===5?.32*up[5]:unit===8?.17*up[6]:0))))
 if(cargo===limit&&!depots.length){sell();return}
 if(cargo===limit){routeMarket();message('Hopper full • Excess grass is mulched. Follow the arrow.')}
}
function routeMarket(){
 if(!depots.length)return sell()
 waypoint=nearest().slice();persist()
 if(mode==='atlas')showMap()
 else message('Route set • Follow the arrow to the grass market')
}
function sell(){
 if(depots.length&&depotDist(nearest())>saleRadius()){routeMarket();return false}
 if(cargo<36){message('Collect at least 1 L of grass to sell');return false}
 let price=payout()
 cash+=price;cargo%=36
 if(depots.length&&waypoint&&hypot(waypoint[0]-nearest()[0],waypoint[1]-nearest()[1])<1)waypoint=null
 persist();message('Sold '+money(price)+'   •   B   Shop mowers')
 chime(880);setTimeout(()=>chime(1175),100)
 return true
}
function tradeHud(){
 let dist=depots.length?depotDist(nearest()):0,onPad=dist<=saleRadius(),full=cargo>=capacity()*36
 $('bank').textContent=money(cash)
 $('load').textContent=litres()+' / '+capacity()+' L'
 $('loadbar').style.width=min(100,100*cargo/(36*capacity()))+'%'
 $('loadbar').style.background=full?'#ffbf53':'#a9eb66'
 $('sell').textContent=onPad?'E  ·  Sell for '+money(payout()):full?'F  ·  Full • Find buyer':'F  ·  Market '+Math.round(dist)+' m'
 $('sell').className=onPad?'here':''
 $('shopLink').textContent='B  ·  '+model().name
}
$('dawn').onclick=()=>{
 time=8;persist();begin();message('Morning • 8:00 AM')
}
function openDealer(){
 marketReturn=mode;preview=unit;state('dealer')
}
function closeDealer(){
 fit(unit)
 if(marketReturn==='play')begin();else state('home')
}
const showcase=[6,0,7,1,4,2,8,3,5,9]
function browse(d){preview=showcase[(showcase.indexOf(preview)+d+models.length)%models.length];showOffer()}
function showOffer(){
 cancelPreview()
 fit(preview)
 let m=models[preview],has=owned.includes(preview),current=preview===unit
 $('wallet').textContent=money(cash)
 $('kind').textContent=String(showcase.indexOf(preview)+1).padStart(2,'0')+' / '+models.length+'　·　'+m.type+(has?'　·　'+grade(preview)+'%':'')
 $('vehicleName').textContent=m.name
 $('listen').title='Preview · '+(engineVoice==='original'?'Original mower':motors[preview].label)
 $('story').textContent=m.desc+'  '+specific[preview].map(x=>x[0]).join(' + ')+'.'
 $('specs').innerHTML=[['Cut width',width(preview).toFixed(1)+' m'],['Top speed',Math.round(ratedSpeed(preview)*3.6)+' km/h'],['Hopper',capacity(preview).toLocaleString('en-US')+' L']].map(([k,v])=>'<div class="flex between"><span>'+k+'</span><b>'+v+'</b></div>').join('')
 $('buy').disabled=!current&&((!has&&cash<m.cost)||cargo>capacity(preview)*36)
 $('buy').textContent=current?'Upgrade mower':has?'Equip mower':'Buy  ·  '+money(m.cost)
 $('dealNote').textContent=current?'Equipped · '+kits[unit].reduce((a,b)=>a+b,0)+(kits[unit].reduce((a,b)=>a+b,0)===1?' part':' parts')+' fitted. Choose upgrades for this machine.':cargo>capacity(preview)*36?'Sell your grass before switching to a smaller hopper.':!has&&cash<m.cost?'Earn '+money(m.cost-cash)+' more. Sell grass for $1 per litre.':has?'Your installed parts are saved.':'Stock model. All upgrades start at level zero.'
}
function purchase(){
 const m=models[preview]
 if(unit===preview||cargo>capacity(preview)*36)return false
 if(!owned.includes(preview)){
  if(cash<m.cost)return false
  cash-=m.cost;owned.push(preview)
 }
 if(pushedSnow)leaveBank()
 unit=preview;up=kits[unit];resetTravel();ensureClear();paint=finishes[unit];speed=0;energy=100;fit(unit);persist();showOffer();chime(784);return true
}
function upgradeFromDealer(){
 if(preview!==unit){purchase();return}
 state('workshop');returnTo='dealer';$('return').textContent='Dealership　↵'
}
$('buy').onclick=upgradeFromDealer;$('dismiss').onclick=closeDealer
$('prev').onclick=()=>browse(-1);$('next').onclick=()=>browse(1)
$('shopLink').onclick=$('shopDoor').onclick=openDealer
$('sell').onclick=()=>!depots.length||depotDist(nearest())<=saleRadius()?sell():routeMarket()
$('graphics').onchange=e=>{quality=Number(e.target.value);window.faster=!quality;size();persist();e.target.blur()}

function showGarage(){
 $('paintTitle').textContent=paints[paint]?.[0]||'Factory finish'
 $('paintNote').textContent='Collect stars across the valley to unlock finishes. You have '+points()+' lifetime stars.'
 $('swatches').replaceChildren()
 ;[[ 'Factory',model().color,model().color,0],...paints].forEach(([title,f,h,cost],j)=>{let i=j-1;
 let b=document.createElement('button');b.title=title;b.className='chip'+(i===paint?' sel':'')+(points()<cost?' locked':'')
 b.style.background='linear-gradient(155deg,#'+h.toString(16).padStart(6,'0')+',#'+f.toString(16).padStart(6,'0')+')'
 b.textContent=points()<cost?'★ '+cost:i===paint?'✓':''
 b.onclick=()=>{
  if(points()<cost){$('paintNote').textContent=title+' unlocks at '+cost+' stars. You need '+(cost-points())+' more.';return}
  paint=i;finishes[unit]=paint;fit(unit);persist();showGarage()
 }
 $('swatches').appendChild(b)
 })
}
function mute(){muted=!muted;put('quiet',muted);syncVolume();if(mode==='play'||mode==='home')message(muted?'Sound off':'Sound on')}
$('mix').oninput=e=>{loudness=Number(e.target.value);put('engineLevel',loudness);syncVolume()}
$('quiet').onclick=mute

// Camera controls live only on the 3D canvas so UI buttons and scrolling panels keep their own input.
const viewState=()=>({az:0,tilt:0,zoom:1,active:false})
const fieldCam=viewState(),cabCam=viewState(),mapCam=viewState(),inspectCam=viewState(),fitCam=viewState()
const isInspection=()=>['dealer','workshop','garage','home'].includes(mode)
const orbitView=()=>mode==='locker'?fitCam:isInspection()?inspectCam:mode==='play'?[fieldCam,cabCam,mapCam][view]:null
let grab=null
const orbitTarget=new T.Vector3()
function centerView(){
 releaseCamera()
 const o=orbitView()
 if(o)Object.assign(o,viewState())
 if(o===fitCam)turnLook=-.27
 if(o===fieldCam)camYaw=yaw
}
function grabCamera(e){
 const o=orbitView()
 if(!o||grab||e.button!==0||e.isPrimary===false)return
 if(!o.active&&o===inspectCam)o.az=mode==='home'?2.36+.15*sin(clock*.33):2.34+clock*.165
 o.active=true
 grab={id:e.pointerId,o,x:e.clientX,y:e.clientY}
 e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.style.cursor='grabbing'
 e.preventDefault()
}
function moveCamera(e){
 if(!grab||e.pointerId!==grab.id||grab.o!==orbitView())return
 const {x,y,o}=grab,dx=e.clientX-x,dy=e.clientY-y
 grab.x=e.clientX;grab.y=e.clientY
 const gain=5.9/max(565,min(1190,innerWidth*.74))
 if(o===fitCam)turnLook+=dx*gain
 else o.az-=dx*gain
 const low=o===cabCam?-.99:o===mapCam?-.98:o===fitCam?-.22:-.37
 const high=o===mapCam?0:o===cabCam?.97:o===fitCam?.48:.89
 o.tilt=clamp(o.tilt+dy*gain*(o===cabCam?-1:.59),low,high)
}
function releaseCamera(e){
 if(!grab||e&&e.pointerId!==grab.id)return
 const el=renderer.domElement,id=grab.id;grab=null
 if(el?.hasPointerCapture?.(id))el.releasePointerCapture(id)
 if(el)el.style.cursor='grab'
}
function zoomCamera(e){
 const o=orbitView();if(!o)return
 e.preventDefault()
 const raw=e.deltaY*(e.deltaMode===1?15:1)
 o.zoom=clamp(o.zoom*Math.exp(clamp(raw*.0019,-.25,.25)),o===fitCam?.49:o===cabCam?.6:o===mapCam?.44:.73,o===cabCam?1.22:o===fitCam?1.32:o===inspectCam?1.45:1.95)
}
if(renderer.domElement){
 const el=renderer.domElement
 el.style.touchAction='none';el.style.cursor='grab'
 el.onpointerdown=grabCamera;el.onpointermove=moveCamera
 el.onpointerup=e=>{moveCamera(e);releaseCamera(e)}
 el.onpointercancel=el.onlostpointercapture=releaseCamera
 el.ondblclick=centerView;el.addEventListener('wheel',zoomCamera,{passive:false})
}
function placeCamera(menu,p,dt){
 const portrait=(innerWidth<innerHeight||innerWidth<=630)&&mode==='home'
 const shop=mode!=='home'
 camera.fov=menu?46:view===1?72*cabCam.zoom:view===2?64:57+clamp((speed-maxSp())/3.65,0,1)*7
 camera.updateProjectionMatrix()
 if(mode==='locker'){
  const d=3.74*max(1,1.38/camera.aspect)*fitCam.zoom,angle=.038+fitCam.tilt
  mannequin.rotation.y=turnLook
  mannequin.position.set(p.x,p.y+.502,p.z);podium.position.copy(p)
  const y=p.y+1.63+max(0,1-fitCam.zoom)*1.31
  camera.position.set(p.x,y+d*sin(angle),p.z-d*cos(angle))
  camera.lookAt(p.x+.19*d*camera.aspect,y,p.z)
 }else if(menu){
  const a=inspectCam.active?inspectCam.az:shop?2.34+clock*.165:2.36+.15*sin(clock*.33)
  const dist=(walking(preview)?4.34:shop?5.7:5.55)+max(.05,width(preview)-3)*(shop?.862:.70)+(preview===5?1.23:preview===1?1.54:0)
  const h=(shop?1.85+dist*.073:1.21),r=hypot(dist,h)*inspectCam.zoom*(shop?1:portrait?Math.max(1.21,.85/camera.aspect):Math.max(.865,1.19/camera.aspect))
  const theta=clamp(Math.atan2(h,dist)+inspectCam.tilt,-.025,1.18),d=r*cos(theta)
  const tx=portrait?0:(shop?.223:.182)*r*clamp(camera.aspect/1.6,.85,1.53)
  camera.position.set(p.x+d*sin(a),max(p.y+1.15+r*sin(theta),altitude(p.x+d*sin(a),p.z+d*cos(a))+.5),p.z+d*cos(a))
  camera.lookAt(p.x-tx*cos(a),p.y+(portrait?.42:1.15),p.z+tx*sin(a))
 }else if(view===2){
  const d=27*mapCam.zoom,t=.001-mapCam.tilt
  camera.position.set(p.x+d*sin(t)*sin(mapCam.az),p.y+d*cos(t),p.z+d*sin(t)*cos(mapCam.az))
  camera.lookAt(p)
 }else if(view===1){
  let h=[1.77,2.12,2.17,2.68,1.34,2.54,1.63,1.63,1.81,2.33][unit],z=[-.18,-.21,-.81,-.7,-.18,-1.58,1.37,1.37,-.24,-.52][unit]
  camera.position.set(0,h+body.position.y,z).applyQuaternion(mower.quaternion).add(p)
  const a=cabCam.az,t=cabCam.tilt+Math.atan2(.69-h,6+z)
  camera.lookAt(orbitTarget.set(-sin(a)*cos(t),sin(t),-cos(a)*cos(t)).applyQuaternion(mower.quaternion).add(camera.position))
  camYaw=yaw
 }else{
  camYaw+=(yaw-camYaw)*(1-Math.exp(-dt*8))
  let d=[5.48,5.69,6.03,6.76,4.78,6.8,4.57,4.81,5.64,7.12][unit]+max(0,2*clearanceHalf(unit)-4)*.42+bladeView*.82
  const a=sin(camYaw+fieldCam.az),b=cos(camYaw+fieldCam.az),zScale=fieldCam.zoom*clamp(.80/camera.aspect,1,1.92)
  const lift=(walking(unit)?2.9:unit===4?3.03:3.63)+max(0,d-6)*.38+bladeView*3.92,focus=1.19-bladeView*.46
  const r=hypot(d,lift-focus)*zScale,t=clamp(Math.atan2(lift-focus,d)+fieldCam.tilt,-.055,1.29)
  const x=p.x+a*r*cos(t)+b*bladeView*1.17,z=p.z+b*r*cos(t)-a*bladeView*1.17
  rise+=(max(0,abs(x)-W,abs(z)-H)*.77-rise)*(1-Math.exp(-dt*9))
  const base=altitude(x,z),lead=((walking(unit)?.4:2.47)+bladeView*.69)*min(1,zScale)*max(0,cos(fieldCam.az))**2
  let y=max(base+.65,p.y*.55+base*.45+focus+r*sin(t)+rise)
  for(let i=1;i<=4;i++){
   let f=i*.2,xx=p.x+(x-p.x)*f,zz=p.z+(z-p.z)*f
   y=max(y,p.y+focus+(altitude(xx,zz)+.33-p.y-focus)/f)
  }
  camera.position.set(x,y,z)
  camera.lookAt(p.x-a*lead,p.y*.57+altitude(p.x-a*lead,p.z-b*lead)*.43+focus,p.z-b*lead)
 }
}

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

$('mini').onclick=()=>state('atlas')
$('funds').onclick=$('custom').onclick=()=>state('workshop')
$('settings').onclick=()=>state('options')
$('back').onclick=()=>state('workshop')
$('paint').onclick=()=>state('garage')
$('return').onclick=$('go').onclick=$('again').onclick=$('closeMap').onclick=begin
$('leave').onclick=home
$('cycle').onchange=e=>{cycle=Number(e.target.value);persist();e.target.blur()}
$('clearPin').onclick=()=>{waypoint=null;showMap();persist()}
$('bigMap').onclick=e=>{
 let q=e.target.getBoundingClientRect()
 waypoint=[clamp((e.clientX-q.left)/q.width*W*2-W,-W+1,W-1),clamp((e.clientY-q.top)/q.height*H*2-H,-H+1,H-1)]
 if(!landOpen(...waypoint)){waypoint=null;message('Outside the current stage');return}
 if(hasRiver&&abs(waypoint[1])<7&&!atBridge(waypoint[0]))waypoint[1]=Math.sign(waypoint[1]||1)*7.5
 showMap();persist()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')state('pause')})
onpagehide=()=>{if(!switchingField)persist()}
onblur=()=>{releaseCamera();if(mode==='play')state('pause')}
onkeydown=e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return
 let k=e.key.toLowerCase()
 if(switchingField)return
 const typing=e.target?.tagName
 if(!$('credit').hidden&&e.target?.closest?.('#credit')&&k!=='escape')return
 if(mode==='setup'||!$('overlay').hidden||mode==='home'){
  if(k==='tab'||(typing==='SELECT'&&k!=='escape')||
    (typing==='INPUT'&&k.startsWith('arrow'))||
    (['BUTTON','SUMMARY','A'].includes(typing)&&(k===' '||k==='enter')))return
  if(mode==='setup'){
   if(k==='escape'){e.preventDefault();cancelSetup()}
   else if(k==='enter'&&!e.repeat){e.preventDefault();enterField()}
   return
  }
  if(!$('confirmReset').hidden){
   if(k==='escape')closeReset()
   return
  }
 }
 if(['w','a','s','d'].includes(k))e.preventDefault()
 if(['mix','ambience','levelRadio','levelTitle','fmVolume','summitPin','engineVoice','cycle','weather','graphics'].includes(e.target?.id)&&k.startsWith('arrow'))return
 if(k===' '||k==='tab'||k==='enter'||k.startsWith('arrow'))e.preventDefault()
 if(e.repeat)return
 if(k==='g'&&['play','atlas'].includes(mode)){nextPatch();return}
 if(k==='i'&&mode==='play'){toggleDash();return}
 if(k==='l'){cycleLights();return}
 if(k==='q'&&orbitView()){centerView();return}
 if(k==='j'&&['home','play','workshop','locker'].includes(mode)){if(mode==='locker')closeLocker();else openLocker();return}
 if(k==='t'&&mode==='play'){toggleWidth();return}
 if(k==='v'&&mode==='play'){dropSnow();return}
 if(k==='x'&&mode==='play'){switchTool();return}
 if(k==='h'&&mode==='play'){enterService();return}
 if(mode==='play'){
  if(k==='['||k===']'){setStation(station+(k==='['?-1:1));return}
  if(k==='k'){toggleRadio();return}
  if(k==='n'){skipSong();return}
  if(k==='escape'&&tunerOpen){tunerOpen=false;paintRadio();return}
 }
 if(mode==='dealer'){
  if(k==='escape'||k==='b'||k==='enter')closeDealer()
  if(k==='arrowleft'||k==='a')browse(-1)
  if(k==='arrowright'||k==='d')browse(1)
  return
 }
 if(k==='y'&&['play','home'].includes(mode)){setClimate((climate+1)%weatherList.length);return}
 if(k==='b'&&['play','home'].includes(mode)){openDealer();return}
 if(k==='e'&&mode==='play'){sell();return}
 if(k==='f'&&['play','atlas'].includes(mode)){routeMarket();return}
 if(k==='enter'&&mode!=='play')begin()
 else if(k==='p'||k==='escape'){
  if(mode==='play')state('pause')
  else if(mode!=='home')begin()
 }
 else if(k==='c'&&mode==='play'){view=(view+1)%3;message(['Chase view','Driver view','Overhead view'][view])}
 else if(k==='m')mute()
 else if(k==='r'&&mode==='play'){if(pushedSnow)leaveBank();mower.position.set(tour?0:homeX,0,tour?38:homeZ);yaw=camYaw=speed=0;ensureClear();message(freePlay?'Back at the starting point':'Back at '+(tour?yards[stage]:'Clover Village'));persist()}
 else if(k==='u'){if(mode==='workshop')begin();else if(['play','home','pause','garage'].includes(mode))state('workshop')}
 else if(k==='o'&&['play','home','workshop'].includes(mode))state('garage')
 else if(k==='tab'){if(mode==='play')state('atlas');else if(mode==='atlas')begin()}
 else if(k==='h'&&mode!=='play')home()
 else if(mode==='home'&&['w','arrowup','s','arrowdown'].includes(k))begin()
 keys[k]=true
}
onkeyup=e=>{let k=e.key.toLowerCase();if(['w','a','s','d'].includes(k))e.preventDefault();keys[k]=false}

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

// Snow moves in integer parcels. One parcel is an uncut 1/3 m square at 8 cm depth.
// The plain field uses the lane bitmap. Only cells with heaped snow require extra storage.
const bankMass=new Uint32Array(sw*sh),bankCells=new Set(),bankTiles=new Map(),changedTiles=new Set()
const parcelVolume=.08/9,bankSize=24,bankCols=sw/bankSize
let pushedSnow=0,bankedSnow=0,spilling=0,plowLift=0,bladeTurn=0
// Sample the same broad drifts used by the terrain shader. Thin frost can still be cut.
function localCover(id){
 const d=snowDepth
 if(d<=0||d>=1)return d
 const x=(id%sw+.5)/3-W,z=(Math.floor(id/sw)+.5)/3-H
 const a=.40*sin(x*.42+sin(z*.32))+.32*cos(z*.58-x*.24)+.19*sin(x*1.1+z*.8)
 return clamp(d+2.1*d*(1-d)*a,0,1)
}
const buried=id=>!snowMap[id]&&(bankMass[id]>0||localCover(id)>.18)
// Distribute partial depth across 8 cm parcels, deterministically for each field cell.
const freshParcel=id=>((id*16807)%65521)/65521<localCover(id)?1:0
const volumeLabel=n=>(n*parcelVolume).toFixed(1)+' m³'
const carryLimit=()=>Math.round(plowSpan(unit)*9*32)
const snowIndex=(x,z)=>clamp(Math.floor((x+W)*3),0,sw-1)+sw*clamp(Math.floor((z+H)*3),0,sh-1)
const bankHeight=(x,z)=>min(2.65,(bankMass[snowIndex(x,z)]||0)*.072)
function packBanks(){
 let ordered=Array.from(bankCells).sort((a,b)=>a-b),bytes=[],prior=0
 function write(value){
  while(value>=128){bytes.push((value&127)|128);value>>>=7}
  bytes.push(value)
 }
 for(let id of ordered){write(id-prior);write(bankMass[id]);prior=id}
 let blob=[]
 for(let i=0;i<bytes.length;i+=8192)blob.push(String.fromCharCode(...bytes.slice(i,i+8192)))
 return btoa(blob.join(''))
}
function bankChanged(i,j){
 const tx=Math.floor(i/bankSize),tz=Math.floor(j/bankSize)
 changedTiles.add(tx+tz*bankCols)
 const l=i%bankSize,m=j%bankSize
 if(l<=2||l>=bankSize-2||m<=2||m>=bankSize-2)
 for(let v of [-2,2])for(let u of [-2,2]){
  if(i+u>=0&&i+u<sw&&j+v>=0&&j+v<sh)changedTiles.add(Math.floor((i+u)/bankSize)+Math.floor((j+v)/bankSize)*bankCols)
 }
}
function resetBanks(prev){
 bankPen.clearRect(0,0,sw,sh)
 bankMass.fill(0);bankCells.clear();changedTiles.clear();bankedSnow=spilling=bladeTurn=plowLift=0
 for(let m of bankTiles.values()){scene.remove(m);m.geometry.dispose()}
 bankTiles.clear()
 pushedSnow=plowing?max(0,Math.floor(prev?.load||0)):0
 if(!prev?.heaps)return
 let data=atob(prev.heaps),k=0,id=0
 function read(){
  let v=0,s=0,b=0
  do{b=data.charCodeAt(k++);v+=(b&127)*2**s;s+=7}while(b&128&&s<35)
  return v
 }
 while(k<data.length){
  id+=read();let n=read()
  if(id>=bankMass.length||!n)break
  bankCells.add(id);bankMass[id]=n;bankedSnow+=n;snowMap[id]=0
  let i=id%sw,j=Math.floor(id/sw)
  bankPen.fillRect(i,j,1,1);bankChanged(i,j)
 }
}
function stain(i,j){
 snowPixel(j*sw+i)
 sx0=min(sx0,i);sx1=max(sx1,i);sz0=min(sz0,j);sz1=max(sz1,j)
}
function stackCell(id,n){
 const i=id%sw,j=Math.floor(id/sw)
 if(!bankMass[id]){
  // Keep the underlying fresh layer if snow is deposited on an unplowed patch.
  if(snowMap[id]){
   if(snowing){snowArea--;snowPen.fillStyle='rgba(221,237,251,.81)';snowPen.fillRect(i,j,1,1)}snowBits[id>>3]&=~(1<<(id&7));snowMap[id]=0
  }else n+=freshParcel(id)
  bankCells.add(id)
 }
 bankedSnow+=n;bankMass[id]+=n;stain(i,j)
 bankPen.fillRect(i,j,1,1);bankChanged(i,j)
}
function scoopCell(id,i,j){
 let n=bankMass[id]||freshParcel(id)
 if(bankMass[id]){
  bankCells.delete(id);bankPen.clearRect(i,j,1,1);bankMass[id]=0;bankedSnow-=n;bankChanged(i,j)
 }
 snowMap[id]=255;snowBits[id>>3]|=1<<(id&7);snowPen.clearRect(i,j,1,1)
 if(snowing)snowArea++;stain(i,j)
 return n
}
// A parabolic footprint settles toward the edges. Overlapping dumps stack up and broaden.
function spreadSnow(count,x,z,rx,rz,s,c){
 if(count<=0)return
 let r=hypot(rx,rz),samples=[],sum=0
 for(let j=max(0,Math.floor((z+H-r)*3));j<min(sh,Math.ceil((z+H+r)*3));j++){
  let b=(j+.5)/3-H
  if(hasRiver&&abs(b)<6.12)continue
  for(let i=max(0,Math.floor((x+W-r)*3));i<min(sw,Math.ceil((x+W+r)*3));i++){
   let a=(i+.5)/3-W,dx=a-x,dz=b-z,u=(dx*c-dz*s)/rx,v=(dx*s+dz*c)/rz,id=i+j*sw
   let weight=1-u*u-v*v+.045*sin(a*5.14+b*3.62)+.025*cos(b*11.3-a*3.8)
   if(weight<=0)continue
   weight=weight**1.22/(1+.079*bankMass[id])
   samples.push([id,weight]);sum+=weight
  }
 }
 if(!samples.length){
  // Spill at the nearest bank rather than losing the load off the edge of the world.
  let px=clamp(x,-W+rx,W-rx),pz=clamp(z,-H+rz,H-rz)
  if(hasRiver&&abs(pz)<6.2+rz)pz=(mower.position.z<0?-1:1)*(6.2+rz)
  if(hypot(px-x,pz-z)>.01){spreadSnow(count,px,pz,rx,rz,s,c);return}
  stackCell(snowIndex(px,pz),count);return
 }
 let running=0,paid=0
 for(let [id,weight] of samples){
  running+=weight
  let q=Math.round(count*running/sum)-paid
  if(q>0){stackCell(id,q);paid+=q}
 }
}
function shapeOfLoad(){
 let w=plowSpan(unit),h=Math.sqrt(pushedSnow*parcelVolume/max(1,w))
 return {rx:w*.53+h*.22,rz:.48+h*.98,h:min(2.1,h*1.20)}
}
function leaveBank(){
 if(!pushedSnow)return 0
 let n=pushedSnow,p=mower.position,s=sin(yaw),c=cos(yaw)
 let {rx,rz}=shapeOfLoad(),d=bladeZ(unit)-.38-rz*.87
 let layer=bankHeight(p.x+d*s,p.z+d*c)
 spreadSnow(n,p.x+d*s,p.z+d*c,rx+layer*.69,rz+layer*.38,s,c)
 pushedSnow=0;snowLoad=0;plowLift=.65;spilling=0;dirty=true
 return n
}
function dropSnow(){
 if(mode!=='play'||!plowing)return
 if(!pushedSnow){message('Drive forward to push snow');return}
 let n=leaveBank();speed=0;keys.w=keys.arrowup=false
 message(volumeLabel(n)+' piled   ·   Reverse to leave it here')
 snowHud()
}
$('dropBank').onclick=dropSnow
function clearSnow(dt,dist){
 let p=mower.position,cs=cos(yaw),sn=sin(yaw),d=bladeZ(unit)-.22
 let n=0
 if(dist>.00001&&speed<0&&pushedSnow)leaveBank()
 if(dist>.00001&&speed>0){
  let x=p.x+sn*d,z=p.z+cs*d,w=plowSpan(unit)*.5,h=.263+dist*.5
  let rx=abs(w*cs)+abs(h*sn),rz=abs(w*sn)+abs(h*cs)
  for(let j=max(0,Math.floor((z+H-rz)*3));j<min(sh,Math.ceil((z+H+rz)*3));j++){
   let b=(j+.5)/3-H-z
   if(hasRiver&&abs(b+z)<6.05)continue
   for(let i=max(0,Math.floor((x+W-rx)*3));i<min(sw,Math.ceil((x+W+rx)*3));i++){
    let id=j*sw+i
    if(snowMap[id]||(!bankMass[id]&&snowDepth<.015))continue
    let a=(i+.5)/3-W-x
    if(abs(a*cs-b*sn)>w||abs(a*sn+b*cs)>h)continue
    n+=scoopCell(id,i,j)
   }
  }
  pushedSnow+=n
  // A full scoop leaves compact ridges beyond the blade tips.
  let limit=carryLimit(),extra=pushedSnow-limit
  if(extra>=18){
   let side=(spilling++%2?1:-1)*(w+.62)
   spreadSnow(extra,x+side*cs+.47*sn,z-side*sn+.47*cs,.58,.71,sn,cs)
   pushedSnow-=extra
  }
 }
 snowLoad+=(min(1,n/max(.01,dt*plowSpan(unit)*54))-snowLoad)*min(1,dt*9)
}
const snowMat=new T.MeshStandardMaterial({color:0xf7fcff,roughness:.89,vertexColors:true,side:T.DoubleSide})
snowMat.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 icePos;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 icePos=position;`)
 s.fragmentShader=noiseCode+'\nvarying vec3 icePos;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 q=icePos.xz+vec2(.37,-.12)*icePos.y;
 float rime=noise2(7.*q)+.44*noise2(q*24.)+.2*noise2(q*75.);
 vec3 n=normalize(cross(dFdx(icePos),dFdy(icePos)));
 vec3 snowShade=mix(vec3(.58,.715,.91),vec3(1.09,1.11,1.12),smoothstep(.18,.995,n.y));
 diffuseColor.rgb*=snowShade*(.87+.12*rime);`)
}
function snowGrid(nx,nz){
 const g=new T.PlaneGeometry(1,1,nx,nz)
 g.setAttribute('color',new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3))
 g.attributes.position.setUsage(T.DynamicDrawUsage)
 let m=new T.Mesh(g,snowMat);m.receiveShadow=m.castShadow=true;m.frustumCulled=false
 scene.add(m);return m
}
function updateSurface(m){
 let g=m.geometry
 g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true
 g.computeVertexNormals();g.computeBoundingSphere()
}
function sampleDepth(i,j){
 if(i<0||j<0||i>=sw||j>=sh)return 0
 return bankMass[j*sw+i]*.078
}
function rebuildTile(key){
 let size=bankSize,x0=(key%bankCols)*size,z0=Math.floor(key/bankCols)*size
 let alive=false
 scan:for(let j=-2;j<=size+2;j++)for(let i=-2;i<=size+2;i++)if(sampleDepth(x0+i,z0+j)){alive=true;break scan}
 let obj=bankTiles.get(key)
 if(!alive){
  if(obj){scene.remove(obj);obj.geometry.dispose();bankTiles.delete(key)}
  return
 }
 if(!obj){obj=snowGrid(size,size);obj.frustumCulled=true;bankTiles.set(key,obj)}
 let attr=obj.geometry.attributes
 for(let j=0,k=0;j<=size;j++)for(let i=0;i<=size;i++,k++){
  let a=x0+i,b=z0+j,x=(a+.5)/3-W,z=(b+.5)/3-H
  let h=0
  for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++)h+=sampleDepth(a+u,b+v)*(u?1:2)*(v?1:2)/16
  let lip=smoothStep(0,.39,h),folds=.039*sin(x*6+cos(z*7))+.026*cos(z*8.6+x*4.25)
  h=h>0?min(h*1.09,2.34+.33*Math.log1p(h))+folds*lip:-.106
  let color=.52+lip*.31+.19*smoothStep(.3,1.2,h)
  attr.position.setXYZ(k,x,altitude(x,z)+h,z)
  attr.color.setXYZ(k,.79*color,.892*color,color)
 }
 updateSurface(obj)
}
const movingDrift=snowGrid(44,16)
function placeDrifts(menu,dt){
 for(let k of changedTiles)rebuildTile(k)
 changedTiles.clear()
 movingDrift.visible=Boolean(plowing&&pushedSnow&&!menu)
 plowLift=max(0,plowLift-dt)
 if(!movingDrift.visible)return
 const p=mower.position,{rx,rz,h}=shapeOfLoad(),sn=sin(yaw),cs=cos(yaw),d=bladeZ(unit)-.075
 let attr=movingDrift.geometry.attributes
 let roll=mileage*2.1
 for(let j=0,k=0;j<=16;j++)for(let i=0;i<=44;i++,k++){
  let u=i/22-1,v=j/16,edge=max(0,1-u**6),lateral=rx*u
  let f=sin(1.8+u*15+v*5)*.048+cos(roll+u*11+v*14)*.034+sin(u*43+v*3)*.027
  let offset=d-v*rz*1.8*(.76+.24*edge+f)
  let x=p.x+sn*offset+cs*lateral,z=p.z+cs*offset-sn*lateral
  let y=max(0,1-((v-.31)/.69)**2)**1.44*Math.sqrt(edge)
  let crest=1+.071*cos(u*8+v*5)+.036*sin(roll-16*v+24*u)
  let ht=(h*crest+.07+f)*y
  if(!i||i===44||j===16)ht=-.043
  let lit=.56+.47*y+f*.23
  attr.position.setXYZ(k,x,altitude(x,z)+ht,z)
  attr.color.setXYZ(k,lit*.82,lit*.923,lit)
 }
 // Rows run toward the front, so the generated surface faces down before reversing its normal.
 updateSurface(movingDrift)
}

// The blue channel of the elevation texture holds drainage. Both the grass roots and
// the surface sample this so a puddle stays put when the camera moves or grass is cut.
function drainNoise(x,z){
 const h=(i,j)=>{let u=Math.imul(i,1597334677)^Math.imul(j,3812015801);u=Math.imul(u^(u>>>16),2246822507);return ((u^(u>>>13))>>>0)/4294967295}
 const i=Math.floor(x),j=Math.floor(z),a=smoothStep(0,1,x-i),b=smoothStep(0,1,z-j)
 return (1-b)*((1-a)*h(i,j)+a*h(i+1,j))+b*((1-a)*h(i,j+1)+a*h(i+1,j+1))
}
function buildDrainage(){
 for(let j=1;j<hz-1;j++)for(let i=1;i<hx-1;i++){
  const id=i+j*hx,x=i*.5-W,z=j*.5-H
  if(hasRiver&&abs(z)<6.35)continue
  const grade=hypot(elevation[id-1]-elevation[id+1],elevation[id-hx]-elevation[id+hx])
  const u=x*.86+z*.52,v=z*.86-x*.52
  const basin=drainNoise(u*.235+3.41,v*.316+14.12)*.54+drainNoise(x*.76,z*.83)*.31+drainNoise(u*1.67,v*1.75)*.15
  const low=(altitude(x-2,z)+altitude(x+2,z)+altitude(x,z-2)+altitude(x,z+2))*.25-elevation[id]
  heights[4*id+2]=Math.round(255*clamp(basin+clamp(low*.38,-.08,.07)-.28*smoothStep(.09,.39,grade),0,1))
 }
 elevTex.needsUpdate=true
}
buildDrainage()
const puddleTarget=new T.WebGLRenderTarget(480,300,{depthBuffer:true})
const puddleMirror=new T.PerspectiveCamera(),wetVP=new T.Matrix4()
const wetU={poolMap:{value:elevTex},filled:{value:0},poolMirror:{value:puddleTarget.texture},wetVP:{value:wetVP},wetHeight:{value:0},wetLive:{value:0},rainTime:breeze,showers:lakeU.rain,skyLight:sky.material.uniforms.lo,skyZenith:sky.material.uniforms.hi}
const deepWet=`
uniform float filled;
float floodLevel(float basin){return basin-.815+filled*.231;}
`
const rainSurface=`
uniform sampler2D poolMap,poolMirror;
uniform float wetHeight,wetLive,rainTime,showers;
uniform vec3 skyLight,skyZenith;
uniform mat4 wetVP;
varying vec3 wetPos;
// Random impact points, each with a small central splash and two expanding wave fronts.
vec3 circles(vec2 p,float t){
 vec2 cell=floor(p);
 float offset=hash2(cell+13.723);
 t*=.69+.59*hash2(cell+5.234);
 float age=fract(offset+t);
 vec2 c=fract(p)-.5-.29*(vec2(hash2(cell+floor(t+offset)),hash2(cell-2.55))-.5);
 float r=length(c),d=r-(.18+offset*.21)*age;
 float ring=(exp(-abs(d)*49.)-.56*exp(-abs(d+.062)*41.))*(1.-age);
 float peak=exp(-r*29.)*(1.-smoothstep(.02,.33,age));
 return vec3(c*ring/(.002+r),abs(ring)*.6+peak);
}
vec3 poolLight(vec3 ground,vec3 ripples,float shine){
 vec3 eye=normalize(cameraPosition-wetPos);
 vec3 up=normalize(vec3(ripples.x,1.,ripples.y));
 vec3 refl=reflect(-eye,up);
 vec3 cloud=mix(skyLight,skyZenith,smoothstep(.0,.85,refl.y));
 vec4 xy=wetVP*vec4(wetPos.x,wetHeight,wetPos.z,1.);
 vec2 rv=xy.xy/max(.01,xy.w)*.5+.5+ripples.xy*.11;
 vec2 edge=min(rv,1.-rv);
 float useImage=wetLive*smoothstep(.0,.085,min(edge.x,edge.y))*(1.-smoothstep(.4,2.65,abs(wetHeight-wetPos.y)));
 vec3 env=mix(cloud,texture2D(poolMirror,clamp(rv,.003,.997)).rgb,useImage*.83);
 float f=pow(1.-clamp(dot(eye,up),0.,1.),3.);
 vec3 bed=ground*vec3(.27,.29,.28)+vec3(.008,.014,.017);
 return bed+env*(.44+.51*f)+vec3(.63,.84,1.)*ripples.z*(.17+shine);
}
`
let lastWetPass=-1
function mirrorPuddles(){
 wetU.wetLive.value=0
 if(!quality||wetU.filled.value<.045||!greenSurface||view===2&&mode==='play')return
 const p=mower.position
 // Render only the nearby scene. The flat reflection fades to sky on slopes and distant hills.
 wetU.wetLive.value=1
 if(abs(clock-lastWetPass)<.073)return
 lastWetPass=clock
 const cam=puddleMirror,y=wetU.wetHeight.value=altitude(p.x,p.z)+.036
 cam.position.copy(camera.position);cam.position.y=2*y-camera.position.y
 camera.getWorldDirection(aim);aim.y*=-1;aim.add(cam.position)
 cam.up.copy(axisY).applyQuaternion(camera.quaternion);cam.up.y*=-1;cam.lookAt(aim)
 cam.projectionMatrix.copy(camera.projectionMatrix);cam.updateMatrixWorld(true)
 wetVP.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 const hide=[water,field,greenSurface,tireMarks,bugs,butterflies,backdrop,rainGroup,snowfall,...mistFans]
 const flags=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false)
 sky.position.copy(cam.position);renderer.shadowMap.autoUpdate=false
 renderer.setRenderTarget(puddleTarget);renderer.render(scene,cam);renderer.setRenderTarget(null)
 sky.position.copy(camera.position);renderer.shadowMap.autoUpdate=true
 hide.forEach((o,i)=>o.visible=flags[i])
}
// Each falling drop and its kick-up share a world-space landing point and impact time.
// Streaks are tapered camera-facing quads. Four droplets rebound with different velocities.
const rainU={t:breeze,intensity:lakeU.rain,elev:{value:elevTex},cover:{value:gridTex},filled:wetU.filled,lightness:{value:1},pixel:{value:1},focus:{value:new T.Vector3()}}
const rainLanding=`
 uniform sampler2D elev,cover;
 uniform float t,intensity,pixel,lightness;
 uniform vec3 focus;
 attribute vec4 randomDrop;
 varying float alpha;
 ${deepWet}
 void landing(out vec3 point,out float phase,out float fall,out float pool){
  float cycle=.87+.55*randomDrop.z;
  float ts=t/cycle+randomDrop.w;
  phase=fract(ts);fall=cycle;
  vec2 seed=randomDrop.xy*36.+vec2(13.754,7.591)*floor(ts);
  point.xz=mod(seed-focus.xz,36.)-18.+focus.xz;
  vec2 uv=point.xz/vec2(336.,288.)+.5;
  vec3 h=texture2D(elev,(uv*vec2(672.,576.)+.5)/vec2(673.,577.)).rgb;
  pool=smoothstep(-.024,.03,floodLevel(h.z));
  float grass=texture2D(cover,uv).r*(1.-pool);
  point.y=dot(h.xy,vec2(65280.,255.))/1500.+.034+grass*(.12+.14*randomDrop.z);
  if(${hasRiver?'true':'false'}&&abs(point.z)<6.33){
   float pier=min(min(abs(abs(point.x)-36.),abs(abs(point.x)-80.)),abs(point.x));
   pier=min(pier,abs(abs(point.x)-135.));
   point.y=pier<7.2?.042:-.112;
  }
  float pick=fract(randomDrop.x*43.51+randomDrop.y*39.4);
  alpha=smoothstep(.82*pick,.82*pick+.18,intensity)*(1.-smoothstep(12.,18.,distance(point.xz,focus.xz)));
 }`
function initRain(){
 const ct=12400,values=new Float32Array(4*ct)
 for(let i=0;i<values.length;i++)values[i]=Math.random()
 const seed=new T.InstancedBufferAttribute(values,4)
 const geo=new T.InstancedBufferGeometry()
 geo.setAttribute('randomDrop',seed)
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));geo.setIndex([0,1,2,2,1,3])
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:rainU,
 vertexShader:rainLanding+`
 varying vec2 strip;
 void main(){
  vec3 hit;float phase,fall,pool;landing(hit,phase,fall,pool);
  float h=max(0.,1.-phase-.135)*16.;
  vec3 path=vec3(-(.055+.128*intensity+.043*sin(t*.59)),1.,.045);
  vec3 p=hit+path*h;
  vec4 eye=viewMatrix*vec4(p,1.);
  float len=(.12+.26*randomDrop.x)*(.83+.4*intensity);
  vec3 v=mat3(viewMatrix)*path;
  vec2 axis=normalize(v.xy+vec2(.0001));
  float w=max(.0045,(-eye.z)/pixel*.98);
  eye.xyz+=v*position.y*len;
  eye.xy+=vec2(-axis.y,axis.x)*position.x*w;
  strip=position.xy;
  alpha*=smoothstep(.0,.12,h)*smoothstep(.55,2.15,-eye.z)*(.29+.26*randomDrop.z)*lightness;
  gl_Position=projectionMatrix*eye;
 }`,
 fragmentShader:`varying float alpha;varying vec2 strip;
 void main(){float a=(1.-abs(strip.x))*(1.-strip.y)*smoothstep(.0,.18,strip.y);
 gl_FragColor=vec4(.83,.916,1.,a*alpha);}`})
 m.forceSinglePass=true;streaks=new T.Mesh(geo,m)
 const dots=new T.InstancedBufferGeometry()
 dots.setAttribute('randomDrop',seed)
 dots.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,2,0,0,3,0,0],3))
 const mistM=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:rainU,
 vertexShader:rainLanding+`
 void main(){
  vec3 hit;float phase,fall,pool;landing(hit,phase,fall,pool);
  float age=clamp((phase-.865)/.135,0.,1.);
  float a=position.x*2.37+randomDrop.x*93.;
  float r=age*(.06+.132*randomDrop.y);
  hit.xz+=r*vec2(cos(a),sin(a));
  hit.y+=age*(1.-age)*(.15+.34*fract(a));
  vec4 v=viewMatrix*vec4(hit,1.);
  gl_Position=projectionMatrix*v;
  gl_PointSize=clamp(pixel*(.013+.019*randomDrop.z)/max(.1,-v.z),1.2,6.);
  alpha*=step(.865,phase)*(1.-age)*(.55+.25*pool)*lightness*(1.-smoothstep(5.,15.,-v.z));
 }`,
 fragmentShader:`varying float alpha;
 void main(){gl_FragColor=vec4(.82,.928,1.,alpha*(1.-smoothstep(.08,.5,length(gl_PointCoord-.5))));}`})
 splash=new T.Points(dots,mistM)
 streaks.frustumCulled=splash.frustumCulled=false
 rainGroup.add(streaks,splash)
}
function placeRain(){
 rainU.focus.value.copy(camera.position)
 rainU.lightness.value=1-night*.41
 rainU.pixel.value=innerHeight*min(devicePixelRatio,1.21)
 streaks.geometry.instanceCount=quality?12400:6800
 splash.geometry.instanceCount=quality?8000:4200
}
// Throw fine droplets out from the wheel tracks only where the tires actually meet water.
function standingWater(x,z){
 const id=snowIndex(x,z)
 if((hasRiver&&abs(z)<6.4)||puddles<.06||(hasSnow()&&buried(id)))return 0
 const i=clamp(Math.round((x+W)*2),0,hx-1),j=clamp(Math.round((z+H)*2),0,hz-1)
 return smoothStep(-.027,.064,heights[4*(i+j*hx)+2]/255-.815+.231*puddles)
}
const sprayTyres=(()=>{
 const g=new T.BufferGeometry(),count=700
 const pos=new T.BufferAttribute(new Float32Array(3*count),3),vel=new T.BufferAttribute(new Float32Array(3*count),3)
 const age=new T.BufferAttribute(new Float32Array(count).fill(-10),1)
 g.setAttribute('position',pos);g.setAttribute('launch',vel);g.setAttribute('birth',age)
 const spray=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:rainU,
  vertexShader:`uniform float t,pixel,lightness;attribute vec3 launch;attribute float birth;varying float a;
  void main(){
   float dt=clamp(t-birth,0.,.65);
   vec3 p=position+dt*launch;p.y-=4.905*dt*dt;
   vec4 mv=viewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*mv;
   gl_PointSize=clamp(pixel*(.029+.055*dt)/max(.4,-mv.z),1.,10.);
   a=lightness*(1.-smoothstep(.09,.53,dt))*smoothstep(-.02,.05,p.y-position.y);
  }`,fragmentShader:`varying float a;
  void main(){gl_FragColor=vec4(.76,.89,1.,a*.74*(1.-smoothstep(.03,.5,length(gl_PointCoord-.5))));}`
 }))
 spray.frustumCulled=false;scene.add(spray)
 let k=0,last=-100
 return dt=>{
  spray.visible=mode==='play'&&clock-last<.65
  if(mode!=='play'||abs(speed)<1.25||puddles<.06)return
  const p=mower.position,c=cos(yaw),s=sin(yaw),v=abs(speed),w=[.64,.72,.78,.95,.68,1.02,.324,.55,.71,1.105][unit]
  let written=false
  for(let side of [-1,1])for(let axle of [-1,1]){
   const d=axle*chassisDepth(unit)*.56
   const x=p.x+w*side*c+s*d,z=p.z-w*side*s+c*d
   const amount=standingWater(x,z)
   const n=Math.floor(min(18,v*dt*29*amount)+Math.random())
   for(let j=0;j<n;j++){
    const lateral=side*(.27+Math.random()*min(3.94,.39*v)),back=speed*(.04+.26*Math.random())
    pos.setXYZ(k,x+c*lateral*.06,altitude(x,z)+.05,z-s*lateral*.06)
    vel.setXYZ(k,c*lateral+s*back,.35+Math.random()*min(2.49,v*.25),-s*lateral+c*back)
    age.setX(k,clock-Math.random()*dt);k=(k+1)%count;written=true
   }
  }
  if(written){last=clock;pos.needsUpdate=vel.needsUpdate=age.needsUpdate=spray.visible=true}
 }
})()

function step(dt){
 advanceWeather(dt);tickTravel(dt)
 let down=(a,b)=>(keys[a]||keys[b])?1:0
 let throttle=down('w','arrowup')-down('s','arrowdown'),turn=down('a','arrowleft')-down('d','arrowright')

 if(energy>=22)overheated=false
 boosting=Boolean(hp(2)>=10&&keys.shift&&throttle>0&&!keys[' ']&&!overheated)
 let cap=boosting?maxSp()+boostAdd():throttle>0?maxSp():walking(unit)?.98:5,accel=(keys[' ']?brakeForce():boosting?15:10)*dt
 if(walking(unit))accel=dt*(keys[' ']?5+up[8]:throttle===0?3.5:unit===6?1.67:2.1)
 let slopeGrade=incline(mower.position.x,mower.position.z,yaw)*Math.sign(throttle)
 cap*=1-clamp(slopeGrade*1.19,0,.42)*traction()
 if(plowing)cap*=.78-.28*min(1,pushedSnow/carryLimit())
 if(bankCells.size)cap/=1+min(3,1.74*bankHeight(mower.position.x,mower.position.z))
 cap*=.36+.64*min(1,hp(0)/45)
 speed+=clamp((keys[' ']?0:throttle*cap)-speed,-accel,accel)
 let p=mower.position,ox=p.x,oz=p.z,oa=yaw
 let rate=turn*grip()*(boosting?.84:1)
 if(walking(unit)){
  // Foot speed limits pivot rate and keeps a running turn wider than a slow one.
  gait.steer+=(rate*(.83-.38*min(1,abs(speed)/maxSp()))-gait.steer)*(1-Math.exp(-dt*10))
  rate=gait.steer
 }
 moveSafe(rate*dt,speed*dt,dt)
 if(walking(unit))walkStep(dt,p.x-ox,p.z-oz,yaw-oa,slopeGrade)
 let dist=hypot(ox-p.x,oz-p.z)
 if(dist<dt*.01&&abs(speed)>.1)speed*=.4
 mileage+=Math.sign(speed)*dist
 advanceWheels(p.x-ox,p.z-oz,yaw-oa,turn,dt)
 body.position.y=.0014*sin(clock*22)
 if(!walking(unit))rideStep(turn,dt)
 for(let o of rearLights)o.material.opacity=keys[' ']?1:.13+night*.6
 if(dist>.0001||turn)track(p.x,p.z)
 if(plowing)clearSnow(dt,dist)
 let n=!plowing&&hp(1)>0?mow()||0:0
 wearParts(dist,n,dt)

 cutLoad+=(min(1,n/max(1,dt*710))-cutLoad)*min(1,dt*7)

 energy=clamp(energy+(boosting?-100*dt/(4+up[3]*2):(hp(2)<30?.6:1)*chargeFactor()*(dt*1.25+n*.011)*(unit===4?1+up[5]*.8:1)),0,100)
 if(!energy)overheated=true
 elapsed+=dt;time=(time+dt*24/cycle)%24
 prizes.forEach(([x,z],i)=>{
 if(!landOpen(x,z)||collected.has(prizeIDs[i])||hypot(p.x-x,p.z-z)>reach())return
 collected.add(prizeIDs[i]);reward('Star found')
 })
 if(waypoint&&hypot(p.x-waypoint[0],p.z-waypoint[1])<2.32){waypoint=null;message('Waypoint reached')}
 if(n||saveFail)finishPlot()
 if(dirty||elapsed-saveAt>=4)persist()
}
function draw(dt){
 let menu=['home','options','garage','workshop','dealer','locker'].includes(mode)
 if(menu||mode==='play')clock+=dt
 for(let wheel of rotors)wheel.rotation.z=-clock*(wheel.userData.rate||.35)
 for(const car of gondolas)car.rotation.z=clock*.135
 if(mode==='play'&&stageMessage>0&&(stageMessage-=dt)<=0)$('stageCard').hidden=true
 // Preview a manually selected sky on the title screen. No accumulation or thaw in menus.
 if(mode==='home'&&climate&&blendTime<blendLength)advanceWeather(dt,true)
 if(serviceFlash>0){serviceFlash=max(0,serviceFlash-dt);$('damageFx').style.opacity=serviceFlash/.41}
 wind.value=clock
 if(timer>0&&(timer-=dt)<=0)$('toast').hidden=true
 if(mode==='play'){
  let sub=dt;while(sub>.000001&&mode==='play'){step(min(.018,sub));sub-=.018}
 }
 bladeView+=((plowing?1:0)-bladeView)*(1-Math.exp(-dt*5))
 let p=mower.position,pose=menu?p.clone():null
 if(menu){p.set(mode==='home'&&!tour?8:0,0,32);seatMower(0);driver.rotation.z=0}
 if(mode==='play')for(let b of flakes)if(b.visible){
  let v=b.vel;v[1]-=8*dt;b.position.x+=v[0]*dt;b.position.y+=v[1]*dt;b.position.z+=v[2]*dt
  b.rotation.x+=dt*11;b.rotation.z+=dt*7;if(b.position.y<altitude(b.position.x,b.position.z))b.visible=false
 }
 for(let [i,g] of prizeList.entries()){
  g.rotation.y=clock*1.7+i;g.position.y=altitude(g.position.x,g.position.z)+1.25+.19*sin(clock*3+g.position.x)
  g.visible=landOpen(...prizes[i])&&!collected.has(prizeIDs[i])&&!menu
 if(g.visible){
  let [x,z]=prizes[i],d=hypot(x-p.x,z-p.z),pull=reach()>1.75?clamp((reach()+2.5-d)/2.5,0,1):0
  g.position.x=x+(p.x-x)*pull*.8;g.position.z=z+(p.z-z)*pull*.8
  g.scale.setScalar(1-.37*pull)
 }
 }
 let fieldHour=time;if(menu)time=mode==='home'?16.5:9.35;lighting();time=fieldHour;animateGarden();updateWeather(dt);updateTreeMotion();updateLamps();if(mode==='play'){soundTick();if(clock>=nextHud){hud();nextHud=clock+.05}}
 uploadCrop()

 balloon.visible=!tour||tour===7
 balloon.position.set(24+sin(clock*.047)*13,14.4+sin(clock*.28)*1.1,-26+cos(clock*.067)*9)
 bugs.position.set(p.x,0,p.z)
 driver.visible=!menu&&view!==1
 placeCamera(menu,p,dt)
 let dx=camera.position.x-p.x,dz=camera.position.z-p.z,L=hypot(dx,dz)||1
 decor.children.forEach((child,i)=>{
 let [u,v,r]=obstacles[i],t=clamp(((u-p.x)*dx+(v-p.z)*dz)/(L*L),0,1)
 let gap=hypot(u-p.x-dx*t,v-p.z-dz*t),h=p.y+1.1+t*(camera.position.y-p.y-1.1)-altitude(u,v)
 child.visible=!(t>.05&&gap<r*1.62&&h<(obstacles[i][3]==="rock"?r:9))
 })
 for(const [m,w,d] of sites){
  const {x,z}=m.position
  const t=clamp(((x-p.x)*dx+(z-p.z)*dz)/(L*L),0,1)
  m.visible=!(t>.04&&abs(x-p.x-dx*t)<w+.52&&abs(z-p.z-dz*t)<d+.52)
  if(m.userData.wheel)m.userData.wheel.visible=m.visible
 }
 machineTick(menu);winterDraw(menu,dt);powderTrail(menu,dt);dressScene()
 for(let o of tiles){
  let dist=(o.position.x+4-p.x)**2+(o.position.z+4-p.z)**2
  o.visible=dist<(quality?34:25)**2
  if(o.visible)o.geometry=quality&&dist<11**2?thickLawn:dist<(quality?18:13)**2?shortLawn:distantLawn
 }
 sky.position.copy(camera.position)
 marketLighting(p,dx,dz,L);placeRain();sprayTyres(dt);mirrorPuddles();riverPass();renderer.render(scene,camera)
 if(menu){p.copy(pose);seatMower(yaw)}
}
let bladeView=0,nextHud=0,last=performance.now()
function frame(t){
 let dt=(t-last)/1000
 if(mode==='play'||dt>=(['pause','options','atlas','setup'].includes(mode)?.08:.031)){draw(clamp(dt,0,.085));last=t}
 requestAnimationFrame(frame)
}
for(let m=0;m<realMachines.length;m++)machineParts(m);makeGrass();seedField();markPlot();dropStars();fit(unit);initRain();syncSnow(true);
mower.position.set(saved?.x??legacy.x,0,saved?.z??legacy.z);ensureClear()
window.faster=!quality;if(!quality)size();syncVolume()
let autoStart=false
try{autoStart=sessionStorage.getItem('cr2arrival')===String(stage);sessionStorage.removeItem('cr2arrival')}catch{}
if(graduated)persist()
if(freePlay){begin();persist()}
else if(autoStart){begin();if(tour)arrival(stage-1)}
else state('home')
// Older campaigns can already be past the new target when loaded.
finishPlot()
requestAnimationFrame(frame)


// Additional controls for the hosted edition, including simultaneous steer and drive.
;(()=>{
 const activeTouches=new Map()
 const release=id=>{
  let button=activeTouches.get(id)
  if(!button)return
  activeTouches.delete(id)
  if(![...activeTouches.values()].includes(button)){
   keys[button.dataset.key]=false
   button.classList.remove('held')
  }
 }
 for(const b of document.querySelectorAll('[data-key]')){
  b.onpointerdown=e=>{
   if(mode!=='play')return
   e.preventDefault()
   b.setPointerCapture(e.pointerId)
   activeTouches.set(e.pointerId,b)
   keys[b.dataset.key]=true;b.classList.add('held')
  }
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>release(e.pointerId)
  b.oncontextmenu=e=>e.preventDefault()
 }
 new MutationObserver(()=>{
  if(mode!=='play')for(const id of activeTouches.keys())release(id)
 }).observe(document.body,{attributes:true,attributeFilter:['data-screen']})
 $('webPause').onclick=()=>state('pause')
 $('webCamera').onclick=()=>{view=(view+1)%3;message(['Chase view','Driver view','Overhead view'][view])}
 $('invite').onclick=async()=>{
  const link=new URL('./',location.href).href
  try{await navigator.clipboard.writeText(link);message('Game link copied')}
  catch{message('Share the address in your browser to invite friends')}
 }
 const full=$('screenSize')
 full.hidden=!document.fullscreenEnabled
 full.onclick=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
  }catch{message('Full screen is unavailable in this browser')}
 }
 document.addEventListener('fullscreenchange',()=>{
  full.title=document.fullscreenElement?'Exit full screen':'Full screen'
  full.setAttribute('aria-label',full.title)
 })
 renderer.domElement.addEventListener('webglcontextlost',()=>{
  if(mode==='play')state('pause')
  message('Graphics interrupted. Reload the game if the picture stays frozen.')
 })
 Promise.allSettled(textureJobs).then(()=>{
  draw(0)
  requestAnimationFrame(()=>requestAnimationFrame(window.fieldReady))
 })
})()
