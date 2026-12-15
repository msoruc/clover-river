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
const driverSphere=new T.SphereGeometry(1,17,12)
const standTex=0x273e3c
cyl(podium,standTex,0,.244,0,.95,.48)
cyl(podium,0xc5e4bf,0,.45,0,.957,.014)
cyl(podium,0x536260,0,.495,0,.876,.025)
bake(podium,.67)
function makeDriver(parent,set,seated,torsoOnly=false){
 // Elliptic rings taper from boots to shoulders and give the face a jawline.
 for(let m of parent.children){m.geometry.dispose();m.material.dispose()}
 parent.clear()
 let [outfit,skinI,hairI,jacketI,denimI,style,hat,glasses]=set
 let skin=swatchColors[0][skinI],hair=swatchColors[1][hairI],jacket=swatchColors[2][jacketI],pants=swatchColors[3][denimI]
 const hi=gear[outfit][3],boot=0x3b2c25,glove=0x252927,zip=0x242721,reflect=0xc7d4c5
 function oval(c,...a){return mesh(parent,driverSphere,c,...a)}
 function seams(col,rows){
  let g=new T.BufferGeometry(),pts=[],indices=[],n=24
  rows.forEach(([y,w,d,z=0],j)=>{
   for(let i=0;i<n;i++){
    let a=i*pi*2/n;pts.push(w*sin(a),y,z+d*cos(a))
    let v=j*n+i,u=j*n+(i+1)%n
    if(j)indices.push(v-n,u-n,v,u-n,u,v)
   }
  })
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(indices);g.computeVertexNormals()
  mesh(parent,g,col,0,0,0,1,1,1)
 }
 function arm(col,a,b,r){
  rod(parent,col,a,b,r)
  oval(col,...a,r*1.03,r*.98,r*1.02);oval(col,...b,r*.96,r*.95,r*.99)
 }
 let hip=seated?.17:0,top=seated?.093:0
 oval(pants,0,1.106,hip,.242,.155,.159)
 let vest=outfit===1||outfit===4,coat=outfit===2,bib=outfit===3
 if(!torsoOnly)for(let j of [-1,1]){
  let x=j*.144,knee=seated?[j*.267,1.071,-.328]:[j*.153,.61,-.012],ankle=seated?[j*.334,.736,-.265]:[j*.182,.176,.012]
  arm(pants,[x,1.108,hip],knee,.121);arm(pants,knee,ankle,.103)
  let [a,y,z]=ankle
  rounded(parent,boot,a,y-.042,z-.056,.219,.183,.342,.075).rotation.y=j*.12
  rounded(parent,0x212424,a,y-.121,z-.057,.233,.055,.372,.023).rotation.y=j*.12
  cyl(parent,boot,a,y+.033,z,.115,.11)
  for(let l=0;l<3;l++)box(parent,0xa28c66,a,y+.044-l*.01,z-.096-l*.031,.119,.013,.015)
  if(!seated)rounded(parent,pants,j*.227,.855,.002,.077,.21,.189,.024)
  let shoulder=[j*.221,1.679,top],elbow=seated?[j*.326,1.348,.04]:[j*.314,1.368,.004],wrist=seated?[j*.201,1.464,-.298]:[j*.327,1.05,-.085]
  arm(jacket,shoulder,elbow,coat?.11:.093);arm(jacket,elbow,wrist,coat?.096:.083)
  let mid=(t)=>elbow.map((e,i)=>e+(wrist[i]-e)*t)
  rod(parent,vest?reflect:zip,mid(.76),mid(.88),coat?.101:.09)
  rod(parent,glove,mid(.92),mid(1.1),.079)
  oval(glove,...mid(1.2),.078,seated?.081:.124,seated?.109:.074)
  oval(glove,wrist[0]-j*.063,wrist[1]-.034,wrist[2]-.058,.043,.068,.043)
 }
 let main=vest?gear[outfit][2]:bib?pants:jacket,wide=coat?.019:0
 seams(main,[[1.052,.19,.137,hip],[1.092,.25+wide,.173,hip],[1.24,.245+wide,.161,hip],[1.53,.254+wide,.184,top],[1.683,.275+wide,.155,top],[1.749,.217,.137,top],[1.794,.128,.121,top],[1.796,.01,.01,top]])
 cyl(parent,skin,0,1.803,top,.093,.171)
 if(coat)oval(hi,0,1.763,top+.051,.245,.113,.18)
 cyl(parent,jacket,0,1.777,top,.134,.091)
 rod(parent,zip,[0,1.074,hip-.176],[0,1.531,top-.19],.009)
 rod(parent,zip,[0,1.531,top-.19],[0,1.802,top-.129],.009)
 box(parent,steel,0,1.65,top-.171,.021,.044,.013)
 for(let j of [-1,1]){
  let a=j*.127
  if(vest||bib){
   rod(parent,bib?pants:hi,[a,1.368,top-.157],[a,1.738,top-.113],.037)
   rod(parent,bib?pants:reflect,[a,1.36,top+.15],[a,1.73,top+.119],.033)
   rounded(parent,steel,a,1.542,top-.179,.072,.042,.014,.006)
  }
  if(!vest)rounded(parent,main,a,1.467,top-.147,.159,.137,.041,.019)
  rounded(parent,hi,a,1.528,top-.171,.135,.021,.015,.006)
 }
 if(vest)for(let y of [1.222,1.32])oval(reflect,0,y,hip,.259,.042,.179)
 if(coat)for(let i=0;i<5;i++)oval(jacket,0,1.124+i*.122,hip*(1-i/5)+top*i/5,.28,.113,.185)
 let f=top-.017
 seams(skin,[[1.821,.044,.056,f-.063],[1.844,.089,.113,f-.026],[1.904,.126,.139,f-.009],[1.992,.14,.157,f],[2.086,.143,.15,f],[2.156,.117,.112,f],[2.194,.011,.008,f]])
 oval(hair,0,2.085,f+.047,.154,.119,.137)
 oval(hair,0,1.996,f+.087,.141,.163,.089)
 if(style===1){oval(hair,0,1.914,f+.182,.087,.151,.068).rotation.x=-.54;oval(hair,0,1.803,f+.235,.079,.138,.077)}
 if(style===2||hat===2)for(let i=0;i<15;i++)oval(hair,.121*cos(i*.42),2.11+.012*sin(i),f+.122*sin(i*.42),.055,.069,.052)
 if(style===3)oval(hair,0,1.855,f-.065,.114,.079,.087)
 oval(skin,0,1.964,f-.153,.026,.052,.032)
 oval(0x784b3a,0,1.902,f-.15,.046,.006,.006)
 for(let j of [-1,1]){
  oval(skin,j*.135,1.971,f,.026,.046,.033)
  oval(hair,j*.13,2.05,f,.019,.072,.075)
  oval(0x332b29,j*.059,1.996,f-.145,.013,.014,.011)
  oval(hair,j*.06,2.026,f-.146,.038,.008,.01).rotation.z=.08*j
  if(glasses){
   rounded(parent,0x192529,j*.065,1.995,f-.153,.116,.077,.036,.015).rotation.y=-j*.21
   rod(parent,black,[j*.117,2,f-.152],[j*.148,2,f+.011],.01)
   rod(parent,0x708b91,[j*.043,2.017,f-.176],[j*.083,2.017,f-.17],.005)
  }
  if(hat!==2){
   oval(glove,j*.15,1.988,f+.015,.047,.083,.069)
   oval(hi,j*.175,1.988,f+.015,.034,.066,.054)
   rod(parent,glove,[j*.176,2.029,f+.01],[j*.156,2.13,f+.01],.016)
  }
 }
 if(glasses)box(parent,black,0,2,f-.164,.053,.016,.016)
 if(hat!==2){
  let cap=hat===3?0xe3901a:hat===1?hi:jacket
  oval(cap,0,2.119,f,.168,.123,.186)
  if(hat===1){cyl(parent,cap,0,2.112,f,.182,.083);oval(cap,0,2.231,f,.064,.05,.055)}
  else{oval(cap,0,2.092,f-(hat===3?0:.149),hat===3?.197:.155,.023,hat===3?.211:.144);box(parent,hi,0,2.145,f-.181,.073,.033,.012)}
 }
 let m=bake(parent,.81)
 m.material.envMap=env;m.material.envMapIntensity=.17
}
makeDriver(driver,profile,true)
function dressScene(){
 let show=mode==='locker'
 // Keep the same lighting layout to avoid a shader recompilation on the first drag.
 mannequin.visible=podium.visible=show;body.visible=!show
 if(show){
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
 profile.splice(0,8,...tryOn);makeDriver(driver,profile,true);persist();chime(620);showLocker()
 $('fitHint').textContent='Outfit saved for all your machines.'
 return true
}
function showLocker(){
 makeDriver(mannequin,tryOn,false)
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
