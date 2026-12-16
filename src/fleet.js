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
