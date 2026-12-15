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
