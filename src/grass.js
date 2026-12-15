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
 for(let [x,z,r,kind] of obstacles){
  let bed=group(decor)
  flowerbed(bed,x,z,r,kind)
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
