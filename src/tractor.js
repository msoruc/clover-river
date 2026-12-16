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
const realMachines=__VEHICLES__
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
