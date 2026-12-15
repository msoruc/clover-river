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
