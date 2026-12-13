const $=id=>document.getElementById(id),T=THREE,pi=Math.PI,{sin,cos,abs,min,max,hypot}=Math,clamp=(v,a,b)=>max(a,min(b,v))
let seed=1,rand=()=>((seed=seed*16807%2147483647)/2147483647)
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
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
