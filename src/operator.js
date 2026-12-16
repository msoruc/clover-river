// Blender armature in metres, converted to the game's Y-up coordinates.
// Each vertex stores position, normal, dye channel, occlusion tint and two bone influences.
const groundskeeper=__OPERATOR__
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
