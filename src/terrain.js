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
const catalog=__MESHES__
const texCatalog=__TEXTURES__,maps={},shapes={},textureJobs=[]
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
